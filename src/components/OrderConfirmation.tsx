'use client';

import { useEffect, useState } from 'react';
import { formatPrice } from '@/lib/format';
import { storeSettings } from '@/lib/catalog';
import {
  ORDER_STATUS_FLOW,
  ORDER_STATUS_LABEL,
  whatsappUrl,
  type OrderDraft,
  type OrderStatus,
} from '@/lib/order';

const STORAGE_KEY = 'suellen.order.status.v1';

/**
 * Status do pedido guardado localmente: a loja confirma pelo WhatsApp e o
 * cliente acompanha aqui. Sem backend, nada é inventado como automático.
 */
export default function OrderConfirmation({ order, onNewOrder }: { order: OrderDraft; onNewOrder: () => void }) {
  const flow = ORDER_STATUS_FLOW[order.mode];
  const [status, setStatus] = useState<OrderStatus>('received');
  const waUrl = whatsappUrl(order);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as { code: string; status: OrderStatus };
        if (saved.code === order.code) setStatus(saved.status);
      }
    } catch {
      /* storage é opcional */
    }
  }, [order.code]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ code: order.code, status }));
    } catch {
      /* storage é opcional */
    }
  }, [order.code, status]);

  const currentIndex = flow.indexOf(status);

  return (
    <div className="confirm">
      <div className="confirm__hero">
        <span className="confirm__check" aria-hidden="true">✓</span>
        <h2 className="confirm__title">Pedido realizado!</h2>
        <p className="confirm__code">Pedido <strong>#{order.code}</strong></p>
      </div>

      <ol className="tracker" aria-label="Status do pedido">
        {flow.map((step, index) => (
          <li key={step} className={index <= currentIndex ? 'is-done' : ''}>
            <span className="tracker__dot" aria-hidden="true" />
            <span className="tracker__label">{ORDER_STATUS_LABEL[step]}</span>
            {index === currentIndex && <span className="badge badge--live">Agora</span>}
          </li>
        ))}
      </ol>

      {currentIndex < flow.length - 1 && (
        <button
          type="button"
          className="btn btn--outline btn--block"
          onClick={() => setStatus(flow[currentIndex + 1])}
        >
          Avançar para: {ORDER_STATUS_LABEL[flow[currentIndex + 1]]}
        </button>
      )}

      <dl className="confirm__facts">
        <div><dt>Tempo estimado</dt><dd>{storeSettings.deliveryTimeMin} a {storeSettings.deliveryTimeMax} min</dd></div>
        <div><dt>Pagamento</dt><dd>{order.paymentLabel}</dd></div>
        <div>
          <dt>{order.mode === 'delivery' ? 'Endereço' : 'Retirada'}</dt>
          <dd>
            {order.mode === 'delivery'
              ? `${order.customer.street}, ${order.customer.number} — ${order.customer.district}`
              : storeSettings.address || 'No balcão da loja'}
          </dd>
        </div>
      </dl>

      <ul className="confirm__items">
        {order.items.map((item) => (
          <li key={item.key}>
            <span>{item.quantity}x {item.name}</span>
            <span>{formatPrice(item.unitPrice * item.quantity)}</span>
          </li>
        ))}
      </ul>

      <div className="confirm__total">
        <span>Total</span>
        <span>{formatPrice(order.total)}</span>
      </div>

      {waUrl ? (
        <a className="btn btn--primary btn--block" href={waUrl} target="_blank" rel="noreferrer">
          Enviar pedido pelo WhatsApp
        </a>
      ) : (
        <p className="checkout__hint">
          Cadastre o WhatsApp da loja no painel para habilitar o envio automático do pedido.
        </p>
      )}
      <button type="button" className="btn btn--ghost btn--block" onClick={onNewOrder}>
        Fazer novo pedido
      </button>
    </div>
  );
}
