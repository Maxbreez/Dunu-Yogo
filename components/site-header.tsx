import Link from "next/link";
import { Milk } from "lucide-react";
import { CartLink } from "@/components/cart/cart-link";

// No sign-in/sign-up here — checkout is guest-only, so customers never need
// an account. Admin login lives at /admin/login and isn't linked from here.
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 font-display text-xl font-semibold tracking-tight"
        >
          <span className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm">
            <Milk className="size-5" />
          </span>
          <span className="text-primary">Dunu</span>
          <span className="text-brand-navy-text">Yogo</span>
        </Link>

        <nav className="order-3 flex w-full basis-full justify-center gap-6 border-t pt-3 text-sm font-medium sm:order-none sm:w-auto sm:basis-auto sm:border-0 sm:pt-0">
          <Link href="/" className="transition-colors hover:text-primary">
            Home
          </Link>
          <Link
            href="/products"
            className="transition-colors hover:text-primary"
          >
            Shop
          </Link>
          <Link
            href="/track"
            className="transition-colors hover:text-primary"
          >
            Track Order
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <CartLink />
        </div>
      </div>
    </header>
  );
}
