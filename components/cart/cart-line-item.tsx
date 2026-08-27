"use client";

import Link from "next/link";
import { X } from "lucide-react";
import { ProductImage } from "@/components/products/product-image";
import { QuantityStepper } from "@/components/products/quantity-stepper";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart/cart-context";
import { formatCedis } from "@/lib/format";
import type { CartItem } from "@/lib/types";

export function CartLineItem({ item }: { item: CartItem }) {
  const { setQuantity, removeItem } = useCart();

  return (
    <div className="flex gap-3 border-b py-4 last:border-b-0 sm:gap-4">
      <Link href={`/products/${item.productId}`} className="shrink-0">
        <ProductImage
          src={item.imageUrl}
          alt={item.name}
          className="size-20 rounded-lg sm:size-24"
        />
      </Link>

      {/* min-w-0: without it, a long product name would refuse to shrink
          and push this row (and the page) wider than the viewport. */}
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              href={`/products/${item.productId}`}
              className="line-clamp-2 font-medium hover:underline"
            >
              {item.name}
            </Link>
            <p className="text-sm text-muted-foreground">
              {formatCedis(item.price)} each
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11 shrink-0 text-muted-foreground hover:text-destructive"
            onClick={() => removeItem(item.productId, item.variantId)}
            aria-label={`Remove ${item.name}`}
          >
            <X className="size-4" />
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <QuantityStepper
            value={item.quantity}
            max={item.stock}
            onChange={(quantity) => setQuantity(item.productId, item.variantId, quantity)}
          />
          <span className="font-semibold">
            {formatCedis(item.price * item.quantity)}
          </span>
        </div>
      </div>
    </div>
  );
}
