'use client';

import type { Product } from '@/lib/types';
import { formatPrice } from '@/lib/format';
import ProductImage from './ProductImage';

interface Props {
  product: Product;
  onOpen: (product: Product) => void;
  priority?: boolean;
}

export default function ProductCard({ product, onOpen, priority }: Props) {
  const disabled = !product.available;

  return (
    <article className={`product-card ${disabled ? 'is-unavailable' : ''}`}>
      <button
        type="button"
        className="product-card__hit"
        onClick={() => !disabled && onOpen(product)}
        disabled={disabled}
        aria-label={`${product.name}, ${formatPrice(product.price)}${disabled ? ', indisponível' : ''}`}
      >
        <div className="product-card__body">
          <h3 className="product-card__name">{product.name}</h3>
          {product.description && <p className="product-card__desc">{product.description}</p>}
          <div className="product-card__footer">
            <span className="product-card__price">{formatPrice(product.price)}</span>
            {disabled && <span className="badge badge--muted">Indisponível</span>}
          </div>
        </div>
        <div className="product-card__media">
          <ProductImage
            src={product.localImageUrl}
            alt={product.name}
            fit={product.imageFit}
            sizes="(max-width: 768px) 112px, 160px"
            priority={priority}
          />
          {!disabled && <span className="product-card__add" aria-hidden="true">+</span>}
        </div>
      </button>
    </article>
  );
}
