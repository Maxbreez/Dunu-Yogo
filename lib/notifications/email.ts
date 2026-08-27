// SERVER-ONLY. Talks to Resend's REST API directly instead of pulling in
// their SDK — see https://resend.com/docs/api-reference/emails/send-email.
import { formatCedis } from "@/lib/format";

/**
 * Names, addresses and phone numbers below all come from what a customer
 * typed at checkout — none of it is safe to drop into HTML as-is. Run
 * every user-supplied string through this before it goes in an email body.
 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

type OrderItemSummary = { name: string; quantity: number; unitPrice: number };

export type NewOrderEmailInput = {
  orderId: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  totalAmount: number;
  items: OrderItemSummary[];
  adminOrderUrl: string;
};

/** Shared send path for every email this app sends. Logs and returns
 * instead of throwing so a Resend outage never breaks checkout. */
export async function sendEmail(to: string, subject: string, html: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("Skipping email: RESEND_API_KEY is not set.");
    return;
  }

  const from = process.env.RESEND_FROM_EMAIL || "Dunu Yogo <onboarding@resend.dev>";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [to], subject, html }),
    });

    if (!res.ok) {
      console.error("Resend API error:", await res.text());
    }
  } catch (error) {
    console.error("Failed to send email:", error);
  }
}

export async function sendAdminOrderEmail(input: NewOrderEmailInput): Promise<void> {
  const to = process.env.ADMIN_NOTIFICATION_EMAIL;
  if (!to) {
    console.error("Skipping new-order email: ADMIN_NOTIFICATION_EMAIL is not set.");
    return;
  }

  const shortId = input.orderId.slice(0, 8);

  const itemsHtml = input.items
    .map(
      (item) =>
        `<tr><td style="padding:4px 8px">${item.quantity} × ${escapeHtml(item.name)}</td><td style="padding:4px 8px;text-align:right">${formatCedis(item.unitPrice * item.quantity)}</td></tr>`,
    )
    .join("");

  const html = `
    <h2>New order #${shortId}</h2>
    <p><strong>${escapeHtml(input.customerName)}</strong> — ${escapeHtml(input.customerPhone)}</p>
    <p>${escapeHtml(input.deliveryAddress)}</p>
    <table style="border-collapse:collapse;width:100%;max-width:400px">${itemsHtml}</table>
    <p style="margin-top:12px"><strong>Total: ${formatCedis(input.totalAmount)}</strong></p>
    <p>Payment is awaiting manual Mobile Money verification.</p>
    <p><a href="${input.adminOrderUrl}">View this order in the admin dashboard</a></p>
  `;

  await sendEmail(
    to,
    `New order from ${input.customerName} — ${formatCedis(input.totalAmount)}`,
    html,
  );
}
