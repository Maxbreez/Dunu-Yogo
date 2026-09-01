// createClient() below pulls in next/headers' cookies(), which throws
// outside a server context — that alone keeps this file server-only, no
// need for the "server-only" package on top of it.
import { createClient } from "@/lib/supabase/server";
import type { Product, ProductVariant } from "@/lib/types";

const PRODUCT_COLUMNS =
  "id, name, description, price, image_url, category, stock, is_available, created_at";

// RLS on product_variants applies to this nested select too, same as a
// direct query would — no extra filtering needed here.
const PRODUCT_COLUMNS_WITH_VARIANTS = `${PRODUCT_COLUMNS}, product_variants(id, product_id, size, sweetness, price, stock, is_available, image_url)`;

function toNumber(value: unknown): number {
  return typeof value === "string" ? parseFloat(value) : (value as number);
}

function toVariant(row: Record<string, unknown>): ProductVariant {
  return {
    id: row.id as string,
    product_id: row.product_id as string,
    size: row.size as string,
    sweetness: row.sweetness as ProductVariant["sweetness"],
    price: toNumber(row.price),
    stock: Number(row.stock),
    is_available: Boolean(row.is_available),
    image_url: (row.image_url as string | null) ?? null,
  };
}

// PostgREST sometimes sends `numeric` columns back as strings — normalize
// either way so callers don't have to think about it.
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

/**
 * Most recently added available products, for the homepage's featured
 * section. RLS already restricts anon/authenticated reads to
 * is_available = true; the explicit filter here just documents that intent.
 */
export async function getFeaturedProducts(limit = 4): Promise<Product[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_COLUMNS_WITH_VARIANTS)
    .eq("is_available", true)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Failed to load featured products: ${error.message}`);
  return (data ?? []).map(toProduct);
}

/** All available products, optionally narrowed to one category. */
export async function getAllProducts(category?: string): Promise<Product[]> {
  const supabase = await createClient();
  let query = supabase
    .from("products")
    .select(PRODUCT_COLUMNS_WITH_VARIANTS)
    .eq("is_available", true)
    .order("created_at", { ascending: false });

  if (category) {
    query = query.eq("category", category);
  }

  const { data, error } = await query;
  if (error) throw new Error(`Failed to load products: ${error.message}`);
  return (data ?? []).map(toProduct);
}

/** A single available product by id, or null if it doesn't exist / isn't available. */
export async function getProductById(id: string): Promise<Product | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_COLUMNS_WITH_VARIANTS)
    .eq("id", id)
    .eq("is_available", true)
    .maybeSingle();

  if (error) {
    // 22P02: id wasn't a valid UUID (bad link, typo, stale bookmark) —
    // treat as not-found rather than a real error.
    if (error.code === "22P02") return null;
    throw new Error(`Failed to load product: ${error.message}`);
  }
  return data ? toProduct(data) : null;
}

/** Distinct, non-empty categories among available products, alphabetically. */
export async function getCategories(): Promise<string[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select("category")
    .eq("is_available", true)
    .not("category", "is", null);

  if (error) throw new Error(`Failed to load categories: ${error.message}`);

  const categories = new Set<string>();
  for (const row of data ?? []) {
    const category = (row as { category: string | null }).category;
    if (category && category.trim()) categories.add(category.trim());
  }
  return Array.from(categories).sort((a, b) => a.localeCompare(b));
}

// getDisplayPrice()/hasAvailableVariant() live in lib/products-helpers.ts
// instead — pure functions, no data fetching, so client components can
// import them without pulling in this server-only file.
