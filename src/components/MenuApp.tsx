'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Category, Product } from '@/lib/types';
import { catalog, featuredProducts, searchProducts, sortedCategories, storeSettings } from '@/lib/catalog';
import Header from './Header';
import PromoCarousel from './PromoCarousel';
import SearchBar from './SearchBar';
import CategoryNavigation from './CategoryNavigation';
import CategorySection from './CategorySection';
import ProductCard from './ProductCard';
import ProductModal from './ProductModal';
import CartBar from './CartBar';
import CartDrawer from './CartDrawer';
import Footer from './Footer';
import { HomeSkeleton } from './Skeleton';
import { useStoreStatus } from './StoreStatus';

const FEATURED_ID = '__featured__';

export default function MenuApp() {
  const [query, setQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const sectionRefs = useRef(new Map<string, HTMLElement>());
  const status = useStoreStatus();

  useEffect(() => setReady(true), []);

  const categories = useMemo(() => sortedCategories(), []);
  const featured = useMemo(() => featuredProducts(), []);
  const results = useMemo(() => (query.trim() ? searchProducts(query) : null), [query]);

  const navCategories = useMemo<Category[]>(() => {
    const base = categories.filter((category) =>
      catalog.products.some((product) => product.categoryId === category.id),
    );
    return featured.length > 0
      ? [{ id: FEATURED_ID, name: 'Destaques', slug: 'destaques', sortOrder: -1 }, ...base]
      : base;
  }, [categories, featured.length]);

  const registerRef = useCallback((id: string, element: HTMLElement | null) => {
    if (element) sectionRefs.current.set(id, element);
    else sectionRefs.current.delete(id);
  }, []);

  // Destaca a categoria da seção visível enquanto o usuário rola.
  useEffect(() => {
    if (results) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) {
          const id = [...sectionRefs.current.entries()].find(([, el]) => el === visible.target)?.[0];
          if (id) setActiveCategory(id);
        }
      },
      { rootMargin: '-120px 0px -65% 0px', threshold: 0 },
    );
    sectionRefs.current.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [results, ready]);

  const scrollToCategory = (category: Category) => {
    const element = sectionRefs.current.get(category.id);
    if (!element) return;
    const offset = element.getBoundingClientRect().top + window.scrollY - 118;
    window.scrollTo({ top: offset, behavior: 'smooth' });
    setActiveCategory(category.id);
  };

  const empty = catalog.products.length === 0;

  return (
    <>
      <Header />

      <main id="conteudo">
        <div className="container">
          <PromoCarousel />
          <SearchBar value={query} onChange={setQuery} />
        </div>

        {!ready ? (
          <HomeSkeleton />
        ) : empty ? (
          <div className="container">
            <div className="empty empty--page">
              <h2 className="empty__title">Cardápio ainda não importado</h2>
              <p className="empty__text">
                Rode <code>npm run migrate</code> para importar categorias, produtos, preços e fotos
                do cardápio atual. Nada é cadastrado manualmente nem inventado.
              </p>
            </div>
          </div>
        ) : results ? (
          <div className="container">
            <h2 className="category-section__title">
              Resultados para “{query}”
              <span className="category-section__count">{results.length}</span>
            </h2>
            {results.length === 0 ? (
              <div className="empty">
                <h3 className="empty__title">Nada encontrado</h3>
                <p className="empty__text">Tente outro termo, como “pizza”, “burguer” ou “açaí”.</p>
              </div>
            ) : (
              <div className="product-grid">
                {results.map((product) => (
                  <ProductCard key={product.id} product={product} onOpen={setSelectedProduct} />
                ))}
              </div>
            )}
          </div>
        ) : (
          <>
            <CategoryNavigation
              categories={navCategories}
              activeId={activeCategory}
              onSelect={scrollToCategory}
            />
            <div className="container">
              {featured.length > 0 && (
                <CategorySection
                  firstSection
                  category={{ id: FEATURED_ID, name: 'Destaques da casa', slug: 'destaques', sortOrder: -1 }}
                  products={featured}
                  onOpenProduct={setSelectedProduct}
                  registerRef={registerRef}
                />
              )}
              {categories.map((category, index) => (
                <CategorySection
                  key={category.id}
                  firstSection={featured.length === 0 && index === 0}
                  category={category}
                  products={catalog.products
                    .filter((product) => product.categoryId === category.id)
                    .sort((a, b) => a.sortOrder - b.sortOrder)}
                  onOpenProduct={setSelectedProduct}
                  registerRef={registerRef}
                />
              ))}
            </div>
          </>
        )}
      </main>

      <Footer />

      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        storeOpen={status.open || storeSettings.schedulingEnabled}
      />
      <CartBar onOpen={() => setCartOpen(true)} />
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        storeOpen={status.open || storeSettings.schedulingEnabled}
      />
    </>
  );
}
