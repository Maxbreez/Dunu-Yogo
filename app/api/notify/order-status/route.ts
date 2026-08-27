import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { sendEmail } from "@/lib/notifications/email";
import { buildStatusEmailContent } from "@/lib/notifications/messages";

type StatusField = "order_status" | "payment_status";

function isStatusField(value: unknown): value is StatusField {
  return value === "order_status" || value === "payment_status";
}

/**
 * Fired by the admin dashboard right after an order/payment status update
 * goes through. Takes an order id + which field changed; the current value
 * gets re-read here (service role) instead of trusted from the request, so
 * the email matches what's actually in the DB.
 *
 * Unlike new-order, this one requires an admin session — otherwise anyone
 * who knew an order id could hit this directly and spam the customer's
 * inbox on demand without anything actually changing.
 */
export async function POST(request: NextRequest) {
  const supabaseAuth = await createClient();
  const {
    data: { user },
  } = await supabaseAuth.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const { data: isAdmin } = await supabaseAuth.rpc("is_admin");
  if (!isAdmin) {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }

  let body: { orderId?: unknown; field?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { orderId, field } = body;

  if (typeof orderId !== "string" || !isStatusField(field)) {
    return NextResponse.json(
      { error: "orderId and a valid field are required." },
      { status: 400 },
    );
  }

  const supabase = createServiceRoleClient();
  const { data: order, error } = await supabase
    .from("orders")
    .select("id, customer_name, customer_email, order_status, payment_status")
    .eq("id", orderId)
    .maybeSingle();

  if (error || !order) {
    return NextResponse.json({ ok: false });
  }

  const currentValue: string =
    field === "order_status" ? order.order_status : order.payment_status;
  const email = buildStatusEmailContent(field, currentValue, order.customer_name, order.id);

  if (email) {
    await sendEmail(order.customer_email, email.subject, email.html);
  }

  return NextResponse.json({ ok: true });
}
