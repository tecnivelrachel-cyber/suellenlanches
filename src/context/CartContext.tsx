'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { CartItem, CartItemOption, Coupon, Product } from '@/lib/types';
import { storeSettings } from '@/lib/catalog';

const STORAGE_KEY = 'suellen.cart.v1';

interface CartContextValue {
  items: CartItem[];
  count: number;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  coupon: Coupon | null;
  couponError: string | null;
  mode: 'delivery' | 'pickup';
  setMode: (mode: 'delivery' | 'pickup') => void;
  addItem: (product: Product, selections: CartItemOption[], quantity: number, note: string) => void;
  setQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clear: () => void;
  applyCoupon: (code: string) => boolean;
  removeCoupon: () => void;
  meetsMinimum: boolean;
}

const CartContext = createContext<CartContextValue | null>(null);

function itemKey(productId: string, selections: CartItemOption[], note: string): string {
  const signature = selections.map((s) => s.optionId).sort().join('|');
  return `${productId}::${signature}::${note.trim().toLowerCase()}`;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [mode, setMode] = useState<'delivery' | 'pickup'>(
    storeSettings.deliveryEnabled ? 'delivery' : 'pickup',
  );

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw) as CartItem[]);
    } catch {
      // Carrinho é conveniência local; falha de storage não pode quebrar a página.
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* ignorado de propósito */
    }
  }, [items]);

  const addItem = useCallback(
    (product: Product, selections: CartItemOption[], quantity: number, note: string) => {
      const unitPrice = product.price + selections.reduce((sum, option) => sum + option.price, 0);
      const key = itemKey(product.id, selections, note);
      setItems((current) => {
        const existing = current.find((item) => item.key === key);
        if (existing) {
          return current.map((item) =>
            item.key === key ? { ...item, quantity: item.quantity + quantity } : item,
          );
        }
        return [
          ...current,
          {
            key,
            productId: product.id,
            name: product.name,
            localImageUrl: product.localImageUrl,
            imageFit: product.imageFit,
            unitPrice,
            quantity,
            selections,
            note: note.trim(),
          },
        ];
      });
    },
    [],
  );

  const setQuantity = useCallback((key: string, quantity: number) => {
    setItems((current) =>
      quantity <= 0
        ? current.filter((item) => item.key !== key)
        : current.map((item) => (item.key === key ? { ...item, quantity } : item)),
    );
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((current) => current.filter((item) => item.key !== key));
  }, []);

  const clear = useCallback(() => {
    setItems([]);
    setCoupon(null);
    setCouponError(null);
  }, []);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [items],
  );

  const discount = useMemo(() => {
    if (!coupon) return 0;
    if (subtotal < coupon.minSubtotal) return 0;
    const raw = coupon.type === 'percent' ? (subtotal * coupon.value) / 100 : coupon.value;
    return Math.min(Math.round(raw * 100) / 100, subtotal);
  }, [coupon, subtotal]);

  const deliveryFee = mode === 'delivery' ? storeSettings.deliveryFee : 0;

  const applyCoupon = useCallback(
    (code: string) => {
      const found = storeSettings.coupons.find(
        (candidate) => candidate.enabled && candidate.code.toLowerCase() === code.trim().toLowerCase(),
      );
      if (!found) {
        setCoupon(null);
        setCouponError('Cupom inválido');
        return false;
      }
      setCoupon(found);
      setCouponError(null);
      return true;
    },
    [],
  );

  const removeCoupon = useCallback(() => {
    setCoupon(null);
    setCouponError(null);
  }, []);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count: items.reduce((sum, item) => sum + item.quantity, 0),
      subtotal,
      discount,
      deliveryFee,
      total: Math.max(subtotal - discount + deliveryFee, 0),
      coupon,
      couponError,
      mode,
      setMode,
      addItem,
      setQuantity,
      removeItem,
      clear,
      applyCoupon,
      removeCoupon,
      meetsMinimum: subtotal >= storeSettings.minimumOrder,
    }),
    [items, subtotal, discount, deliveryFee, coupon, couponError, mode, addItem, setQuantity, removeItem, clear, applyCoupon, removeCoupon],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart precisa estar dentro de CartProvider');
  return context;
}
