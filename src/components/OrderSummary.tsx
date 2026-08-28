'use client';

import { useCart } from '@/context/CartContext';
import { formatPrice } from '@/lib/format';
import { storeSettings } from '@/lib/catalog';

export default function OrderSummary() {
  const { subtotal, discount, deliveryFee, total, mode, meetsMinimum } = useCart();

  return (
    <div className="summary">
      <div className="summary__row">
        <span>Subtotal</span>
        <span>{formatPrice(subtotal)}</span>
      </div>
      {mode === 'delivery' && (
        <div className="summary__row">
          <span>Taxa de entrega</span>
          <span>{deliveryFee > 0 ? formatPrice(deliveryFee) : 'Grátis'}</span>
        </div>
      )}
      {discount > 0 && (
        <div className="summary__row summary__row--discount">
          <span>Desconto</span>
          <span>− {formatPrice(discount)}</span>
        </div>
      )}
      <div className="summary__row summary__row--total">
        <span>Total</span>
        <span>{formatPrice(total)}</span>
      </div>
      {!meetsMinimum && (
        <p className="summary__warning">
          Pedido mínimo de {formatPrice(storeSettings.minimumOrder)} (sem a taxa de entrega).
        </p>
      )}
    </div>
  );
}
