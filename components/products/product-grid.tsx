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
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
