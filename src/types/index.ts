export type FlavorOption = "Bojot" | "Balado" | "BBQ" | "Jagung Bakar";

export type SpicyLevel = 1 | 2 | 3 | 4 | 5;

export type DaunJerukOption = "Pakai Daun Jeruk" | "Tanpa Daun Jeruk";

export type PaymentStatus = "UNPAID" | "PAID";

export type OrderStatus = "PENDING" | "CONFIRMED" | "SELESAI" | "DIBATALKAN";

export interface Product {
  id: string;
  name: string;
  price: number;
  description: string;
  image_url: string;
  is_available: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface OrderItem {
  product_id: string;
  product_name: string;
  base_price: number;
  spicy_surcharge: number;
  unit_price: number;
  qty: number;
  /**
   * String rasa gabungan (misal: "Bojot" atau "Bojot + Balado").
   * Tetap dipertahankan agar 100% kompatibel dengan data pesanan lama di Supabase.
   */
  flavor: string;
  /**
   * Daftar rasa terpilih untuk fitur multi-select / mix rasa.
   * Opsional agar data pesanan lama (yang hanya punya `flavor` string) tidak error.
   */
  flavors?: FlavorOption[];
  spicy_level: SpicyLevel;
  daun_jeruk: DaunJerukOption;
  subtotal: number;
  image_url?: string;
}

export interface CartItem extends OrderItem {
  cart_id: string;
}

export interface Order {
  id: string;
  order_code: string;
  customer_name: string;
  customer_wa: string;
  pickup_day: string;
  notes: string;
  items: OrderItem[];
  total_price: number;
  payment_method: string;
  status_bayar: PaymentStatus;
  status_pesanan: OrderStatus;
  expired_at: string;
  created_at: string;
  updated_at?: string;
}
