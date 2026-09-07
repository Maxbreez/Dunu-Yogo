import { PackageOpen } from "lucide-react";
import { ProductCard } from "@/components/products/product-card";
import type { Product } from "@/lib/types";

export function ProductGrid({
  products,
  emptyMessage = "No products available right now. Please check back soon!",
}: {
  products: Product[];
  emptyMessage?: string;
}) {
  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed py-16 text-center text-muted-foreground">
        <PackageOpen className="size-8" />
        <p>{emptyMessage}</p>
      </div>
    );
  }

  return (
    // Flex-wrap, not a plain grid — a grid leaves a half-empty last row
    // jammed against the left edge (e.g. one lone flavor left in a
    // category); justify-center here centers it instead. The widths below
    // just reproduce the same 2/3/4-column breakpoints a grid would give.
    <div className="flex flex-wrap justify-center gap-4">
      {products.map((product) => (
        <div
          key={product.id}
          className="w-[calc(50%-0.5rem)] sm:w-[calc(33.333%-0.667rem)] lg:w-[calc(25%-0.75rem)]"
        >
          <ProductCard product={product} />
        </div>
      ))}
    </div>
  );
}
