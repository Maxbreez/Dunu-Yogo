import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProductImage } from "@/components/products/product-image";
import { AddToCartButton } from "@/components/products/add-to-cart-button";
import { formatCedis } from "@/lib/format";
import { getDisplayPrice, getFlavorName, hasAvailableVariant } from "@/lib/products-helpers";
import type { Product } from "@/lib/types";

export function ProductCard({ product }: { product: Product }) {
  const hasVariants = Boolean(product.variants && product.variants.length > 0);
  const inStock =
    product.is_available &&
    (hasVariants ? hasAvailableVariant(product) : product.stock > 0);
  const { price, isStartingPrice } = getDisplayPrice(product);

  return (
    <Card className="group flex flex-col overflow-hidden transition-all hover:-translate-y-1 hover:shadow-lg">
      <Link href={`/products/${product.id}`} className="block overflow-hidden">
        <ProductImage
          src={product.image_url}
          alt={product.name}
          className="aspect-square w-full transition-transform duration-300 group-hover:scale-105"
        />
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
        {/* min-w-0 lets the title actually shrink/clamp inside the flex row
            instead of forcing the card wider than a narrow grid column. */}
        <div className="flex min-w-0 flex-wrap items-start gap-x-2 gap-y-1">
          <Link
            href={`/products/${product.id}`}
            className="min-w-0 flex-1 hover:underline"
          >
            <h3 className="line-clamp-2 font-semibold leading-snug">
              {getFlavorName(product.name)}
            </h3>
          </Link>
          <Badge variant={inStock ? "secondary" : "outline"} className="shrink-0">
            {inStock ? "In Stock" : "Out of Stock"}
          </Badge>
        </div>

        {product.description && (
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {product.description}
          </p>
        )}

        {/* Stacked (not side-by-side) so this never gets cramped in a
            2-column mobile grid — a full-width Add to Cart button is also a
            bigger, easier tap target than a small inline one. */}
        <div className="mt-auto flex flex-col gap-2 pt-2">
          <span className="text-lg font-bold text-primary">
            {isStartingPrice && (
              <span className="text-sm font-normal text-muted-foreground">From </span>
            )}
            {formatCedis(price)}
          </span>
          <AddToCartButton product={product} size="sm" className="w-full" />
        </div>
      </div>
    </Card>
  );
}
