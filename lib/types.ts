// Mirrors the `products` table — hand-written since we're not generating
// types from the DB, so keep this in sync if the schema changes.
export type Product = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  category: string | null;
  stock: number;
  is_available: boolean;
  created_at: string;
  /** Present (possibly empty) when fetched with variants; undefined otherwise. */
  variants?: ProductVariant[];
};

export type Sweetness = "sweetened" | "unsweetened" | "none";

// Mirrors `product_variants`. A product with variants gets ordered through
// one of these, not through its own price/stock.
export type ProductVariant = {
  id: string;
  product_id: string;
  size: string;
  sweetness: Sweetness;
  price: number;
  stock: number;
  is_available: boolean;
  /** Size-specific photo, if set — falls back to the parent product's
   * image_url on the storefront when null. */
  image_url: string | null;
};

export type CartItem = {
  productId: string;
  /** Null when the product was added directly, with no variant selected. */
  variantId: string | null;
  name: string;
  price: number;
  imageUrl: string | null;
  quantity: number;
  /** Stock at the time this item was added/updated — used to clamp quantity. */
  stock: number;
};

export type PaymentStatus = "pending" | "verified" | "rejected";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

// Mirrors the `orders` table. Admin-only — RLS blocks customers from
// reading this at all.
export type Order = {
  id: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  total_amount: number;
  payment_method: string;
  payment_status: PaymentStatus;
  receipt_path: string;
  order_status: OrderStatus;
  stock_restored: boolean;
  created_at: string;
};

// order_items plus the product name/image joined in for display — the table
// itself only stores product_id, quantity and unit_price.
export type OrderItem = {
  id: string;
  product_id: string;
  variant_id: string | null;
  variant_label: string | null;
  quantity: number;
  unit_price: number;
  product_name: string;
  product_image_url: string | null;
};
