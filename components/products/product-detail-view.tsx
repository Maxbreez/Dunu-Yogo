"use client";

import { useCallback, useState } from "react";
import { ProductImage } from "@/components/products/product-image";
import { ProductDetailActions } from "@/components/products/product-detail-actions";
import { Badge } from "@/components/ui/badge";
import { formatCedis } from "@/lib/format";
import type { Product, ProductVariant } from "@/lib/types";

// Greek Yogurt sizes don't have their own photos, so there's nothing to
// swap — disabling this outright (not just relying on the image happening
// to match) keeps it off even if a variant image gets set by accident.
const NO_VARIANT_IMAGES_CATEGORY = "Greek Yogurt";

/**
 * Image and variant picker need to share state (picking a size can swap the
 * photo), so both live in one client component instead of being split
 * across the server-rendered page the way the rest of the detail layout is.
 */
export function ProductDetailView({
  product,
  inStock,
  price,
  isStartingPrice,
}: {
  product: Product;
  inStock: boolean;
  price: number;
  isStartingPrice: boolean;
}) {
  const [imageUrl, setImageUrl] = useState(product.image_url);
  const supportsVariantImages = product.category !== NO_VARIANT_IMAGES_CATEGORY;

  const handleVariantChange = useCallback(
    (variant: ProductVariant | null) => {
      if (!supportsVariantImages) return;
      setImageUrl(variant?.image_url ?? product.image_url);
    },
    [product.image_url, supportsVariantImages],
  );

  return (
    <div className="grid gap-8 sm:grid-cols-2">
      <ProductImage
        src={imageUrl}
        alt={product.name}
        className="aspect-square w-full rounded-xl"
      />

      <div className="flex flex-col gap-4">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            {product.category && (
              <Badge variant="outline">{product.category}</Badge>
            )}
            <Badge variant={inStock ? "secondary" : "outline"}>
              {inStock ? "In Stock" : "Out of Stock"}
            </Badge>
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">
            {product.name}
          </h1>
        </div>

        <p className="text-2xl font-bold text-primary">
          {isStartingPrice && (
            <span className="text-base font-normal text-muted-foreground">
              From{" "}
            </span>
          )}
          {formatCedis(price)}
        </p>

        {product.description && (
          <p className="text-muted-foreground">{product.description}</p>
        )}

        <ProductDetailActions product={product} onVariantChange={handleVariantChange} />
      </div>
    </div>
  );
}
