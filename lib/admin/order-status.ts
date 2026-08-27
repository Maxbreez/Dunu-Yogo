import type { OrderStatus, PaymentStatus } from "@/lib/types";

// Mirrors the transition rules the trg_handle_order_status_change trigger
// enforces in the DB — this copy is UI-only, just for greying out invalid
// options. If they ever drift apart, the trigger wins.

export const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

export const PAYMENT_STATUSES: PaymentStatus[] = ["pending", "verified", "rejected"];

const FULFILLMENT_SEQUENCE: OrderStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "out_for_delivery",
  "delivered",
];

/** Whether `current` can transition directly to `next` for order_status. */
export function canTransitionOrderStatus(
  current: OrderStatus,
  next: OrderStatus,
): boolean {
  if (current === next) return true;
  if (current === "delivered" || current === "cancelled") return false; // terminal
  if (next === "cancelled") return true; // cancellable from any pre-delivery status
  const currentRank = FULFILLMENT_SEQUENCE.indexOf(current);
  const nextRank = FULFILLMENT_SEQUENCE.indexOf(next);
  return nextRank > currentRank; // forward-only; skipping ahead is fine
}

/** Whether `current` can transition directly to `next` for payment_status. */
export function canTransitionPaymentStatus(
  current: PaymentStatus,
  next: PaymentStatus,
): boolean {
  if (current === next) return true;
  return current === "pending"; // verified/rejected are terminal
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  preparing: "Preparing",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: "Pending",
  verified: "Verified",
  rejected: "Rejected",
};
