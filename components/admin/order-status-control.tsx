"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUSES,
  PAYMENT_STATUS_LABELS,
  canTransitionOrderStatus,
  canTransitionPaymentStatus,
} from "@/lib/admin/order-status";
import type { OrderStatus, PaymentStatus } from "@/lib/types";

const selectClass =
  "h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground shadow-sm disabled:cursor-not-allowed disabled:opacity-50";

// Best-effort — the status change is already saved either way, so don't
// let a failed notification email hold up the admin UI.
async function notifyStatusChange(orderId: string, field: "order_status" | "payment_status") {
  try {
    await fetch("/api/notify/order-status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, field }),
    });
  } catch {
    // ignore
  }
}

export function OrderStatusControl({
  orderId,
  currentStatus,
}: {
  orderId: string;
  currentStatus: OrderStatus;
}) {
  const [status, setStatus] = useState(currentStatus);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const isTerminal = status === "delivered" || status === "cancelled";

  const handleChange = async (next: OrderStatus) => {
    if (next === status) return;
    setError(null);
    setSaving(true);

    const supabase = createClient();
    const { error: updateError } = await supabase
      .from("orders")
      .update({ order_status: next })
      .eq("id", orderId);

    setSaving(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }

    setStatus(next);
    await notifyStatusChange(orderId, "order_status");
    router.refresh(); // keeps stock_restored / other displayed fields in sync
  };

  return (
    <div>
      <label className="mb-1 block text-sm font-medium">Order Status</label>
      <select
        className={selectClass}
        value={status}
        disabled={saving || isTerminal}
        onChange={(e) => handleChange(e.target.value as OrderStatus)}
      >
        {ORDER_STATUSES.map((s) => (
          <option key={s} value={s} disabled={!canTransitionOrderStatus(status, s)}>
            {ORDER_STATUS_LABELS[s]}
          </option>
        ))}
      </select>
      {isTerminal && (
        <p className="mt-1 text-xs text-muted-foreground">
          {ORDER_STATUS_LABELS[status]} is final and can&apos;t be changed.
        </p>
      )}
      {error && <p className="mt-1 text-sm text-destructive">{error}</p>}
    </div>
  );
}

export function PaymentStatusControl({
  orderId,
  currentStatus,
}: {
  orderId: string;
  currentStatus: PaymentStatus;
}) {
  const [status, setStatus] = useState(currentStatus);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const isTerminal = status !== "pending";

  const handleChange = async (next: PaymentStatus) => {
    if (next === status) return;
    setError(null);
    setSaving(true);

    const supabase = createClient();
    const { error: updateError } = await supabase
      .from("orders")
      .update({ payment_status: next })
      .eq("id", orderId);

    setSaving(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }

    setStatus(next);
    await notifyStatusChange(orderId, "payment_status");
    router.refresh();
  };

  return (
    <div>
      <label className="mb-1 block text-sm font-medium">Payment Status</label>
      <select
        className={selectClass}
        value={status}
        disabled={saving || isTerminal}
        onChange={(e) => handleChange(e.target.value as PaymentStatus)}
      >
        {PAYMENT_STATUSES.map((s) => (
          <option
            key={s}
            value={s}
            disabled={!canTransitionPaymentStatus(status, s)}
          >
            {PAYMENT_STATUS_LABELS[s]}
          </option>
        ))}
      </select>
      {isTerminal && (
        <p className="mt-1 text-xs text-muted-foreground">
          {PAYMENT_STATUS_LABELS[status]} is final and can&apos;t be changed.
        </p>
      )}
      {error && <p className="mt-1 text-sm text-destructive">{error}</p>}
    </div>
  );
}
