export interface Category {
  id: string;
  name: string;
}

export interface Product {
  id: string;
  name: string;
  category_id: string;
  image: string | null;
  variants?: ProductVariant[];
}

export interface ProductVariant {
  id: string;
  product_id: string;
  sku: string;
  price: number;
  stock: number;
  size: string | null;
  color: string | null;
}

export interface CartItem {
  id: string; // unique cart item id
  variant_id: string | null;
  product_name: string;
  variant_label: string | null;
  price: number;
  quantity: number;
  is_manual: boolean;
}

export interface Order {
  id: string;
  total: number;
  payment_method: "cash" | "transfer";
  created_at: string;
}

export interface ProductWithCategory extends Product {
  category?: Category;
}

export interface VariantFormData {
  id?: string;
  sku: string;
  price: number;
  stock: number;
  size: string;
  color: string;
  _destroy?: boolean;
}

export interface OrderItem {
  id: string;
  order_id: string;
  variant_id: string | null;
  product_name: string;
  variant_label: string | null;
  price: number;
  quantity: number;
  is_manual: boolean;
}

// ─── Phase 2: Custom Order System ───────────────────────────────────────────

export interface Customer {
  id: string;
  name: string;
  phone: string | null;
  line_contact: string | null;
  created_at: string;
}

export interface Tailor {
  id: string;
  name: string;
  phone: string | null;
  created_at: string;
}

export type GarmentType = "shirt" | "phathung" | "pants";
export type CustomOrderStatus = "pending" | "in_progress" | "ready" | "completed" | "cancelled";
export type PaymentMethod = "cash" | "transfer";
export type PantsSize = "S" | "M" | "L" | "XL";

export interface ShirtMeasurements {
  chest: number | null;
  waist: number | null;
  hips: number | null;
  shirt_length: number | null;
  shoulder: number | null;
  arm_length: number | null;
  arm_circumference: number | null;
  wrist: number | null;
}

export interface PhathungMeasurements {
  waist: number | null;
  hips: number | null;
  length: number | null;
}

export type Measurements = ShirtMeasurements | PhathungMeasurements | Record<string, never>;

export interface CustomOrderItem {
  id: string;
  custom_order_id: string;
  garment_type: GarmentType;
  price: number;
  size: PantsSize | null;
  measurements: Measurements;
  created_at: string;
}

export interface CustomOrder {
  id: string;
  customer_id: string;
  tailor_id: string | null;
  total_price: number;
  deposit: number;
  deposit_method: PaymentMethod;
  balance_payment_method: PaymentMethod | null;
  due_date: string;
  status: CustomOrderStatus;
  is_urgent: boolean;
  notes: string | null;
  created_at: string;
  customer?: Customer;
  tailor?: Tailor;
  items?: CustomOrderItem[];
}

export interface CustomOrderItemFormData {
  id?: string;
  garment_type: GarmentType;
  price: number;
  size: PantsSize | "";
  measurements: Partial<ShirtMeasurements & PhathungMeasurements>;
  _destroy?: boolean;
}

export interface CustomOrderFormData {
  customer_id: string | null;
  customer_name: string;
  customer_phone: string;
  customer_line: string;
  tailor_id: string;
  total_price: number;
  deposit: number;
  deposit_method: PaymentMethod;
  due_date: string;
  is_urgent: boolean;
  notes: string;
  items: CustomOrderItemFormData[];
}
