'use client';

import { useCart } from '@/context/CartContext';
import { formatPrice } from '@/lib/format';

export default function CartBar({ onOpen }: { onOpen: () => void }) {
  const { count, subtotal } = useCart();
  if (count === 0) return null;

  return (
    <div className="cartbar">
      <button type="button" className="cartbar__btn" onClick={onOpen}>
        <span className="cartbar__icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M6 8h12l-1 12H7L6 8z" strokeLinejoin="round" />
            <path d="M9 8a3 3 0 0 1 6 0" strokeLinecap="round" />
          </svg>
        </span>
        <span className="cartbar__label">Ver pedido</span>
        <span className="cartbar__count">{count} {count === 1 ? 'item' : 'itens'}</span>
        <span className="cartbar__total">{formatPrice(subtotal)}</span>
      </button>
    </div>
  );
}
