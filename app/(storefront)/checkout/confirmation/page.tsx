import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { OrderNumberCard } from "@/components/checkout/order-number-card";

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
      <p className="font-medium text-primary">Your order was placed successfully.</p>
      <p className="text-muted-foreground">
        Your order has been received and is being processed.
      </p>

      <OrderNumberCard orderId={order} totalAmount={totalAmount} />

      <p className="text-sm text-muted-foreground">
        Please keep your payment receipt for reference.
      </p>

      <p className="text-sm text-muted-foreground">
        Delivery is arranged separately — pay the delivery rider directly in
        cash when your order arrives.
      </p>

      <div className="flex w-full flex-col gap-3 pt-2 sm:flex-row sm:justify-center">
        <Button asChild size="lg" variant="outline">
          <Link href={`/track?order=${encodeURIComponent(order)}`}>
            <Search />
            Track Your Order
          </Link>
        </Button>
        <Button asChild size="lg">
          <Link href="/products">Continue Shopping</Link>
        </Button>
      </div>
    </div>
  );
}
