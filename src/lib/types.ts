export type ImageFit = 'cover' | 'contain';

export interface Category {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
}

export interface Option {
  id: string;
  name: string;
  price: number; // acréscimo em R$; 0 = sem custo
  available: boolean;
}

export interface OptionGroup {
  id: string;
  name: string;
  required: boolean;
  min: number;
  max: number;
  options: Option[];
}

export interface MigrationMetadata {
  importedFromJotaja: boolean;
  originalName: string;
  originalCategory: string;
  originalImageUrl: string | null;
  possibleDuplicate: boolean;
  hasOriginalImage: boolean;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  categoryId: string;
  originalImageUrl: string | null;
  /** Caminho local servido pelo próprio projeto. Nunca aponta para jotaja.com. */
  localImageUrl: string | null;
  imageFit: ImageFit;
  available: boolean;
  featured: boolean;
  sortOrder: number;
  options: OptionGroup[];
  migrationMetadata: MigrationMetadata;
}

export interface Catalog {
  categories: Category[];
  products: Product[];
}

export type PaymentMethodId = 'pix' | 'cash' | 'card_on_delivery' | 'card_online';

export interface PaymentMethod {
  id: PaymentMethodId;
  label: string;
  enabled: boolean;
}

export interface OpeningHours {
  /** 0 = domingo … 6 = sábado */
  weekday: number;
  /** Intervalos "HH:MM-HH:MM"; vazio = fechado nesse dia. */
  ranges: string[];
}

export interface Banner {
  id: string;
  image: string;
  alt: string;
  href?: string;
}

export interface Coupon {
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minSubtotal: number;
  enabled: boolean;
}

export interface StoreSettings {
  name: string;
  tagline: string;
  /** Único lugar onde o caminho da logo é definido. */
  logo: string;
  phone: string;
  whatsapp: string;
  address: string;
  minimumOrder: number;
  deliveryFee: number;
  deliveryTimeMin: number;
  deliveryTimeMax: number;
  pickupEnabled: boolean;
  deliveryEnabled: boolean;
  schedulingEnabled: boolean;
  /** Chave Pix: NUNCA inventada — vem daqui e só daqui. */
  pixKey: string;
  pixKeyOwner: string;
  paymentMethods: PaymentMethod[];
  openingHours: OpeningHours[];
  banners: Banner[];
  coupons: Coupon[];
  timezoneOffsetMinutes: number;
}

export interface CartItemOption {
  groupId: string;
  groupName: string;
  optionId: string;
  optionName: string;
  price: number;
}

export interface CartItem {
  key: string;
  productId: string;
  name: string;
  localImageUrl: string | null;
  imageFit: ImageFit;
  unitPrice: number;
  quantity: number;
  selections: CartItemOption[];
  note: string;
}
