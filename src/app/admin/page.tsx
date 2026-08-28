'use client';

import { useMemo, useRef, useState } from 'react';
import { catalog, storeSettings } from '@/lib/catalog';
import { formatPrice } from '@/lib/format';
import type { Product } from '@/lib/types';

/**
 * Painel administrativo — separado da experiência do cliente.
 * Edita em memória e exporta os JSONs prontos para substituir src/data/.
 * Não altera preço/descrição ao trocar apenas a foto.
 */
export default function Admin() {
  const [products, setProducts] = useState<Product[]>(() =>
    [...catalog.products].sort((a, b) => a.sortOrder - b.sortOrder),
  );
  const [logo, setLogo] = useState(storeSettings.logo);
  const [filter, setFilter] = useState('');
  const uploadRefs = useRef(new Map<string, HTMLInputElement>());

  const categories = useMemo(
    () => new Map(catalog.categories.map((category) => [category.id, category.name])),
    [],
  );

  const patch = (id: string, changes: Partial<Product>) =>
    setProducts((current) => current.map((product) => (product.id === id ? { ...product, ...changes } : product)));

  const move = (id: string, direction: -1 | 1) =>
    setProducts((current) => {
      const index = current.findIndex((product) => product.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next.map((product, order) => ({ ...product, sortOrder: order }));
    });

  const download = (filename: string, data: unknown) => {
    const blob = new Blob([`${JSON.stringify(data, null, 2)}\n`], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const visible = products.filter((product) =>
    product.name.toLowerCase().includes(filter.toLowerCase()),
  );

  return (
    <main className="container admin">
      <h1 className="admin__title">Painel · {storeSettings.name}</h1>

      <section className="admin__panel">
        <h2 className="checkout__title">Identidade visual</h2>
        <label className="field">
          <span className="field__label">Logomarca (caminho único usado em todo o site)</span>
          <input className="field__input" value={logo} onChange={(event) => setLogo(event.target.value)} />
        </label>
        <p className="checkout__hint">
          Envie o arquivo para <code>public/branding/</code> e aponte o caminho aqui. Só existe um lugar
          para trocar a logo: <code>store.logo</code>.
        </p>
        <button
          type="button"
          className="btn btn--outline"
          onClick={() => download('store.json', { ...storeSettings, logo })}
        >
          Exportar store.json
        </button>
      </section>

      <section className="admin__panel">
        <div className="admin__head">
          <h2 className="checkout__title">Produtos ({products.length})</h2>
          <input
            className="field__input admin__filter"
            placeholder="Filtrar por nome"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          />
        </div>

        {products.length === 0 && (
          <p className="checkout__hint">Cardápio vazio. Rode <code>npm run migrate</code> primeiro.</p>
        )}

        <ul className="admin__list">
          {visible.map((product) => (
            <li key={product.id} className="admin__item">
              <div className="admin__row">
                <input
                  className="field__input"
                  value={product.name}
                  onChange={(event) => patch(product.id, { name: event.target.value })}
                  aria-label={`Nome de ${product.name}`}
                />
                <input
                  className="field__input admin__price"
                  inputMode="decimal"
                  value={product.price}
                  onChange={(event) => patch(product.id, { price: Number(event.target.value) || 0 })}
                  aria-label={`Preço de ${product.name}`}
                />
              </div>
              <textarea
                className="field__input"
                rows={2}
                value={product.description}
                onChange={(event) => patch(product.id, { description: event.target.value })}
                aria-label={`Descrição de ${product.name}`}
              />
              <div className="admin__row admin__row--wrap">
                <select
                  className="field__input"
                  value={product.categoryId}
                  onChange={(event) => patch(product.id, { categoryId: event.target.value })}
                  aria-label={`Categoria de ${product.name}`}
                >
                  {[...categories].map(([id, name]) => (
                    <option key={id} value={id}>{name}</option>
                  ))}
                </select>
                <select
                  className="field__input"
                  value={product.imageFit}
                  onChange={(event) => patch(product.id, { imageFit: event.target.value as 'cover' | 'contain' })}
                  aria-label={`Enquadramento da foto de ${product.name}`}
                >
                  <option value="cover">Foto: preencher (cover)</option>
                  <option value="contain">Foto: inteira (contain)</option>
                </select>
              </div>
              <div className="admin__row admin__row--wrap">
                <label className="admin__check">
                  <input
                    type="checkbox"
                    checked={product.available}
                    onChange={(event) => patch(product.id, { available: event.target.checked })}
                  />
                  Disponível
                </label>
                <label className="admin__check">
                  <input
                    type="checkbox"
                    checked={product.featured}
                    onChange={(event) => patch(product.id, { featured: event.target.checked })}
                  />
                  Destaque
                </label>
                <button type="button" className="btn btn--ghost" onClick={() => move(product.id, -1)}>↑</button>
                <button type="button" className="btn btn--ghost" onClick={() => move(product.id, 1)}>↓</button>
                <button
                  type="button"
                  className="btn btn--outline"
                  onClick={() => uploadRefs.current.get(product.id)?.click()}
                >
                  Trocar foto
                </button>
                <input
                  ref={(element) => { if (element) uploadRefs.current.set(product.id, element); }}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    // Troca APENAS a imagem — preço, nome e descrição ficam intactos.
                    patch(product.id, { localImageUrl: `/products/${product.slug}.webp` });
                    alert(
                      `Salve o arquivo como public/products/${product.slug}.webp\n` +
                      `Arquivo escolhido: ${file.name}`,
                    );
                  }}
                />
              </div>
              <p className="admin__meta">
                {categories.get(product.categoryId)} · {formatPrice(product.price)}
                {product.migrationMetadata.possibleDuplicate && ' · possível duplicado'}
                {!product.migrationMetadata.hasOriginalImage && ' · sem foto original'}
              </p>
            </li>
          ))}
        </ul>

        <button
          type="button"
          className="btn btn--primary"
          onClick={() => download('catalog.json', { categories: catalog.categories, products })}
        >
          Exportar catalog.json
        </button>
      </section>
    </main>
  );
}
