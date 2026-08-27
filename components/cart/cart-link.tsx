"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart/cart-context";

export function CartLink() {
  const { itemCount } = useCart();
  const description = `View cart, ${itemCount} item${itemCount === 1 ? "" : "s"}`;

  return (
    <Link
      href="/cart"
      aria-label={description}
      title={description}
      className="relative inline-flex size-11 items-center justify-center rounded-md hover:bg-accent hover:text-accent-foreground"
    >
      <ShoppingBag className="size-5" />
      {itemCount > 0 && (
        <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none text-primary-foreground">
          {itemCount > 99 ? "99+" : itemCount}
        </span>
      )}
    </Link>
  );
}
