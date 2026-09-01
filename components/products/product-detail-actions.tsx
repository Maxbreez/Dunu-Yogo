"use client";

import { useEffect, useMemo, useState } from "react";
import { ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QuantityStepper } from "@/components/products/quantity-stepper";
import { useCart } from "@/lib/cart/cart-context";
import { useToast } from "@/components/toast/toast-provider";
import { formatCedis } from "@/lib/format";
import { sortVariantsBySize } from "@/lib/products-helpers";
import { cn } from "@/lib/utils";
import type { Product, ProductVariant, Sweetness } from "@/lib/types";

const SWEETNESS_LABEL: Record<Sweetness, string> = {
  sweetened: "Sweetened",
  unsweetened: "Unsweetened",
  none: "Standard",
};

function variantName(product: Product, variant: ProductVariant) {
  const sweetnessSuffix =
    variant.sweetness !== "none" ? ` (${SWEETNESS_LABEL[variant.sweetness]})` : "";
  return `${product.name} — ${variant.size}${sweetnessSuffix}`;
}

export function ProductDetailActions({
  product,
  onVariantChange,
}: {
  product: Product;
  /** Fired on mount and whenever the selected size/sweetness changes — lets
   * a parent swap the displayed photo to match (e.g. a 2L jug shot). */
  onVariantChange?: (variant: ProductVariant | null) => void;
}) {
  const { addItem } = useCart();
  const showToast = useToast();
  const [quantity, setQuantity] = useState(1);

  // Smallest size first (300ml, 1L, 2L, ...), not DB insertion order.
  const variants = useMemo(
    () => sortVariantsBySize(product.variants ?? []),
    [product.variants],
  );
  const hasVariants = variants.length > 0;

  // Distinct sweetness options actually offered, in a sensible order.
  const sweetnessOptions = useMemo(() => {
    const offered = new Set(variants.map((v) => v.sweetness));
    return (["sweetened", "unsweetened", "none"] as Sweetness[]).filter((s) =>
      offered.has(s),
    );
  }, [variants]);

  const [selectedSweetness, setSelectedSweetness] = useState<Sweetness | null>(
    sweetnessOptions[0] ?? null,
  );

  const sizesForSweetness = useMemo(
    () =>
      selectedSweetness === null
        ? variants
        : variants.filter((v) => v.sweetness === selectedSweetness),
    [variants, selectedSweetness],
  );

  const [selectedSizeId, setSelectedSizeId] = useState<string | null>(
    sizesForSweetness[0]?.id ?? null,
  );

  const selectedVariant: ProductVariant | undefined =
    sizesForSweetness.find((v) => v.id === selectedSizeId) ?? sizesForSweetness[0];

  useEffect(() => {
    onVariantChange?.(selectedVariant ?? null);
  }, [selectedVariant, onVariantChange]);

  if (hasVariants) {
    if (!selectedVariant) {
      return (
        <Button size="lg" disabled className="w-full sm:w-auto">
          Out of Stock
        </Button>
      );
    }

    const variantInStock = selectedVariant.is_available && selectedVariant.stock > 0;

    return (
      <div className="flex flex-col gap-4">
        {sweetnessOptions.length > 1 && (
          <div>
            <p className="mb-2 text-sm font-medium">Sweetness</p>
            <div className="flex flex-wrap gap-2">
              {sweetnessOptions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setSelectedSweetness(s);
                    // Keep the size that was already picked — only fall
                    // back to the first one if it isn't offered under this
                    // sweetness. Picking a size (below) already leaves
                    // sweetness alone; this makes it work the other way too.
                    const sameSize = variants.find(
                      (v) => v.sweetness === s && v.size === selectedVariant?.size,
                    );
                    setSelectedSizeId(
                      sameSize?.id ?? variants.find((v) => v.sweetness === s)?.id ?? null,
                    );
                    setQuantity(1);
                  }}
                  className={cn(
                    "rounded-full border px-4 py-2.5 text-sm font-medium transition-colors",
                    selectedSweetness === s
                      ? "border-primary bg-primary text-primary-foreground"
                      : "hover:bg-accent",
                  )}
                >
                  {SWEETNESS_LABEL[s]}
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <p className="mb-2 text-sm font-medium">Size</p>
          <div className="flex flex-wrap gap-2">
            {sizesForSweetness.map((v) => {
              const disabled = !v.is_available || v.stock === 0;
              const isSelected = selectedVariant.id === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    setSelectedSizeId(v.id);
                    setQuantity(1);
                  }}
                  className={cn(
                    "flex min-h-11 flex-col items-center justify-center rounded-lg border px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                    isSelected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "hover:bg-accent",
                  )}
                >
                  <span>{v.size}</span>
                  <span
                    className={cn(
                      "text-xs",
                      isSelected ? "text-primary-foreground/80" : "text-muted-foreground",
                    )}
                  >
                    {disabled ? "Out of stock" : formatCedis(v.price)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {variantInStock ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <QuantityStepper
              value={quantity}
              max={selectedVariant.stock}
              onChange={setQuantity}
            />
            <Button
              size="lg"
              className="w-full sm:w-auto"
              onClick={() => {
                addItem(
                  {
                    productId: product.id,
                    variantId: selectedVariant.id,
                    name: variantName(product, selectedVariant),
                    price: selectedVariant.price,
                    imageUrl: product.image_url,
                    stock: selectedVariant.stock,
                  },
                  quantity,
                );
                showToast(
                  `Added ${quantity} × ${product.name} (${selectedVariant.size}) to cart`,
                );
                setQuantity(1);
              }}
            >
              <ShoppingBag />
              Add to Cart — {formatCedis(selectedVariant.price * quantity)}
            </Button>
          </div>
        ) : (
          <Button size="lg" disabled className="w-full sm:w-auto">
            Out of Stock
          </Button>
        )}
      </div>
    );
  }

  // No variants — original single-price behavior.
  const inStock = product.is_available && product.stock > 0;

  if (!inStock) {
    return (
      <Button size="lg" disabled className="w-full sm:w-auto">
        Out of Stock
      </Button>
    );
  }

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <QuantityStepper value={quantity} max={product.stock} onChange={setQuantity} />
      <Button
        size="lg"
        className="w-full sm:w-auto"
        onClick={() => {
          addItem(
            {
              productId: product.id,
              variantId: null,
              name: product.name,
              price: product.price,
              imageUrl: product.image_url,
              stock: product.stock,
            },
            quantity,
          );
          showToast(`Added ${quantity} × ${product.name} to cart`);
          setQuantity(1);
        }}
      >
        <ShoppingBag />
        Add to Cart
      </Button>
    </div>
  );
}
