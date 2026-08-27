"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart/cart-context";
import { CartLineItem } from "@/components/cart/cart-line-item";
import { Button } from "@/components/ui/button";
import { formatCedis } from "@/lib/format";

export default function CartPage() {
  const { items, subtotal, clear } = useCart();

  if (items.length === 0) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
        <ShoppingBag className="size-10 text-muted-foreground" />
        <h1 className="text-xl font-semibold">Your cart is empty</h1>
        <p className="text-muted-foreground">
          Looks like you haven&apos;t added any yogurt yet.
        </p>
        <Button asChild>
          <Link href="/products">Shop All Yogurt</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-display text-3xl font-semibold tracking-tight">
          Your Cart
        </h1>
        <Button variant="ghost" size="sm" onClick={clear}>
          Clear cart
        </Button>
      </div>

      <div className="rounded-xl border px-4 sm:px-6">
        {items.map((item) => (
          <CartLineItem key={`${item.productId}-${item.variantId ?? "none"}`} item={item} />
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-4 rounded-xl border p-4 sm:p-6">
        <div className="flex items-center justify-between text-lg font-semibold">
          <span>Subtotal</span>
          <span>{formatCedis(subtotal)}</span>
        </div>
        <p className="text-sm text-muted-foreground">
          Payment details are shown at checkout. Delivery is arranged
          separately and paid in cash to the rider.
        </p>
        <Button asChild size="lg">
          <Link href="/checkout">Proceed to Checkout</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/products">Continue Shopping</Link>
        </Button>
      </div>
    </div>
  );
}
