"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ShoppingBag, Loader2 } from "lucide-react";
import { useCart } from "@/lib/cart/cart-context";
import { createClient } from "@/lib/supabase/client";
import { OrderSummary } from "@/components/checkout/order-summary";
import { PaymentInstructions } from "@/components/checkout/payment-instructions";
import { ReceiptUpload } from "@/components/checkout/receipt-upload";
import { FormField } from "@/components/checkout/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  validateCheckoutForm,
  validateReceiptFile,
  type CheckoutFormErrors,
  type CheckoutFormValues,
} from "@/lib/checkout/validation";

const RECEIPTS_BUCKET = "payment-receipts";

export default function CheckoutPage() {
  const { items, clear } = useCart();
  const router = useRouter();

  const [values, setValues] = useState<CheckoutFormValues>({
    name: "",
    email: "",
    phone: "",
    address: "",
  });
  const [errors, setErrors] = useState<CheckoutFormErrors>({});
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptError, setReceiptError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (items.length === 0) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
        <ShoppingBag className="size-10 text-muted-foreground" />
        <h1 className="text-xl font-semibold">Your cart is empty</h1>
        <p className="text-muted-foreground">
          Add some yogurt to your cart before checking out.
        </p>
        <Button asChild>
          <Link href="/products">Shop All Yogurt</Link>
        </Button>
      </div>
    );
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitError(null);

    const formErrors = validateCheckoutForm(values);
    const fileError = validateReceiptFile(receiptFile);
    setErrors(formErrors);
    setReceiptError(fileError);

    if (Object.keys(formErrors).length > 0 || fileError) return;

    setSubmitting(true);
    const supabase = createClient();

    // Upload the receipt first — place_order() needs the path to already
    // point at a real file before it'll create the order.
    const fileExt = receiptFile!.name.split(".").pop() || "jpg";
    const path = `${crypto.randomUUID()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from(RECEIPTS_BUCKET)
      .upload(path, receiptFile!, { contentType: receiptFile!.type });

    if (uploadError) {
      setSubmitError("We couldn't upload your receipt. Please try again.");
      setSubmitting(false);
      return;
    }

    // Create the order — only product/variant IDs and quantities go over
    // the wire, price/stock/total all get computed server-side.
    const { data, error: orderError } = await supabase.rpc("place_order", {
      p_customer_name: values.name.trim(),
      p_customer_email: values.email.trim(),
      p_customer_phone: values.phone.trim(),
      p_delivery_address: values.address.trim(),
      p_items: items.map((item) => ({
        product_id: item.productId,
        variant_id: item.variantId,
        quantity: item.quantity,
      })),
      p_receipt_path: path,
    });

    if (orderError || !data || data.length === 0) {
      // Don't leave an orphaned receipt file behind if the order failed.
      await supabase.storage.from(RECEIPTS_BUCKET).remove([path]);
      setSubmitError(
        orderError?.message ??
          "We couldn't place your order. Please review your cart and try again.",
      );
      setSubmitting(false);
      return;
    }

    const { order_id, total_amount } = data[0] as {
      order_id: string;
      total_amount: number;
    };

    // Best-effort — the order's already placed either way, so don't let a
    // failed notification hold up the confirmation screen.
    try {
      await fetch("/api/notify/new-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order_id }),
      });
    } catch {
      // ignore
    }

    const confirmationName = values.name.trim();

    clear();

    // Reset everything before navigating away — Next can keep this page
    // instance around and reuse it if you come back to /checkout shortly
    // after (back button, or checking out again), and without this reset
    // it'd still be showing the last order's data with the submit button
    // stuck mid-spin.
    setSubmitting(false);
    setValues({ name: "", email: "", phone: "", address: "" });
    setReceiptFile(null);
    setReceiptError(null);
    setErrors({});
    setSubmitError(null);

    const params = new URLSearchParams({
      order: order_id,
      total: String(total_amount),
      name: confirmationName,
    });
    router.push(`/checkout/confirmation?${params.toString()}`);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="mb-8 font-display text-3xl font-semibold tracking-tight">
        Checkout
      </h1>

      <form onSubmit={handleSubmit} noValidate>
        <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
          <div className="flex flex-col gap-8">
            <div className="rounded-xl border p-4 sm:p-6">
              <h2 className="mb-4 font-semibold">Your Details</h2>
              <div className="flex flex-col gap-4">
                <FormField id="name" label="Full name" error={errors.name}>
                  <Input
                    id="name"
                    autoComplete="name"
                    value={values.name}
                    onChange={(e) =>
                      setValues((v) => ({ ...v, name: e.target.value }))
                    }
                  />
                </FormField>
                <FormField id="email" label="Email" error={errors.email}>
                  <Input
                    id="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={values.email}
                    onChange={(e) =>
                      setValues((v) => ({ ...v, email: e.target.value }))
                    }
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    We&apos;ll email you when your order status changes.
                  </p>
                </FormField>
                <FormField id="phone" label="Phone number" error={errors.phone}>
                  <Input
                    id="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="024 123 4567"
                    value={values.phone}
                    onChange={(e) =>
                      setValues((v) => ({ ...v, phone: e.target.value }))
                    }
                  />
                </FormField>
                <FormField
                  id="address"
                  label="Delivery address"
                  error={errors.address}
                >
                  <Textarea
                    id="address"
                    autoComplete="street-address"
                    rows={3}
                    value={values.address}
                    onChange={(e) =>
                      setValues((v) => ({ ...v, address: e.target.value }))
                    }
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    Include a nearby landmark that shows up on delivery maps
                    (e.g. a church, school or filling station) — it helps
                    your rider find you faster.
                  </p>
                </FormField>
              </div>
            </div>

            <PaymentInstructions items={items} />

            <div className="rounded-xl border p-4 sm:p-6">
              <h2 className="mb-1 font-semibold">Upload Payment Receipt</h2>
              <p className="mb-4 text-sm text-muted-foreground">
                A screenshot of your Mobile Money payment confirmation.
              </p>
              <ReceiptUpload
                file={receiptFile}
                error={receiptError}
                onChange={(file, error) => {
                  setReceiptFile(file);
                  setReceiptError(error);
                }}
              />
            </div>
          </div>

          <div className="flex flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
            <OrderSummary items={items} />

            {submitError && (
              <p className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                {submitError}
              </p>
            )}

            <Button type="submit" size="lg" disabled={submitting}>
              {submitting && <Loader2 className="animate-spin" />}
              {submitting ? "Placing your order…" : "Place Order"}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              Your payment will be verified manually — we&apos;ll confirm your
              order once it&apos;s checked.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
