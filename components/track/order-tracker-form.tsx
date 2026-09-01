"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, CheckCircle2, Circle, Loader2, PackageX } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { formatCedis } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { OrderStatus, PaymentStatus } from "@/lib/types";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const STAGES = [
  "Order Received",
  "Payment Verified",
  "Processing",
  "Out for Delivery",
  "Delivered",
] as const;

/**
 * order_status and payment_status are two separate tracks in the DB (see
 * the migrations) — this collapses them into the single 5-step progression
 * customers actually want to see. 'confirmed' and 'preparing' both read as
 * "Processing" here; there's no meaningful difference from the outside.
 */
function currentStageIndex(orderStatus: OrderStatus, paymentStatus: PaymentStatus): number {
  if (orderStatus === "delivered") return 4;
  if (orderStatus === "out_for_delivery") return 3;
  if (orderStatus === "confirmed" || orderStatus === "preparing") return 2;
  if (paymentStatus === "verified") return 1;
  return 0;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

type TrackedOrder = {
  order_status: OrderStatus;
  payment_status: PaymentStatus;
  total_amount: number;
  created_at: string;
};

export function OrderTrackerForm() {
  const searchParams = useSearchParams();
  const orderParam = searchParams.get("order");
  const [orderId, setOrderId] = useState(orderParam ?? "");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackedOrder | null>(null);

  // The useState above only catches ?order= on first load — this re-syncs
  // it if you land back here with a different order number without a full
  // page reload.
  useEffect(() => {
    if (orderParam) setOrderId(orderParam);
  }, [orderParam]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setResult(null);

    const trimmedId = orderId.trim();
    const trimmedPhone = phone.trim();

    if (!UUID_PATTERN.test(trimmedId)) {
      setError(
        "Enter your full order number exactly as shown on your confirmation page.",
      );
      return;
    }
    if (!trimmedPhone) {
      setError("Enter the phone number you used at checkout.");
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { data, error: rpcError } = await supabase.rpc("track_order", {
      p_order_id: trimmedId,
      p_customer_phone: trimmedPhone,
    });
    setLoading(false);

    if (rpcError || !data || data.length === 0) {
      setError(
        "We couldn't find an order matching that order number and phone number. Please double-check both and try again.",
      );
      return;
    }

    setResult(data[0] as TrackedOrder);
  };

  return (
    <div className="flex flex-col gap-6">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-4 rounded-xl border bg-card p-4 sm:p-6"
      >
        <div className="grid gap-2">
          <Label htmlFor="orderId">Order Number</Label>
          <Input
            id="orderId"
            placeholder="e.g. 8557388e-5eec-4aac-a4ee-7454f600e168"
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            className="font-mono text-sm"
          />
          <p className="text-xs text-muted-foreground">
            Found on your order confirmation page.
          </p>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="phone">Phone Number</Label>
          <Input
            id="phone"
            type="tel"
            inputMode="tel"
            placeholder="024 123 4567"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            The one you gave us at checkout.
          </p>
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <Button type="submit" size="lg" disabled={loading}>
          {loading && <Loader2 className="animate-spin" />}
          {loading ? "Checking…" : "Track Order"}
        </Button>
      </form>

      {result && <OrderStatusResult order={result} />}
    </div>
  );
}

function OrderStatusResult({ order }: { order: TrackedOrder }) {
  if (order.order_status === "cancelled") {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <PackageX className="size-6" />
          </span>
          <p className="font-semibold">This order was cancelled</p>
          <p className="text-sm text-muted-foreground">
            Contact us if you have questions about this order.
          </p>
        </CardContent>
      </Card>
    );
  }

  const stageIndex = currentStageIndex(order.order_status, order.payment_status);

  return (
    <Card>
      <CardContent className="flex flex-col gap-6 p-6">
        <div className="flex items-center justify-between border-b pb-4 text-sm">
          <div>
            <p className="text-muted-foreground">Placed</p>
            <p className="font-medium">{formatDate(order.created_at)}</p>
          </div>
          <div className="text-right">
            <p className="text-muted-foreground">Total</p>
            <p className="font-semibold text-primary">
              {formatCedis(order.total_amount)}
            </p>
          </div>
        </div>

        {order.payment_status === "rejected" && (
          <div className="flex items-start gap-2 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            We couldn&apos;t verify your payment for this order. Please
            contact us to resolve this.
          </div>
        )}

        <ol className="flex flex-col gap-4">
          {STAGES.map((label, index) => {
            const done = index <= stageIndex;
            return (
              <li key={label} className="flex items-center gap-3">
                {done ? (
                  <CheckCircle2 className="size-5 shrink-0 text-primary" />
                ) : (
                  <Circle className="size-5 shrink-0 text-muted-foreground/40" />
                )}
                <span
                  className={cn(
                    "text-sm font-medium",
                    done ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {label}
                </span>
              </li>
            );
          })}
        </ol>
      </CardContent>
    </Card>
  );
}
