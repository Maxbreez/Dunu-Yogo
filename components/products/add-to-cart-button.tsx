"use client";

import Link from "next/link";
import { ShoppingBag, SlidersHorizontal } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { useCart } from "@/lib/cart/cart-context";
import { useToast } from "@/components/toast/toast-provider";
import { hasAvailableVariant } from "@/lib/products-helpers";
import type { Product } from "@/lib/types";

export function AddToCartButton({
  product,
  quantity = 1,
  size = "default",
  className,
}: {
  product: Product;
  quantity?: number;
  size?: ButtonProps["size"];
  className?: string;
}) {
  const { addItem } = useCart();
  const showToast = useToast();

  // A product with size/sweetness options can't be added directly from a
  // listing card — the customer needs to pick one first, on the product page.
  if (product.variants && product.variants.length > 0) {
    const inStock = product.is_available && hasAvailableVariant(product);
    return (
      <Button type="button" size={size} className={className} disabled={!inStock} asChild={inStock}>
        {inStock ? (
          <Link href={`/products/${product.id}`}>
            <SlidersHorizontal />
            Choose Options
          </Link>
        ) : (
          <>Out of Stock</>
        )}
      </Button>
    );
  }

  const inStock = product.is_available && product.stock > 0;

  return (
    <Button
      type="button"
      size={size}
      className={className}
      disabled={!inStock}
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
        showToast(`Added ${product.name} to cart`);
      }}
    >
      <ShoppingBag />
      {inStock ? "Add to Cart" : "Out of Stock"}
    </Button>
  );
}
