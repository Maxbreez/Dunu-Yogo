// Server-only admin data access. RLS is the real enforcement here
// (products_admin_all, orders_admin_all, etc. all gate on is_admin()) —
// the layout-level check in app/admin/(dashboard)/layout.tsx is just so a
// non-admin never gets this far in the first place.
import { createClient } from "@/lib/supabase/server";
import type { Order, OrderItem, Product, ProductVariant, Sweetness } from "@/lib/types";

const PRODUCT_COLUMNS =
  "id, name, description, price, image_url, category, stock, is_available, created_at";
const PRODUCT_COLUMNS_WITH_VARIANTS = `${PRODUCT_COLUMNS}, product_variants(id, product_id, size, sweetness, price, stock, is_available, image_url)`;

const ORDER_COLUMNS =
  "id, customer_name, customer_phone, delivery_address, total_amount, payment_method, payment_status, receipt_path, order_status, stock_restored, created_at";

function toNumber(value: unknown): number {
  return typeof value === "string" ? parseFloat(value) : (value as number);
}

function toVariant(row: Record<string, unknown>): ProductVariant {
  return {
    id: row.id as string,
    product_id: row.product_id as string,
    size: row.size as string,
    sweetness: row.sweetness as Sweetness,
    price: toNumber(row.price),
    stock: Number(row.stock),
    is_available: Boolean(row.is_available),
    image_url: (row.image_url as string | null) ?? null,
  };
}

function toProduct(row: Record<string, unknown>): Product {
  const variantRows = row.product_variants as Record<string, unknown>[] | undefined;
  return {
    id: row.id as string,
    name: row.name as string,
    description: (row.description as string | null) ?? null,
    price: toNumber(row.price),
    image_url: (row.image_url as string | null) ?? null,
    category: (row.category as string | null) ?? null,
    stock: Number(row.stock),
    is_available: Boolean(row.is_available),
    created_at: row.created_at as string,
    variants: variantRows ? variantRows.map(toVariant) : undefined,
  };
}

function toOrder(row: Record<string, unknown>): Order {
  return {
    id: row.id as string,
    customer_name: row.customer_name as string,
    customer_phone: row.customer_phone as string,
    delivery_address: row.delivery_address as string,
    total_amount: toNumber(row.total_amount),
    payment_method: row.payment_method as string,
    payment_status: row.payment_status as Order["payment_status"],
    receipt_path: row.receipt_path as string,
    order_status: row.order_status as Order["order_status"],
    stock_restored: Boolean(row.stock_restored),
    created_at: row.created_at as string,
  };
}

/** All products, including unavailable ones — admins need to manage everything. */
export async function getAllProductsAdmin(): Promise<Product[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_COLUMNS)
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Failed to load products: ${error.message}`);
  return (data ?? []).map(toProduct);
}

/** A single product with all of its variants (available or not) — for the edit form. */
export async function getProductByIdAdmin(id: string): Promise<Product | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_COLUMNS_WITH_VARIANTS)
    .eq("id", id)
    .maybeSingle();

  if (error) {
    if (error.code === "22P02") return null; // malformed uuid -> not found
    throw new Error(`Failed to load product: ${error.message}`);
  }
  return data ? toProduct(data) : null;
}

/** All orders, most recent first. */
export async function getAllOrdersAdmin(): Promise<Order[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select(ORDER_COLUMNS)
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Failed to load orders: ${error.message}`);
  return (data ?? []).map(toOrder);
}

export async function getOrderByIdAdmin(id: string): Promise<Order | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select(ORDER_COLUMNS)
    .eq("id", id)
    .maybeSingle();

  if (error) {
    if (error.code === "22P02") return null;
    throw new Error(`Failed to load order: ${error.message}`);
  }
  return data ? toOrder(data) : null;
}

const SWEETNESS_LABEL: Record<Sweetness, string> = {
  sweetened: "Sweetened",
  unsweetened: "Unsweetened",
  none: "",
};

export async function getOrderItemsAdmin(orderId: string): Promise<OrderItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("order_items")
    .select(
      "id, product_id, product_variant_id, quantity, unit_price, products(name, image_url), product_variants(size, sweetness)",
    )
    .eq("order_id", orderId);

  if (error) throw new Error(`Failed to load order items: ${error.message}`);

  return (data ?? []).map((row) => {
    // Supabase's generated types would know these are single related rows,
    // not arrays — without codegen it's typed loosely, so narrow by hand.
    const product = row.products as unknown as
      | { name: string; image_url: string | null }
      | null;
    const variant = row.product_variants as unknown as
      | { size: string; sweetness: Sweetness }
      | null;

    return {
      id: row.id as string,
      product_id: row.product_id as string,
      variant_id: (row.product_variant_id as string | null) ?? null,
      variant_label: variant
        ? [variant.size, SWEETNESS_LABEL[variant.sweetness]].filter(Boolean).join(", ")
        : null,
      quantity: Number(row.quantity),
      unit_price: toNumber(row.unit_price),
      product_name: product?.name ?? "(deleted product)",
      product_image_url: product?.image_url ?? null,
    };
  });
}

export type DashboardStats = {
  totalProducts: number;
  availableProducts: number;
  totalOrders: number;
  pendingOrders: number;
};

export async function getDashboardStats(): Promise<DashboardStats> {
  const supabase = await createClient();

  const [totalProducts, availableProducts, totalOrders, pendingOrders] =
    await Promise.all([
      supabase.from("products").select("*", { count: "exact", head: true }),
      supabase
        .from("products")
        .select("*", { count: "exact", head: true })
        .eq("is_available", true),
      supabase.from("orders").select("*", { count: "exact", head: true }),
      supabase
        .from("orders")
        .select("*", { count: "exact", head: true })
        .eq("order_status", "pending"),
    ]);

  return {
    totalProducts: totalProducts.count ?? 0,
    availableProducts: availableProducts.count ?? 0,
    totalOrders: totalOrders.count ?? 0,
    pendingOrders: pendingOrders.count ?? 0,
  };
}

/**
 * A short-lived signed URL for a private receipt file — never a public URL.
 * Only succeeds for an admin session, per the payment_receipts_manage_admin
 * storage policy; returns null if generation fails for any reason (e.g. the
 * payment-receipts bucket/migration hasn't been set up yet).
 */
export async function getReceiptSignedUrl(path: string): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from("payment-receipts")
    .createSignedUrl(path, 300); // 5 minutes

  if (error || !data) return null;
  return data.signedUrl;
}
