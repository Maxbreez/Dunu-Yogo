// Pure display helpers for an already-fetched Product — no data fetching.
// Kept out of lib/supabase/products.ts on purpose: that file pulls in the
// server-only Supabase client, so anything exported from it (even a pure
// function) drags client components into that server-only bundle and
// breaks the build.
import type { Product } from "@/lib/types";

/** The price to display on a listing card: the cheapest variant, if any, else the product's own price. */
export function getDisplayPrice(product: Product): {
  price: number;
  isStartingPrice: boolean;
} {
  if (product.variants && product.variants.length > 0) {
    const min = Math.min(...product.variants.map((v) => v.price));
    return { price: min, isStartingPrice: true };
  }
  return { price: product.price, isStartingPrice: false };
}

/** Whether a product has any variant currently in stock and available. */
export function hasAvailableVariant(product: Product): boolean {
  if (!product.variants || product.variants.length === 0) return true; // n/a, falls back to product stock
  return product.variants.some((v) => v.is_available && v.stock > 0);
}
