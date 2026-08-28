import type { CartItem, PaymentMethodId } from './types';
import { formatPrice } from './format';
import { storeSettings } from './catalog';

export type OrderMode = 'delivery' | 'pickup';

export interface CustomerData {
  name: string;
  phone: string;
  zip: string;
  street: string;
  number: string;
  complement: string;
  district: string;
  reference: string;
}

export interface OrderDraft {
  code: string;
  createdAt: string;
  mode: OrderMode;
  items: CartItem[];
  customer: CustomerData;
  payment: PaymentMethodId | null;
  paymentLabel: string;
  changeFor: number | null;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  couponCode: string | null;
}

export type OrderStatus = 'received' | 'preparing' | 'on_the_way' | 'ready_for_pickup' | 'delivered';

export const ORDER_STATUS_FLOW: Record<OrderMode, OrderStatus[]> = {
  delivery: ['received', 'preparing', 'on_the_way', 'delivered'],
  pickup: ['received', 'preparing', 'ready_for_pickup', 'delivered'],
};

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  received: 'Pedido recebido',
  preparing: 'Em preparo',
  on_the_way: 'Saiu para entrega',
  ready_for_pickup: 'Pronto para retirada',
  delivered: 'Concluído',
};

/** Código curto e legível, estável para o cliente citar no WhatsApp. */
export function generateOrderCode(): string {
  return String(Math.floor(Math.random() * 900) + 100);
}

function addressLine(customer: CustomerData): string {
  const parts = [
    [customer.street, customer.number].filter(Boolean).join(', '),
    customer.complement,
    customer.district,
    customer.reference ? `Ref.: ${customer.reference}` : '',
    customer.zip ? `CEP ${customer.zip}` : '',
  ];
  return parts.filter((part) => part && part.trim().length > 0).join(' - ');
}

export function buildWhatsAppMessage(order: OrderDraft): string {
  const lines: string[] = [`*PEDIDO #${order.code}*`, `_${storeSettings.name}_`, ''];

  for (const item of order.items) {
    lines.push(`${item.quantity}x ${item.name} — ${formatPrice(item.unitPrice * item.quantity)}`);
    for (const selection of item.selections) {
      lines.push(`   • ${selection.groupName}: ${selection.optionName}`);
    }
    if (item.note) lines.push(`   • Obs.: ${item.note}`);
  }

  lines.push('', `Subtotal: ${formatPrice(order.subtotal)}`);
  if (order.mode === 'delivery') {
    lines.push(`Taxa de entrega: ${order.deliveryFee > 0 ? formatPrice(order.deliveryFee) : 'Grátis'}`);
  }
  if (order.discount > 0) {
    lines.push(`Desconto${order.couponCode ? ` (${order.couponCode})` : ''}: -${formatPrice(order.discount)}`);
  }
  lines.push(`*Total: ${formatPrice(order.total)}*`, '');

  lines.push(`Cliente: ${order.customer.name}`);
  lines.push(`WhatsApp: ${order.customer.phone}`);
  lines.push(order.mode === 'delivery' ? `Endereço: ${addressLine(order.customer)}` : 'Retirada no balcão');
  lines.push(`Pagamento: ${order.paymentLabel}`);
  if (order.changeFor !== null) lines.push(`Troco para: ${formatPrice(order.changeFor)}`);

  return lines.join('\n');
}

export function whatsappUrl(order: OrderDraft): string | null {
  const number = storeSettings.whatsapp.replace(/\D/g, '');
  if (number.length === 0) return null;
  return `https://wa.me/${number}?text=${encodeURIComponent(buildWhatsAppMessage(order))}`;
}
