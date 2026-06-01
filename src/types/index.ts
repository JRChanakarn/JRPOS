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
