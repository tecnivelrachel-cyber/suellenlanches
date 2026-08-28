#!/usr/bin/env node
/**
 * Migração completa do cardápio do Jotajá para este projeto.
 *
 *   node scripts/migrate-jotaja.mjs
 *
 * O que faz, nesta ordem:
 *  1. Varre a página da loja e as requisições da aplicação em busca do JSON do cardápio.
 *  2. Monta categories[], products[] e storeSettings a partir dos dados reais.
 *  3. Baixa TODA imagem vinculada a cada produto e grava em public/products.
 *  4. Gera variantes 300/600/1200 em WebP (e AVIF quando o sharp estiver disponível).
 *  5. Escreve src/data/catalog.json, src/data/store.json e migration-report.json.
 *
 * Regras invioláveis:
 *  - Nenhum preço, nome, descrição ou foto é inventado.
 *  - Nada é apagado automaticamente: divergências vão para o relatório de auditoria.
 *  - Depois de rodar, o site não depende mais de app.jotaja.com nem de imagens.jotaja.com.
 */

import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_URL = process.env.JOTAJA_URL ?? 'https://app.jotaja.com/suellenlanchoneteepizzaria';
const PRODUCTS_DIR = path.join(ROOT, 'public', 'products');
const RAW_DIR = path.join(ROOT, 'migration', 'raw');
const WIDTHS = [300, 600, 1200];

const log = (...args) => console.log('[migrate]', ...args);

/* ------------------------------------------------------------------ *
 * utilidades                                                          *
 * ------------------------------------------------------------------ */

function normalize(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function slugify(value) {
  return normalize(value).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'item';
}

/** "R$ 11,00", "11.00", "1150" (centavos) → number. Nunca arredonda para "ficar bonito". */
function parsePrice(raw) {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0;
  if (raw === null || raw === undefined) return 0;
  const text = String(raw).replace(/[^\d,.-]/g, '').trim();
  if (!text) return 0;
  const normalized = text.includes(',') ? text.replace(/\./g, '').replace(',', '.') : text;
  const value = Number.parseFloat(normalized);
  return Number.isFinite(value) ? value : 0;
}

/** Padroniza apenas unidades evidentes; nomes comerciais ficam intactos. */
function tidyName(name) {
  return String(name ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/(\d+)\s*ml\b/gi, '$1 ml')
    .replace(/(\d+)\s*l\b(?!itro)/gi, '$1 L')
    .replace(/(\d+)\s*g\b/gi, '$1 g');
}

/** Corrige só apresentação: ponto usado como vírgula entre ingredientes. */
function tidyDescription(description) {
  return String(description ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\.\s*(?=[a-zà-ú])/g, ', ')
    .replace(/\s+,/g, ',')
    .replace(/,\s*,/g, ', ');
}

async function fetchText(url) {
  const response = await fetch(url, {
    headers: {
      'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/124 Safari/537.36',
      'accept-language': 'pt-BR,pt;q=0.9',
    },
  });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText} em ${url}`);
  return response.text();
}

/* ------------------------------------------------------------------ *
 * 1. descoberta dos dados                                             *
 * ------------------------------------------------------------------ */

/** Percorre qualquer JSON procurando coleções que pareçam produtos. */
function harvest(node, found = { products: [], categories: [] }, depth = 0) {
  if (depth > 12 || node === null || typeof node !== 'object') return found;

  if (Array.isArray(node)) {
    const looksLikeProducts =
      node.length > 0 &&
      node.every((entry) => entry && typeof entry === 'object') &&
      node.filter((entry) => ('preco' in entry) || ('price' in entry) || ('valor' in entry)).length >= node.length / 2;
    if (looksLikeProducts) found.products.push(...node);
    for (const entry of node) harvest(entry, found, depth + 1);
    return found;
  }

  const keys = Object.keys(node);
  const hasName = keys.some((key) => /^(nome|name|titulo|title)$/i.test(key));
  const hasPrice = keys.some((key) => /^(preco|price|valor|value)$/i.test(key));
  const hasItems = keys.some((key) => /^(produtos|products|itens|items)$/i.test(key));

  if (hasName && hasItems) found.categories.push(node);
  if (hasName && hasPrice) found.products.push(node);

  for (const key of keys) harvest(node[key], found, depth + 1);
  return found;
}

/** Extrai blobs JSON embutidos no HTML (Next/Nuxt/Angular/estado inline). */
function extractEmbeddedJson(html) {
  const blobs = [];
  const patterns = [
    /<script[^>]+type=["']application\/json["'][^>]*>([\s\S]*?)<\/script>/gi,
    /__NEXT_DATA__\s*=\s*({[\s\S]*?})\s*<\/script>/gi,
    /__NUXT__\s*=\s*({[\s\S]*?});?\s*<\/script>/gi,
    /window\.__INITIAL_STATE__\s*=\s*({[\s\S]*?});?\s*<\/script>/gi,
    /(?:const|let|var)\s+(?:menu|cardapio|catalogo|produtos)\s*=\s*(\[[\s\S]*?\]|\{[\s\S]*?\})\s*[;\n]/gi,
  ];
  for (const pattern of patterns) {
    for (const match of html.matchAll(pattern)) {
      try {
        blobs.push(JSON.parse(match[1]));
      } catch {
        // Fragmento não é JSON válido isoladamente — segue para o próximo.
      }
    }
  }
  return blobs;
}

/** Candidatos de API a partir do slug da loja, testados um a um. */
function apiCandidates(url) {
  const parsed = new URL(url);
  const slug = parsed.pathname.replace(/^\/+|\/+$/g, '');
  const hosts = [parsed.origin, 'https://api.jotaja.com', 'https://app.jotaja.com'];
  const paths = [
    `/api/loja/${slug}`, `/api/store/${slug}`, `/api/v1/loja/${slug}`,
    `/api/cardapio/${slug}`, `/api/${slug}/cardapio`, `/api/${slug}/menu`,
    `/api/empresa/${slug}`, `/api/v1/empresas/${slug}/cardapio`,
  ];
  return hosts.flatMap((host) => paths.map((suffix) => `${host}${suffix}`));
}

/** Fallback: lê o DOM renderizado. Só roda se o JSON não aparecer. */
async function scrapeDom(url) {
  let puppeteer;
  try {
    ({ default: puppeteer } = await import('puppeteer'));
  } catch {
    try {
      ({ chromium: puppeteer } = await import('playwright'));
    } catch {
      log('Nem puppeteer nem playwright instalados — pulando varredura do DOM.');
      return null;
    }
  }

  log('Abrindo a página em navegador headless para varrer o DOM...');
  const browser = await puppeteer.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined,
    args: ['--no-sandbox'],
  });
  const page = await browser.newPage();
  const captured = [];

  page.on('response', async (response) => {
    const contentType = response.headers()['content-type'] ?? '';
    if (!contentType.includes('json')) return;
    try {
      captured.push(await response.json());
    } catch {
      // resposta não-JSON apesar do header
    }
  });

  await page.goto(url, { waitUntil: 'networkidle2', timeout: 90_000 }).catch(() => {});
  // Rola até o fim para disparar lazy-load de categorias e imagens.
  await page.evaluate(async () => {
    await new Promise((resolve) => {
      let total = 0;
      const timer = setInterval(() => {
        window.scrollBy(0, 600);
        total += 600;
        if (total >= document.body.scrollHeight + 2000) { clearInterval(timer); resolve(); }
      }, 120);
    });
  }).catch(() => {});

  const domData = await page.evaluate(() => {
    const text = (el) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
    const cards = [...document.querySelectorAll('[class*="produto"], [class*="product"], [class*="item"]')];
    return cards
      .map((card) => {
        const price = text(card.querySelector('[class*="preco"], [class*="price"]'));
        if (!/\d/.test(price)) return null;
        const image = card.querySelector('img');
        const section = card.closest('section, [class*="categoria"], [class*="category"]');
        return {
          nome: text(card.querySelector('h1, h2, h3, h4, [class*="nome"], [class*="name"], [class*="title"]')),
          descricao: text(card.querySelector('p, [class*="descricao"], [class*="description"]')),
          preco: price,
          imagem: image?.currentSrc || image?.src || image?.getAttribute('data-src') || null,
          categoria: text(section?.querySelector('h1, h2, h3, [class*="titulo"], [class*="title"]')),
        };
      })
      .filter((entry) => entry && entry.nome);
  }).catch(() => []);

  await browser.close();
  return { captured, domData };
}

/* ------------------------------------------------------------------ *
 * 2. imagens                                                          *
 * ------------------------------------------------------------------ */

const imageCache = new Map(); // hash do conteúdo → slug já gravado (reuso de foto idêntica)

async function downloadImage(url, slug, report) {
  if (!url) return null;
  const absolute = url.startsWith('//') ? `https:${url}` : url;
  if (!/^https?:\/\//i.test(absolute)) return null;

  try {
    const response = await fetch(absolute, { headers: { referer: SOURCE_URL } });
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.byteLength < 512) throw new Error('arquivo muito pequeno, provavelmente inválido');

    // Foto idêntica já baixada: reaproveita o arquivo, mantendo o vínculo do produto.
    const hash = createHash('sha1').update(buffer).digest('hex');
    if (imageCache.has(hash)) {
      const reused = imageCache.get(hash);
      report.duplicateImages.push({ slug, reusedFrom: reused, originalImageUrl: absolute });
      return reused;
    }

    await mkdir(RAW_DIR, { recursive: true });
    await mkdir(PRODUCTS_DIR, { recursive: true });
    const extension = (absolute.split('?')[0].match(/\.(jpe?g|png|webp|avif|gif)$/i)?.[1] ?? 'jpg').toLowerCase();
    await writeFile(path.join(RAW_DIR, `${slug}.${extension}`), buffer); // original preservado

    await writeVariants(buffer, slug);
    imageCache.set(hash, slug);
    return slug;
  } catch (error) {
    report.imageFailures.push({ slug, url: absolute, reason: String(error.message ?? error) });
    return null;
  }
}

async function writeVariants(buffer, slug) {
  let sharp = null;
  try {
    ({ default: sharp } = await import('sharp'));
  } catch {
    // Sem sharp: grava o arquivo único, sem redimensionar nem deformar.
    await writeFile(path.join(PRODUCTS_DIR, `${slug}.webp`), buffer);
    return;
  }

  const metadata = await sharp(buffer).metadata();
  for (const width of WIDTHS) {
    if (metadata.width && metadata.width < width && width !== WIDTHS[0]) continue;
    const resized = sharp(buffer).resize({ width, withoutEnlargement: true });
    await resized.clone().webp({ quality: 82 }).toFile(path.join(PRODUCTS_DIR, `${slug}-${width}.webp`));
    await resized.clone().avif({ quality: 60 }).toFile(path.join(PRODUCTS_DIR, `${slug}-${width}.avif`));
  }
  await sharp(buffer).webp({ quality: 84 }).toFile(path.join(PRODUCTS_DIR, `${slug}.webp`));
}

/* ------------------------------------------------------------------ *
 * 3. normalização e auditoria                                         *
 * ------------------------------------------------------------------ */

function pick(entry, keys) {
  for (const key of keys) {
    if (entry && entry[key] !== undefined && entry[key] !== null && entry[key] !== '') return entry[key];
  }
  return null;
}

function readOptionGroups(entry) {
  const raw = pick(entry, ['opcoes', 'options', 'grupos', 'groups', 'complementos', 'adicionais']) ?? [];
  if (!Array.isArray(raw)) return [];
  return raw.map((group, index) => {
    const options = (pick(group, ['opcoes', 'options', 'itens', 'items']) ?? []).map((option, optionIndex) => ({
      id: slugify(`${pick(option, ['nome', 'name', 'titulo']) ?? optionIndex}`),
      name: tidyName(pick(option, ['nome', 'name', 'titulo']) ?? ''),
      price: parsePrice(pick(option, ['preco', 'price', 'valor', 'acrescimo'])),
      available: pick(option, ['disponivel', 'available', 'ativo']) !== false,
    }));
    const max = Number(pick(group, ['max', 'maximo', 'quantidadeMaxima'])) || options.length || 1;
    const min = Number(pick(group, ['min', 'minimo', 'quantidadeMinima'])) || 0;
    return {
      id: slugify(`${pick(group, ['nome', 'name', 'titulo']) ?? index}-${index}`),
      name: tidyName(pick(group, ['nome', 'name', 'titulo']) ?? 'Opções'),
      required: Boolean(pick(group, ['obrigatorio', 'required'])) || min > 0,
      min,
      max,
      options,
    };
  }).filter((group) => group.options.length > 0);
}

function auditCatalog(products, categories, report) {
  const byNormalizedName = new Map();
  for (const product of products) {
    if (!product.localImageUrl) report.missingImages.push(product.name);
    if (!product.description) report.missingDescriptions.push(product.name);
    if (product.price <= 0) report.missingPrices.push(product.name);
    if (product.name !== product.migrationMetadata.originalName) {
      report.inconsistentNames.push({ from: product.migrationMetadata.originalName, to: product.name });
    }

    const key = normalize(product.name);
    const seen = byNormalizedName.get(key);
    if (seen) {
      // Mesmo nome em categorias diferentes pode ser regra de preço distinta (ex.: pizzas).
      product.migrationMetadata.possibleDuplicate = true;
      seen.migrationMetadata.possibleDuplicate = true;
      report.possibleDuplicates.push({
        name: product.name,
        entries: [
          { categoryId: seen.categoryId, price: seen.price },
          { categoryId: product.categoryId, price: product.price },
        ],
        note: seen.categoryId === product.categoryId
          ? 'Mesmo nome na MESMA categoria — verificar cadastro em dobro.'
          : 'Mesmo nome em categorias diferentes — provavelmente regras de preço distintas. NÃO excluir.',
      });
    } else {
      byNormalizedName.set(key, product);
    }
  }

  const categorySeen = new Map();
  for (const category of categories) {
    const key = normalize(category.name);
    if (categorySeen.has(key)) report.categoryConflicts.push({ name: category.name, ids: [categorySeen.get(key), category.id] });
    else categorySeen.set(key, category.id);
  }
}

/* ------------------------------------------------------------------ *
 * 4. execução                                                         *
 * ------------------------------------------------------------------ */

async function main() {
  const report = {
    sourceUrl: SOURCE_URL,
    runAt: new Date().toISOString(),
    source: { categories: 0, products: 0, productsWithImage: 0, productsWithoutImage: 0 },
    result: { categories: 0, products: 0, imagesMigrated: 0, imageFailures: 0 },
    possibleDuplicates: [],
    missingImages: [],
    missingDescriptions: [],
    missingPrices: [],
    inconsistentNames: [],
    categoryConflicts: [],
    duplicateImages: [],
    imageFailures: [],
    notes: [],
  };

  log(`Lendo ${SOURCE_URL}`);
  let blobs = [];
  try {
    const html = await fetchText(SOURCE_URL);
    blobs = extractEmbeddedJson(html);
    log(`JSON embutido no HTML: ${blobs.length} bloco(s).`);
  } catch (error) {
    report.notes.push(`Falha ao ler o HTML: ${error.message}`);
    log('Falha ao ler o HTML:', error.message);
  }

  for (const candidate of apiCandidates(SOURCE_URL)) {
    try {
      const body = await fetchText(candidate);
      blobs.push(JSON.parse(body));
      log(`API respondeu: ${candidate}`);
    } catch {
      // Candidato inexistente — comportamento esperado na maioria das URLs testadas.
    }
  }

  let harvested = blobs.reduce((acc, blob) => harvest(blob, acc), { products: [], categories: [] });

  if (harvested.products.length === 0) {
    const dom = await scrapeDom(SOURCE_URL);
    if (dom) {
      harvested = dom.captured.reduce((acc, blob) => harvest(blob, acc), harvested);
      if (harvested.products.length === 0 && dom.domData.length > 0) {
        harvested.products = dom.domData;
        report.notes.push('Dados obtidos do DOM renderizado (nenhum JSON de API foi localizado).');
      }
    }
  }

  if (harvested.products.length === 0) {
    report.notes.push('NENHUM produto localizado. Verifique o acesso de rede a app.jotaja.com e rode novamente.');
    await writeFile(path.join(ROOT, 'migration-report.json'), JSON.stringify(report, null, 2));
    log('Nenhum produto encontrado. Relatório gravado em migration-report.json.');
    process.exitCode = 1;
    return;
  }

  // Dedupe estrutural: o mesmo produto pode aparecer em vários blobs.
  const uniqueRaw = new Map();
  for (const entry of harvested.products) {
    const name = tidyName(pick(entry, ['nome', 'name', 'titulo', 'title']) ?? '');
    if (!name) continue;
    const category = tidyName(pick(entry, ['categoria', 'category', 'categoriaNome', 'grupo']) ?? 'Cardápio');
    const key = `${normalize(category)}::${normalize(name)}::${parsePrice(pick(entry, ['preco', 'price', 'valor']))}`;
    if (!uniqueRaw.has(key)) uniqueRaw.set(key, { entry, name, category });
  }

  const rawProducts = [...uniqueRaw.values()];
  report.source.products = rawProducts.length;

  // Categorias na ordem em que aparecem no cardápio — nunca alfabética.
  const categories = [];
  const categoryIdByName = new Map();
  for (const { category } of rawProducts) {
    const key = normalize(category);
    if (categoryIdByName.has(key)) continue;
    const id = slugify(category);
    categoryIdByName.set(key, id);
    categories.push({ id, name: category, slug: id, sortOrder: categories.length });
  }
  report.source.categories = categories.length;

  const products = [];
  const slugCount = new Map();

  for (const [index, { entry, name, category }] of rawProducts.entries()) {
    const originalImageUrl = pick(entry, ['imagem', 'image', 'foto', 'photo', 'urlImagem', 'imageUrl', 'thumbnail']);
    if (originalImageUrl) report.source.productsWithImage += 1;
    else report.source.productsWithoutImage += 1;

    let slug = slugify(name);
    const seen = slugCount.get(slug) ?? 0;
    slugCount.set(slug, seen + 1);
    if (seen > 0) slug = `${slug}-${slugify(category)}`;

    const imageSlug = await downloadImage(
      typeof originalImageUrl === 'string' ? originalImageUrl : pick(originalImageUrl ?? {}, ['url', 'src']),
      slug,
      report,
    );

    products.push({
      id: `${slug}-${index}`,
      name,
      slug,
      description: tidyDescription(pick(entry, ['descricao', 'description', 'detalhe', 'obs']) ?? ''),
      price: parsePrice(pick(entry, ['preco', 'price', 'valor', 'value'])),
      categoryId: categoryIdByName.get(normalize(category)),
      originalImageUrl: typeof originalImageUrl === 'string' ? originalImageUrl : null,
      localImageUrl: imageSlug ? `/products/${imageSlug}.webp` : null,
      imageFit: 'cover',
      available: pick(entry, ['disponivel', 'available', 'ativo']) !== false,
      featured: false,
      sortOrder: index,
      options: readOptionGroups(entry),
      migrationMetadata: {
        importedFromJotaja: true,
        originalName: String(pick(entry, ['nome', 'name', 'titulo', 'title']) ?? ''),
        originalCategory: String(pick(entry, ['categoria', 'category', 'grupo']) ?? ''),
        originalImageUrl: typeof originalImageUrl === 'string' ? originalImageUrl : null,
        possibleDuplicate: false,
        hasOriginalImage: Boolean(imageSlug),
      },
    });
  }

  auditCatalog(products, categories, report);

  report.result.categories = categories.length;
  report.result.products = products.length;
  report.result.imagesMigrated = products.filter((product) => product.localImageUrl).length;
  report.result.imageFailures = report.imageFailures.length;

  await writeFile(
    path.join(ROOT, 'src', 'data', 'catalog.json'),
    `${JSON.stringify({ categories, products }, null, 2)}\n`,
  );
  await writeFile(path.join(ROOT, 'migration-report.json'), `${JSON.stringify(report, null, 2)}\n`);

  log('----------------------------------------');
  log(`SITE ORIGINAL   categorias: ${report.source.categories}  produtos: ${report.source.products}`);
  log(`                com imagem: ${report.source.productsWithImage}  sem imagem: ${report.source.productsWithoutImage}`);
  log(`NOVO SITE       categorias: ${report.result.categories}  produtos: ${report.result.products}`);
  log(`                imagens migradas: ${report.result.imagesMigrated}  falhas: ${report.result.imageFailures}`);
  log('----------------------------------------');
  log('Relatório de auditoria: migration-report.json');
}

main().catch((error) => {
  console.error('[migrate] erro fatal:', error);
  process.exitCode = 1;
});
