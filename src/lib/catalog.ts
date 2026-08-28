import catalogJson from '@/data/catalog.json';
import storeJson from '@/data/store.json';
import type { Catalog, Category, Product, StoreSettings } from './types';
import { normalizeText } from './format';

export const catalog = catalogJson as unknown as Catalog;
export const storeSettings = storeJson as unknown as StoreSettings;

export function sortedCategories(): Category[] {
  return [...catalog.categories].sort((a, b) => a.sortOrder - b.sortOrder);
}

export function productsOfCategory(categoryId: string): Product[] {
  return catalog.products
    .filter((product) => product.categoryId === categoryId)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function featuredProducts(): Product[] {
  return catalog.products.filter((product) => product.featured).sort((a, b) => a.sortOrder - b.sortOrder);
}

/** Busca por nome, descrição e categoria, ignorando acentos. */
export function searchProducts(query: string): Product[] {
  const needle = normalizeText(query);
  if (needle.length === 0) return [];
  const categoryNameById = new Map(catalog.categories.map((c) => [c.id, normalizeText(c.name)]));
  return catalog.products.filter((product) => {
    const haystack = [
      normalizeText(product.name),
      normalizeText(product.description),
      categoryNameById.get(product.categoryId) ?? '',
    ].join(' ');
    return needle.split(/\s+/).every((term) => haystack.includes(term));
  });
}

export function enabledPaymentMethods() {
  return storeSettings.paymentMethods.filter((method) => method.enabled);
}
