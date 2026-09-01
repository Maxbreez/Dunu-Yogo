import Image from "next/image";
import Link from "next/link";
import { ShieldCheck, Sparkles, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";

const TRUST_POINTS = [
  { icon: Sparkles, label: "Tasty and creamy" },
  { icon: ShieldCheck, label: "Made fresh daily" },
  { icon: Truck, label: "Delivered to your door" },
];

export function Hero() {
  return (
    <section className="relative overflow-hidden border-b bg-background">
      {/* Decorative glows, hidden from screen readers. */}
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 -top-24 size-72 rounded-full bg-primary/20 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 -right-16 size-96 rounded-full bg-brand-navy/15 blur-3xl"
      />

      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-2 lg:gap-16 lg:py-28">
        <div className="flex flex-col items-center gap-6 text-center lg:items-start lg:text-left">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary">
            🍓 Small-batch yogurt, made the honest way
          </span>

          <h1 className="max-w-xl font-display text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
            Fuel your day{" "}
            <span className="text-gradient-brand">the creamy way</span>
          </h1>

          <p className="max-w-md text-lg text-muted-foreground">
            Real fruit, real cultures, no shortcuts. Fresh yogurt made in
            small batches and delivered straight to your door.
          </p>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" className="text-base">
              <Link href="/products">Shop Now</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="text-base">
              <Link href="#why-us">Why Dunu Yogo?</Link>
            </Button>
          </div>

          <dl className="flex flex-wrap justify-center gap-x-6 gap-y-3 pt-2 lg:justify-start">
            {TRUST_POINTS.map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="flex items-center gap-2 text-sm font-medium text-muted-foreground"
              >
                <Icon className="size-4 text-primary" />
                {label}
              </div>
            ))}
          </dl>
        </div>

        <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
          <div className="overflow-hidden rounded-3xl border bg-card shadow-2xl shadow-primary/10">
            <Image
              src="/brand/hero-bottles.jpg"
              alt="Dunu Yogo bottles in strawberry, pistachio, vanilla and chocolate, surrounded by fresh fruit"
              width={1792}
              height={1008}
              className="h-auto w-full object-cover"
              priority
              sizes="(min-width: 1024px) 560px, 100vw"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
