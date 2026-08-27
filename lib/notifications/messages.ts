import type { OrderStatus, PaymentStatus } from "@/lib/types";
import { escapeHtml } from "@/lib/notifications/email";

// null = don't email the customer for this value (e.g. the default
// "pending" state, which isn't a change worth a message).
const ORDER_STATUS_MESSAGE: Record<OrderStatus, string | null> = {
  pending: null,
  confirmed: "Your order #{id} has been confirmed and we're getting it ready!",
  preparing: "Your order #{id} is being prepared.",
  out_for_delivery: "Your order #{id} is out for delivery!",
  delivered: "Your order #{id} has been delivered. Enjoy your yogurt!",
  cancelled: "Your order #{id} has been cancelled. Contact us if you have questions.",
};

const PAYMENT_STATUS_MESSAGE: Record<PaymentStatus, string | null> = {
  pending: null,
  verified: "Payment received for order #{id}. Thank you!",
  rejected:
    "We couldn't verify your payment for order #{id}. Please contact us to resolve this.",
};

export type StatusEmailContent = { subject: string; html: string };

/**
 * `value` is whatever the database actually holds right now — typed loosely
 * (string) since the caller only knows it came back from a `text` column,
 * not from a validated enum. Looked up defensively rather than cast, so an
 * unexpected value just means no email instead of a runtime error.
 */
export function buildStatusEmailContent(
  field: "order_status" | "payment_status",
  value: string,
  customerName: string,
  orderId: string,
): StatusEmailContent | null {
  const table = field === "order_status" ? ORDER_STATUS_MESSAGE : PAYMENT_STATUS_MESSAGE;
  const template = (table as Record<string, string | null>)[value];

  if (!template) return null;

  const shortId = orderId.slice(0, 8);
  const message = template.replace("{id}", shortId);

  return {
    subject: `Order #${shortId} update — Dunu Yogo`,
    html: `
      <p>Hi ${escapeHtml(customerName)},</p>
      <p>${message}</p>
      <p>— Dunu Yogo</p>
    `,
  };
}
