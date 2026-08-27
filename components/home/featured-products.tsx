import Link from "next/link";
import { getFeaturedProducts } from "@/lib/supabase/products";
import { ProductGrid } from "@/components/products/product-grid";
import { Button } from "@/components/ui/button";

export async function FeaturedProducts() {
  const products = await getFeaturedProducts(4);

  // Nothing to feature yet — the homepage stays clean rather than showing an
  // empty grid; the listing page still explains this properly.
  if (products.length === 0) return null;

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="mb-8 flex items-end justify-between">
        <div>
          <h2 className="font-display text-3xl font-semibold tracking-tight">
            Featured Yogurt
          </h2>
          <p className="mt-1 text-muted-foreground">Fresh favorites, ready to order.</p>
        </div>
        <Button asChild variant="ghost" className="hidden sm:inline-flex">
          <Link href="/products">View all &rarr;</Link>
        </Button>
      </div>

      <ProductGrid products={products} />

      <div className="mt-8 text-center sm:hidden">
        <Button asChild variant="outline">
          <Link href="/products">View all products</Link>
        </Button>
      </div>
    </section>
  );
}
