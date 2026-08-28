# Suellen Lanchonete e Pizzaria — Delivery

Site de pedidos e delivery, mobile first, construído do zero para a Suellen
Lanchonete e Pizzaria. Nenhum elemento de layout do sistema antigo foi reaproveitado —
apenas os **dados** e as **fotos** do cardápio, importados automaticamente.

## Stack

Next.js (App Router) · React · TypeScript · CSS com variáveis de marca. Sem
dependência de runtime além do próprio Next.

## Rodando

```bash
npm install
npm run migrate   # importa cardápio + fotos do site antigo (ver abaixo)
npm run dev       # http://localhost:3000
```

## Migração do cardápio

```bash
npm run migrate
# ou apontando outra URL:
JOTAJA_URL="https://app.jotaja.com/suellenlanchoneteepizzaria" npm run migrate
```

O script `scripts/migrate-jotaja.mjs`:

1. lê a página da loja e procura o JSON do cardápio embutido no HTML;
2. testa os endpoints de API prováveis da aplicação;
3. se nada aparecer, abre a página em navegador headless, captura as requisições
   XHR e, em último caso, varre o DOM renderizado (rolando até o fim para
   disparar o lazy-load de todas as categorias);
4. baixa **cada foto** vinculada a cada produto, preserva o original em
   `migration/raw/` e gera variantes `-300`, `-600` e `-1200` em WebP e AVIF em
   `public/products/`;
5. escreve `src/data/catalog.json` e o relatório `migration-report.json`.

Fotos idênticas são detectadas por hash e o arquivo é reaproveitado — cada
produto mantém o próprio vínculo. Depois da migração o site **não depende mais**
de `app.jotaja.com` nem de `imagens.jotaja.com`.

### Regras que o script respeita

- preço, nome e descrição vêm do cardápio original, sem arredondar nem inventar;
- nomes comerciais (Braden Burguer, Galis Mix, Mata Fome, D Tona Tudo) são
  preservados; só unidades evidentes são padronizadas (`600ML` → `600 ml`);
- descrições só têm a apresentação corrigida (`Pão. carne` → `Pão, carne`) —
  nenhum ingrediente é adicionado ou removido;
- produto sem foto recebe placeholder "Foto em breve" e
  `hasOriginalImage: false`, nunca uma imagem de banco ou gerada;
- nada é apagado: duplicidades e conflitos vão para o relatório de auditoria.

### Relatório `migration-report.json`

Traz a contagem comparativa (categorias/produtos/fotos no original × no novo
site) e as listas `possibleDuplicates`, `missingImages`, `missingDescriptions`,
`missingPrices`, `inconsistentNames`, `categoryConflicts`, `duplicateImages` e
`imageFailures`.

Produtos com o mesmo nome em categorias diferentes — o caso de **Pizzas** e
**Pizza 4 Sabores** — são marcados com `possibleDuplicate: true` e **mantidos**,
porque os preços costumam representar regras distintas.

## Otimização de imagens

```bash
npm run images
```

Gera as variantes `-300`, `-600` e `-1200` em WebP e AVIF para qualquer foto
solta em `public/products/`. Reduz sem ampliar — uma foto pequena não vira uma
variante grande e borrada — e pula o que já está atualizado. Rode depois de
trocar uma foto pelo painel.

## Configuração da loja

Tudo em `src/data/store.json`: horários, pedido mínimo, taxa, telefone,
WhatsApp, banners, cupons e formas de pagamento.

- **Só aparece o que está habilitado.** As formas de pagamento nascem com
  `enabled: false` — nada é exibido antes de ser confirmado.
- **A chave Pix vem de `pixKey`** e de nenhum outro lugar. Vazia, o Pix não é
  oferecido como pronto.
- **A logo tem um único ponto de troca:** `store.logo`. Substitua o arquivo em
  `public/branding/` (ou mude o caminho) e ele muda em todo o site.

  A marca atual é um desenho vetorial **provisório** (`logo-suellen.svg`), feito
  na paleta da casa enquanto a logomarca oficial em alta resolução não chega.
  Para trocar, sobrescreva `public/branding/logo-suellen.png` — o nome já é o que
  `store.logo` aponta. Depois regenere o ícone menor do PWA:

  ```bash
  node -e "require('sharp')('public/branding/logo-suellen.png').resize(192,192).png().toFile('public/branding/logo-suellen-192.png')"
  ```

## Painel

`/admin` — separado da experiência do cliente. Edita nome, descrição, preço,
categoria, enquadramento da foto, disponibilidade, destaque e ordem, e exporta
`catalog.json` / `store.json` prontos para substituir os arquivos em `src/data/`.
Trocar a foto altera **apenas** a imagem.

## Estrutura

```
src/
  app/          layout, home, /admin, /privacidade, estilos
  components/   Header, StoreStatus, StoreInfo, PromoCarousel, SearchBar,
                CategoryNavigation, CategorySection, ProductCard, ProductImage,
                ProductModal, OptionGroup, QuantitySelector, CartBar, CartDrawer,
                CartItem, CouponField, OrderSummary, Checkout, OrderConfirmation,
                EmptyCart, Toast, Skeleton, Footer
  context/      CartContext, ToastContext
  lib/          types, format (Intl pt-BR), hours, order (WhatsApp), catalog
  data/         catalog.json, store.json
scripts/        migrate-jotaja.mjs
public/         branding/, products/, manifest.webmanifest
```
