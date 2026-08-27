import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCedis } from "@/lib/format";

export default async function CheckoutConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; total?: string; name?: string }>;
}) {
  const { order, total, name } = await searchParams;

  // No order id means this wasn't reached via a real checkout — send them
  // somewhere useful instead of showing a confirmation for nothing.
  if (!order) {
    redirect("/products");
  }

  const totalAmount = total ? Number(total) : null;

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 px-4 py-16 text-center sm:py-24">
      <span className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
        <CheckCircle2 className="size-8" />
      </span>
      <h1 className="font-display text-2xl font-semibold tracking-tight">
        {name ? `Thank you, ${name}!` : "Thank you for your order!"}
      </h1>
      <p className="text-muted-foreground">
        Your order has been received and is now pending payment
        verification. We&apos;ll confirm it as soon as we&apos;ve checked
        your Mobile Money payment.
      </p>

      <div className="w-full rounded-xl border bg-muted/30 p-6">
        <p className="text-sm text-muted-foreground">Order number</p>
        <p className="break-all font-mono text-lg font-semibold">{order}</p>
        {totalAmount !== null && !Number.isNaN(totalAmount) && (
          <>
            <p className="mt-4 text-sm text-muted-foreground">Amount paid</p>
            <p className="text-lg font-semibold">{formatCedis(totalAmount)}</p>
          </>
        )}
      </div>

      <p className="text-sm text-muted-foreground">
        Delivery is arranged separately — pay the delivery rider directly in
        cash when your order arrives.
      </p>

      <p className="text-sm text-muted-foreground">
        Please save this page or take a screenshot of your order number —
        there isn&apos;t an order lookup for customers yet.
      </p>

      <Button asChild size="lg">
        <Link href="/products">Continue Shopping</Link>
      </Button>
    </div>
  );
}
