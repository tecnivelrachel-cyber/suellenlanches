'use client';

import type { Category, Product } from '@/lib/types';
import ProductCard from './ProductCard';

interface Props {
  category: Category;
  products: Product[];
  onOpenProduct: (product: Product) => void;
  registerRef: (id: string, element: HTMLElement | null) => void;
  firstSection?: boolean;
}

export default function CategorySection({ category, products, onOpenProduct, registerRef, firstSection }: Props) {
  if (products.length === 0) return null;

  return (
    <section
      className="category-section"
      id={`cat-${category.slug}`}
      ref={(element) => registerRef(category.id, element)}
      aria-labelledby={`cat-title-${category.slug}`}
    >
      <h2 className="category-section__title" id={`cat-title-${category.slug}`}>
        {category.name}
        <span className="category-section__count">{products.length}</span>
      </h2>
      <div className="product-grid">
        {products.map((product, index) => (
          <ProductCard
            key={product.id}
            product={product}
            onOpen={onOpenProduct}
            priority={Boolean(firstSection) && index < 2}
          />
        ))}
      </div>
    </section>
  );
}
