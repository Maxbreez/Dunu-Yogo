import { NextResponse, type NextRequest } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { sendAdminOrderEmail } from "@/lib/notifications/email";
import { getClientIp, isRateLimited } from "@/lib/rate-limit";

/**
 * Fired by the checkout page right after place_order() succeeds. Only takes
 * an order id — the email itself is built from a fresh DB read (via the
 * service role, since guests can't read orders directly) so it always
 * reflects what actually got committed, not whatever the client sent.
 *
 * No session to authorize against here since guests hit this anonymously —
 * so the real guard is idempotency instead. The order id alone would let
 * anyone replay this and spam the admin inbox / burn Resend quota, so the
 * update below only sends once per order (claims admin_notified_at
 * atomically instead of check-then-act, which a replay could race).
 */
export async function POST(request: NextRequest) {
  // A real checkout only calls this once — this just caps how cheaply
  // someone could hammer it with garbage order ids (each one's already a
  // harmless no-op below, but no reason to leave it uncapped).
  if (isRateLimited(`notify-new-order:${getClientIp(request)}`, 20, 60_000)) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  let orderId: string | undefined;
  try {
    ({ orderId } = await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (!orderId || typeof orderId !== "string") {
    return NextResponse.json({ error: "orderId is required." }, { status: 400 });
  }

  const supabase = createServiceRoleClient();

  // Claim the order first — only the request that actually flips
  // admin_notified_at from null gets a row back, so a replay can't send twice.
  const { data: claimed, error: claimError } = await supabase
    .from("orders")
    .update({ admin_notified_at: new Date().toISOString() })
    .eq("id", orderId)
    .is("admin_notified_at", null)
    .select("id")
    .maybeSingle();

  if (claimError || !claimed) {
    // Order doesn't exist or was already notified — nothing to send.
    return NextResponse.json({ ok: false });
  }

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select("id, customer_name, customer_phone, delivery_address, total_amount")
    .eq("id", orderId)
    .maybeSingle();

  if (orderError || !order) {
    // Not the caller's fault necessarily, and nothing to notify about —
    // don't fail checkout over this.
    return NextResponse.json({ ok: false });
  }

  const { data: items } = await supabase
    .from("order_items")
    .select("quantity, unit_price, products(name)")
    .eq("order_id", orderId);

  const summary = (items ?? []).map((item) => ({
    name:
      (item.products as unknown as { name: string } | null)?.name ?? "(deleted product)",
    quantity: Number(item.quantity),
    unitPrice:
      typeof item.unit_price === "string" ? parseFloat(item.unit_price) : item.unit_price,
  }));

  await sendAdminOrderEmail({
    orderId: order.id,
    customerName: order.customer_name,
    customerPhone: order.customer_phone,
    deliveryAddress: order.delivery_address,
    totalAmount:
      typeof order.total_amount === "string"
        ? parseFloat(order.total_amount)
        : order.total_amount,
    items: summary,
    adminOrderUrl: `${new URL(request.url).origin}/admin/orders/${order.id}`,
  });

  return NextResponse.json({ ok: true });
}
