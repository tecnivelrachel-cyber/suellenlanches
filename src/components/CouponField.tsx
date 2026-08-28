'use client';

import { useState } from 'react';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';

export default function CouponField() {
  const { coupon, couponError, applyCoupon, removeCoupon } = useCart();
  const { notify } = useToast();
  const [code, setCode] = useState('');

  if (coupon) {
    return (
      <div className="coupon coupon--applied">
        <span>Cupom <strong>{coupon.code}</strong> aplicado</span>
        <button type="button" className="link-danger" onClick={removeCoupon}>Remover</button>
      </div>
    );
  }

  return (
    <div className="coupon">
      <label className="coupon__label" htmlFor="cupom">Tem cupom?</label>
      <div className="coupon__row">
        <input
          id="cupom"
          className="field__input"
          placeholder="Digite seu cupom"
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          autoComplete="off"
        />
        <button
          type="button"
          className="btn btn--outline"
          onClick={() => {
            if (applyCoupon(code)) notify('Cupom aplicado');
            else notify('Cupom inválido', 'error');
          }}
          disabled={code.trim().length === 0}
        >
          Aplicar
        </button>
      </div>
      {couponError && <p className="coupon__error">{couponError}</p>}
    </div>
  );
}
