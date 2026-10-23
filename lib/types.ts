import type { Timestamp } from "firebase/firestore";

export interface ProductVariant {
  size: "XS" | "S" | "M" | "L" | "XL" | "XXL" | "XXXL" | "34" | "36" | "38" | "40" | "42" | "44" | "46" | "48" | "50" | "52" | "54";
  color: string;
  colorHex: string;
  quantity: number;
  price: number;
  salePrice?: number;
}

export interface CategoryItem {
  id: string;
  label: string;
}

export interface Product {
  id: string;
  name: { en: string; he: string };
  description: { en: string; he: string };
  category: string;
  sizeType?: "letters" | "numbers";
  images: string[];
  variants: ProductVariant[];
  isBestSeller: boolean;
  isSpecialOffer: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface OrderItem {
  productId: string;
  nameEn: string;
  nameHe: string;
  size: string;
  color: string;
  colorHex: string;
  qty: number;
  unitPrice: number;
  subtotal: number;
}

export interface Order {
  id: string;
  customer: {
    name: string;
    phone: string;
    address: string;
    notes: string;
  };
  items: OrderItem[];
  shippingRegion: "north" | "center" | "south" | "jish_golan";
  shippingCost: number;
  subtotal: number;
  total: number;
  status: "pending" | "confirmed" | "shipped" | "delivered" | "failed" | "cancelled";
  locale: "en" | "he";
  createdAt?: Timestamp;
}

export interface ShippingConfig {
  north: number;
  center: number;
  south: number;
  freeShippingThreshold: number;
}

export type ProductCategory = Product["category"];
export type ProductSize = ProductVariant["size"];
export type OrderStatus = Order["status"];
export type ShippingRegion = Order["shippingRegion"];

export const LETTER_SIZES: ProductSize[] = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"];
export const NUMBER_SIZES: ProductSize[] = ["34", "36", "38", "40", "42", "44", "46", "48", "50", "52", "54"];
export const SIZES: ProductSize[] = [...LETTER_SIZES, ...NUMBER_SIZES];
export const CATEGORIES: ProductCategory[] = ["dresses", "tops", "pants", "suits"];

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  { id: "dresses", label: "שמלות" },
  { id: "tops",    label: "חולצות" },
  { id: "pants",   label: "מכנסיים" },
  { id: "suits",   label: "חליפות" },
];
