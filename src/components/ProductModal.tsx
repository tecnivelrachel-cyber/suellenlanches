'use client';

import { useEffect, useMemo, useState } from 'react';
import type { CartItemOption, Product } from '@/lib/types';
import { formatPrice } from '@/lib/format';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import ProductImage from './ProductImage';
import OptionGroup from './OptionGroup';
import QuantitySelector from './QuantitySelector';

interface Props {
  product: Product | null;
  onClose: () => void;
  storeOpen: boolean;
}

export default function ProductModal({ product, onClose, storeOpen }: Props) {
  const { addItem } = useCart();
  const { notify } = useToast();
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');

  useEffect(() => {
    setSelected({});
    setQuantity(1);
    setNote('');
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [product, onClose]);

  const toggle = (groupId: string, optionId: string) => {
    const group = product?.options.find((candidate) => candidate.id === groupId);
    if (!group) return;
    setSelected((current) => {
      const currentIds = current[groupId] ?? [];
      if (group.max === 1) {
        return { ...current, [groupId]: currentIds.includes(optionId) ? [] : [optionId] };
      }
      if (currentIds.includes(optionId)) {
        return { ...current, [groupId]: currentIds.filter((id) => id !== optionId) };
      }
      if (currentIds.length >= group.max) return current;
      return { ...current, [groupId]: [...currentIds, optionId] };
    });
  };

  const selections = useMemo<CartItemOption[]>(() => {
    if (!product) return [];
    return product.options.flatMap((group) =>
      (selected[group.id] ?? []).flatMap((optionId) => {
        const option = group.options.find((candidate) => candidate.id === optionId);
        return option
          ? [{ groupId: group.id, groupName: group.name, optionId: option.id, optionName: option.name, price: option.price }]
          : [];
      }),
    );
  }, [product, selected]);

  const missingGroup = product?.options.find(
    (group) => group.required && (selected[group.id]?.length ?? 0) < Math.max(group.min, 1),
  );

  if (!product) return null;

  const unitPrice = product.price + selections.reduce((sum, option) => sum + option.price, 0);

  const submit = () => {
    if (missingGroup) {
      notify(`Escolha: ${missingGroup.name}`, 'error');
      return;
    }
    addItem(product, selections, quantity, note);
    notify('Adicionado à sacola');
    onClose();
  };

  return (
    <div className="sheet-backdrop" onClick={onClose} role="presentation">
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={product.name}
        onClick={(event) => event.stopPropagation()}
      >
        <button type="button" className="sheet__close tap" onClick={onClose} aria-label="Fechar">×</button>
        <div className="sheet__scroll">
          <div className="sheet__hero">
            <ProductImage
              src={product.localImageUrl}
              alt={product.name}
              fit={product.imageFit}
              sizes="(max-width: 768px) 100vw, 560px"
              priority
            />
          </div>
          <div className="sheet__content">
            <h2 className="sheet__title">{product.name}</h2>
            {product.description && <p className="sheet__desc">{product.description}</p>}
            <p className="sheet__price">{formatPrice(product.price)}</p>

            {product.options.map((group) => (
              <OptionGroup
                key={group.id}
                group={group}
                selected={selected[group.id] ?? []}
                onToggle={toggle}
              />
            ))}

            <label className="field">
              <span className="field__label">Alguma observação?</span>
              <textarea
                className="field__input"
                rows={2}
                maxLength={200}
                placeholder="Ex.: sem cebola, ponto da carne..."
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
            </label>
          </div>
        </div>
        <div className="sheet__footer">
          <QuantitySelector value={quantity} onChange={setQuantity} label={product.name} />
          <button type="button" className="btn btn--primary btn--grow" onClick={submit} disabled={!storeOpen}>
            {storeOpen ? (
              <>Adicionar <span aria-hidden="true">•</span> {formatPrice(unitPrice * quantity)}</>
            ) : (
              'Loja fechada'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
