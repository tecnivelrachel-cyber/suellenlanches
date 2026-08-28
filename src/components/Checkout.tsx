'use client';

import { useState } from 'react';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import { enabledPaymentMethods, storeSettings } from '@/lib/catalog';
import { formatPrice } from '@/lib/format';
import { generateOrderCode, type CustomerData, type OrderDraft } from '@/lib/order';
import OrderSummary from './OrderSummary';
import CouponField from './CouponField';

const EMPTY_CUSTOMER: CustomerData = {
  name: '', phone: '', zip: '', street: '', number: '', complement: '', district: '', reference: '',
};

interface Props {
  onDone: (order: OrderDraft) => void;
  onBack: () => void;
  storeOpen: boolean;
}

export default function Checkout({ onDone, onBack, storeOpen }: Props) {
  const cart = useCart();
  const { notify } = useToast();
  const [customer, setCustomer] = useState<CustomerData>(EMPTY_CUSTOMER);
  const [payment, setPayment] = useState<string>('');
  const [needsChange, setNeedsChange] = useState(false);
  const [changeFor, setChangeFor] = useState('');

  const methods = enabledPaymentMethods();
  const set = (field: keyof CustomerData) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setCustomer((current) => ({ ...current, [field]: event.target.value }));

  const validate = (): string | null => {
    if (!storeOpen) return 'A loja está fechada no momento.';
    if (cart.items.length === 0) return 'Sua sacola está vazia.';
    if (!cart.meetsMinimum) return `Pedido mínimo de ${formatPrice(storeSettings.minimumOrder)}.`;
    if (customer.name.trim().length < 2) return 'Informe seu nome.';
    if (customer.phone.replace(/\D/g, '').length < 10) return 'Informe um WhatsApp válido.';
    if (cart.mode === 'delivery') {
      if (!customer.street.trim()) return 'Informe a rua.';
      if (!customer.number.trim()) return 'Informe o número.';
      if (!customer.district.trim()) return 'Informe o bairro.';
    }
    if (methods.length > 0 && !payment) return 'Escolha a forma de pagamento.';
    if (payment === 'cash' && needsChange && Number(changeFor.replace(',', '.')) <= cart.total) {
      return 'O valor do troco deve ser maior que o total.';
    }
    return null;
  };

  const submit = () => {
    const error = validate();
    if (error) {
      notify(error, 'error');
      return;
    }
    const method = methods.find((candidate) => candidate.id === payment);
    onDone({
      code: generateOrderCode(),
      createdAt: new Date().toISOString(),
      mode: cart.mode,
      items: cart.items,
      customer,
      payment: method?.id ?? null,
      paymentLabel: method?.label ?? 'A combinar',
      changeFor: payment === 'cash' && needsChange ? Number(changeFor.replace(',', '.')) : null,
      subtotal: cart.subtotal,
      discount: cart.discount,
      deliveryFee: cart.deliveryFee,
      total: cart.total,
      couponCode: cart.coupon?.code ?? null,
    });
  };

  return (
    <div className="checkout">
      <button type="button" className="link-back" onClick={onBack}>← Voltar ao pedido</button>

      <section className="checkout__step">
        <h3 className="checkout__title">Entrega ou retirada</h3>
        <div className="segmented" role="radiogroup" aria-label="Entrega ou retirada">
          {storeSettings.deliveryEnabled && (
            <button
              type="button" role="radio" aria-checked={cart.mode === 'delivery'}
              className={cart.mode === 'delivery' ? 'is-active' : ''}
              onClick={() => cart.setMode('delivery')}
            >Entrega</button>
          )}
          {storeSettings.pickupEnabled && (
            <button
              type="button" role="radio" aria-checked={cart.mode === 'pickup'}
              className={cart.mode === 'pickup' ? 'is-active' : ''}
              onClick={() => cart.setMode('pickup')}
            >Retirar no local</button>
          )}
        </div>
      </section>

      <section className="checkout__step">
        <h3 className="checkout__title">Seus dados</h3>
        <label className="field">
          <span className="field__label">Nome</span>
          <input className="field__input" value={customer.name} onChange={set('name')} autoComplete="name" />
        </label>
        <label className="field">
          <span className="field__label">WhatsApp</span>
          <input className="field__input" inputMode="tel" value={customer.phone} onChange={set('phone')} placeholder="(00) 00000-0000" autoComplete="tel" />
        </label>
      </section>

      {cart.mode === 'delivery' && (
        <section className="checkout__step">
          <h3 className="checkout__title">Endereço de entrega</h3>
          <div className="field-grid">
            <label className="field"><span className="field__label">CEP</span>
              <input className="field__input" inputMode="numeric" value={customer.zip} onChange={set('zip')} autoComplete="postal-code" /></label>
            <label className="field"><span className="field__label">Número</span>
              <input className="field__input" inputMode="numeric" value={customer.number} onChange={set('number')} /></label>
          </div>
          <label className="field"><span className="field__label">Rua</span>
            <input className="field__input" value={customer.street} onChange={set('street')} autoComplete="address-line1" /></label>
          <div className="field-grid">
            <label className="field"><span className="field__label">Bairro</span>
              <input className="field__input" value={customer.district} onChange={set('district')} /></label>
            <label className="field"><span className="field__label">Complemento</span>
              <input className="field__input" value={customer.complement} onChange={set('complement')} /></label>
          </div>
          <label className="field"><span className="field__label">Ponto de referência</span>
            <input className="field__input" value={customer.reference} onChange={set('reference')} /></label>
        </section>
      )}

      <section className="checkout__step">
        <h3 className="checkout__title">Pagamento</h3>
        {methods.length === 0 ? (
          <p className="checkout__hint">
            As formas de pagamento ainda não foram configuradas no painel. Combine o pagamento com a loja ao confirmar o pedido.
          </p>
        ) : (
          <div className="optgroup__list">
            {methods.map((method) => (
              <label key={method.id} className={`option ${payment === method.id ? 'is-checked' : ''}`}>
                <input type="radio" name="pagamento" checked={payment === method.id} onChange={() => setPayment(method.id)} />
                <span className="option__name">{method.label}</span>
              </label>
            ))}
          </div>
        )}

        {payment === 'pix' && (
          storeSettings.pixKey ? (
            <div className="notice">
              <strong>Chave Pix</strong>
              <code>{storeSettings.pixKey}</code>
              {storeSettings.pixKeyOwner && <span>{storeSettings.pixKeyOwner}</span>}
            </div>
          ) : (
            <p className="checkout__hint">A chave Pix ainda não foi cadastrada no painel da loja.</p>
          )
        )}

        {payment === 'cash' && (
          <div className="checkout__sub">
            <span className="field__label">Precisa de troco?</span>
            <div className="segmented segmented--sm" role="radiogroup" aria-label="Precisa de troco?">
              <button type="button" role="radio" aria-checked={!needsChange} className={!needsChange ? 'is-active' : ''} onClick={() => setNeedsChange(false)}>Não</button>
              <button type="button" role="radio" aria-checked={needsChange} className={needsChange ? 'is-active' : ''} onClick={() => setNeedsChange(true)}>Sim</button>
            </div>
            {needsChange && (
              <label className="field">
                <span className="field__label">Troco para quanto?</span>
                <input className="field__input" inputMode="decimal" value={changeFor} onChange={(event) => setChangeFor(event.target.value)} placeholder="Ex.: 50,00" />
              </label>
            )}
          </div>
        )}
      </section>

      <section className="checkout__step">
        <CouponField />
        <OrderSummary />
      </section>

      <button type="button" className="btn btn--primary btn--block" onClick={submit} disabled={!storeOpen}>
        {storeOpen ? <>Finalizar pedido <span aria-hidden="true">•</span> {formatPrice(cart.total)}</> : 'Loja fechada'}
      </button>
    </div>
  );
}
