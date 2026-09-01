import Link from "next/link";
import { Milk, Smartphone, Truck } from "lucide-react";
import { paymentConfig } from "@/lib/config/checkout";

export function SiteFooter() {
  return (
    <footer className="border-t bg-brand-navy text-brand-navy-foreground">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-12 sm:px-6 sm:flex-row sm:justify-between">
        <div className="max-w-sm">
          <Link
            href="/"
            className="flex items-center gap-2 font-display text-lg font-semibold"
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Milk className="size-4" />
            </span>
            Dunu Yogo
          </Link>
          <p className="mt-3 text-sm text-brand-navy-foreground/70">
            Small-batch, real-fruit yogurt made fresh in-house — no
            shortcuts, just good yogurt.
          </p>

          <div className="mt-5 flex flex-col gap-2 text-sm text-brand-navy-foreground/80">
            <div className="flex items-center gap-2">
              <Smartphone className="size-4 text-primary" />
              Pay by {paymentConfig.network}
            </div>
            <div className="flex items-center gap-2">
              <Truck className="size-4 text-primary" />
              Delivery fee paid in cash to your rider
            </div>
          </div>
        </div>

        <div className="flex gap-12 text-sm">
          <div className="flex flex-col gap-2">
            <span className="font-semibold text-brand-navy-foreground">
              Shop
            </span>
            <Link
              href="/"
              className="text-brand-navy-foreground/70 transition-colors hover:text-brand-navy-foreground"
            >
              Home
            </Link>
            <Link
              href="/products"
              className="text-brand-navy-foreground/70 transition-colors hover:text-brand-navy-foreground"
            >
              All products
            </Link>
            <Link
              href="/cart"
              className="text-brand-navy-foreground/70 transition-colors hover:text-brand-navy-foreground"
            >
              Cart
            </Link>
            <Link
              href="/track"
              className="text-brand-navy-foreground/70 transition-colors hover:text-brand-navy-foreground"
            >
              Track Order
            </Link>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-brand-navy-foreground/60 sm:px-6">
        &copy; Dunu Yogo. All rights reserved.
      </div>
    </footer>
  );
}
