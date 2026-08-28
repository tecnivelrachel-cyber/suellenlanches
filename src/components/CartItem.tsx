'use client';

import type { CartItem as CartItemType } from '@/lib/types';
import { formatPrice } from '@/lib/format';
import ProductImage from './ProductImage';
import QuantitySelector from './QuantitySelector';

interface Props {
  item: CartItemType;
  onQuantity: (key: string, quantity: number) => void;
  onRemove: (key: string) => void;
}

export default function CartItem({ item, onQuantity, onRemove }: Props) {
  return (
    <li className="cart-item">
      <div className="cart-item__media">
        <ProductImage src={item.localImageUrl} alt={item.name} fit={item.imageFit} sizes="64px" />
      </div>
      <div className="cart-item__body">
        <h3 className="cart-item__name">{item.name}</h3>
        {item.selections.length > 0 && (
          <p className="cart-item__meta">
            {item.selections.map((selection) => selection.optionName).join(', ')}
          </p>
        )}
        {item.note && <p className="cart-item__note">Obs.: {item.note}</p>}
        <div className="cart-item__row">
          <QuantitySelector
            value={item.quantity}
            min={1}
            label={item.name}
            onChange={(value) => onQuantity(item.key, value)}
          />
          <span className="cart-item__price">{formatPrice(item.unitPrice * item.quantity)}</span>
        </div>
        <button type="button" className="link-danger" onClick={() => onRemove(item.key)}>
          Remover
        </button>
      </div>
    </li>
  );
}
