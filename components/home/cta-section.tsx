import Link from "next/link";
import { Button } from "@/components/ui/button";

export function CtaSection() {
  return (
    <section className="relative overflow-hidden bg-brand-navy text-brand-navy-foreground">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-primary/25 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 -left-10 size-64 rounded-full bg-white/10 blur-3xl"
      />

      <div className="relative mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-16 text-center sm:px-6">
        <h2 className="font-display text-3xl font-semibold tracking-tight">
          Ready to taste the difference?
        </h2>
        <p className="max-w-md text-brand-navy-foreground/80">
          Browse our full range of yogurt and place your order in minutes.
        </p>
        <Button
          asChild
          size="lg"
          className="mt-2 bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Link href="/products">Shop All Yogurt</Link>
        </Button>
      </div>
    </section>
  );
}
