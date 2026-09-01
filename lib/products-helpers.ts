// Pure display helpers for an already-fetched Product — no data fetching.
// Kept out of lib/supabase/products.ts on purpose: that file pulls in the
// server-only Supabase client, so anything exported from it (even a pure
// function) drags client components into that server-only bundle and
// breaks the build.
import type { Product, ProductVariant } from "@/lib/types";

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

/** Parses a size like "300ml" or "2L" into milliliters, so sizes can be
 * sorted by actual volume instead of insertion order. Returns null for
 * anything that doesn't look like a volume (e.g. "Small") — those are left
 * where they were rather than guessed at. */
function parseSizeMl(size: string): number | null {
  const match = size.trim().match(/^([\d.]+)\s*(ml|l)$/i);
  if (!match) return null;
  const value = parseFloat(match[1]);
  if (Number.isNaN(value)) return null;
  return match[2].toLowerCase() === "l" ? value * 1000 : value;
}

/** Smallest size first — e.g. 300ml, 1L, 2L — for the size picker on the
 * product page. Variants whose size doesn't parse as a volume keep their
 * relative order instead of being moved. */
export function sortVariantsBySize(variants: ProductVariant[]): ProductVariant[] {
  return [...variants].sort((a, b) => {
    const aMl = parseSizeMl(a.size);
    const bMl = parseSizeMl(b.size);
    if (aMl === null || bMl === null) return 0;
    return aMl - bMl;
  });
}

const BRAND_PREFIX = "Dunu Yogo ";

/** Product name with the "Dunu Yogo " brand prefix stripped, for tighter
 * mobile listings — e.g. "Dunu Yogo Chocolate" -> "Chocolate". Falls back
 * to the full name for anything that doesn't start with it. */
export function getFlavorName(name: string): string {
  return name.startsWith(BRAND_PREFIX) ? name.slice(BRAND_PREFIX.length) : name;
}
