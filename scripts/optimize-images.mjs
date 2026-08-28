#!/usr/bin/env node
/**
 * Gera as variantes responsivas de qualquer foto solta em public/products.
 *
 *   node scripts/optimize-images.mjs
 *
 * Use depois de trocar uma foto pelo painel: basta soltar o arquivo novo em
 * public/products/<slug>.<ext> e rodar o script. Ele cria <slug>-300, -600 e
 * -1200 em WebP e AVIF, sem esticar nem deformar (só reduz, nunca amplia).
 *
 * Idempotente: pula variantes já existentes e mais recentes que a origem.
 */

import { readdir, stat, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PRODUCTS_DIR = path.join(ROOT, 'public', 'products');
const WIDTHS = [300, 600, 1200];
const SOURCE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif']);
/** Nomes que já são variantes geradas — não servem de origem. */
const VARIANT_PATTERN = new RegExp(`-(${WIDTHS.join('|')})\\.(webp|avif)$`, 'i');

const log = (...args) => console.log('[images]', ...args);

async function newerThan(candidate, reference) {
  try {
    const [a, b] = await Promise.all([stat(candidate), stat(reference)]);
    return a.mtimeMs >= b.mtimeMs;
  } catch {
    return false;
  }
}

async function main() {
  let sharp;
  try {
    ({ default: sharp } = await import('sharp'));
  } catch {
    console.error('[images] sharp não está instalado. Rode: npm install');
    process.exitCode = 1;
    return;
  }

  await mkdir(PRODUCTS_DIR, { recursive: true });
  const entries = await readdir(PRODUCTS_DIR).catch(() => []);
  const sources = entries.filter(
    (name) => SOURCE_EXTENSIONS.has(path.extname(name).toLowerCase()) && !VARIANT_PATTERN.test(name),
  );

  if (sources.length === 0) {
    log('Nenhuma foto em public/products. Rode `npm run migrate` primeiro.');
    return;
  }

  let generated = 0;
  let skipped = 0;

  for (const name of sources) {
    const source = path.join(PRODUCTS_DIR, name);
    const slug = path.basename(name, path.extname(name));
    const metadata = await sharp(source).metadata();

    for (const width of WIDTHS) {
      // Não amplia: uma foto pequena não vira uma variante grande borrada.
      if (metadata.width && metadata.width < width && width !== WIDTHS[0]) continue;

      for (const [format, options] of [['webp', { quality: 82 }], ['avif', { quality: 60 }]]) {
        const target = path.join(PRODUCTS_DIR, `${slug}-${width}.${format}`);
        if (await newerThan(target, source)) {
          skipped += 1;
          continue;
        }
        await sharp(source)
          .resize({ width, withoutEnlargement: true })
          [format](options)
          .toFile(target);
        generated += 1;
      }
    }
  }

  log(`${sources.length} foto(s) · ${generated} variante(s) gerada(s) · ${skipped} já atualizada(s)`);
}

main().catch((error) => {
  console.error('[images] erro:', error);
  process.exitCode = 1;
});
