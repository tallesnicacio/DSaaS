export interface User {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'USER' | 'SUPPLIER' | 'STORE';
  active: boolean;
  supplierId?: string;
  createdAt: string;
}

export interface Supplier {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  whatsapp?: string;
  address?: string;
  notes?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  name: string;
  description?: string;
  sku: string;
  price: number;
  cost?: number;
  stock: number;
  imageUrl?: string;
  active: boolean;
  supplierId: string;
  hasVariations: boolean;
  supplier?: {
    id: string;
    name: string;
  };
  variations?: ProductVariation[];
  createdAt: string;
  updatedAt: string;
}

export interface ProductVariation {
  id: string;
  productId: string;
  color?: string;
  size?: string;
  sku: string;
  stock: number;
  imageUrl?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export type OrderStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'SENT'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'CANCELED';

export interface OrderItem {
  id: string;
  productId: string;
  product: Product;
  quantity: number;
  unitPrice: number;
  variationId?: string;
  variation?: ProductVariation;
  color?: string;
  size?: string;
  name?: string;
  sku?: string;
  colorOrPrint?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  userId?: string;
  supplierId?: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  deliveryType?: 'DELIVERY' | 'PICKUP';
  shippingStreet?: string;
  shippingCity?: string;
  shippingState?: string;
  shippingZip?: string;
  shippingCountry?: string;
  subtotal: number;
  shipping: number;
  total: number;
  notes?: string;
  trackingCode?: string;
  notificationSent?: boolean;
  notifiedAt?: string;
  items: OrderItem[];
  supplier?: {
    id: string;
    name: string;
    email?: string;
    whatsapp?: string;
  };
  user?: {
    id: string;
    name: string;
    email: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  name: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}
