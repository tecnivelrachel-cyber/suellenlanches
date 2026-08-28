'use client';

import { useEffect, useState } from 'react';
import { useCart } from '@/context/CartContext';
import type { OrderDraft } from '@/lib/order';
import CartItem from './CartItem';
import EmptyCart from './EmptyCart';
import CouponField from './CouponField';
import OrderSummary from './OrderSummary';
import Checkout from './Checkout';
import OrderConfirmation from './OrderConfirmation';

type Stage = 'cart' | 'checkout' | 'done';

interface Props {
  open: boolean;
  onClose: () => void;
  storeOpen: boolean;
}

export default function CartDrawer({ open, onClose, storeOpen }: Props) {
  const cart = useCart();
  const [stage, setStage] = useState<Stage>('cart');
  const [order, setOrder] = useState<OrderDraft | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  const titles: Record<Stage, string> = { cart: 'Seu pedido', checkout: 'Finalizar pedido', done: 'Pedido confirmado' };

  return (
    <div className="sheet-backdrop" onClick={onClose} role="presentation">
      <aside
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-label={titles[stage]}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="drawer__head">
          <h2 className="drawer__title">{titles[stage]}</h2>
          <button type="button" className="sheet__close tap" onClick={onClose} aria-label="Fechar">×</button>
        </header>

        <div className="drawer__scroll">
          {stage === 'done' && order ? (
            <OrderConfirmation
              order={order}
              onNewOrder={() => { cart.clear(); setOrder(null); setStage('cart'); onClose(); }}
            />
          ) : stage === 'checkout' ? (
            <Checkout
              storeOpen={storeOpen}
              onBack={() => setStage('cart')}
              onDone={(draft) => { setOrder(draft); setStage('done'); }}
            />
          ) : cart.items.length === 0 ? (
            <EmptyCart onBrowse={onClose} />
          ) : (
            <>
              <ul className="cart-list">
                {cart.items.map((item) => (
                  <CartItem key={item.key} item={item} onQuantity={cart.setQuantity} onRemove={cart.removeItem} />
                ))}
              </ul>
              <CouponField />
              <OrderSummary />
            </>
          )}
        </div>

        {stage === 'cart' && cart.items.length > 0 && (
          <div className="drawer__foot">
            <button
              type="button"
              className="btn btn--primary btn--block"
              onClick={() => setStage('checkout')}
              disabled={!storeOpen || !cart.meetsMinimum}
            >
              {storeOpen ? 'Continuar' : 'Loja fechada'}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
