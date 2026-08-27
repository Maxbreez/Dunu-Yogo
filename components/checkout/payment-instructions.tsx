"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCedis } from "@/lib/format";
import { paymentConfig } from "@/lib/config/checkout";
import type { CartItem } from "@/lib/types";

export function PaymentInstructions({ items }: { items: CartItem[] }) {
  const [copied, setCopied] = useState(false);
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(paymentConfig.number);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access can fail (permissions, insecure context) — not critical.
    }
  };

  return (
    <div className="rounded-xl border bg-primary/5 p-4 sm:p-6">
      <h2 className="mb-1 font-semibold">Pay with Mobile Money</h2>
      <p className="mb-4 text-sm text-muted-foreground">
        Send the exact amount below for your order, then upload a screenshot
        of the payment confirmation. This does not include delivery — see the
        note in your order summary.
      </p>

      <dl className="flex flex-col gap-3 text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt className="shrink-0 text-muted-foreground">Network</dt>
          <dd className="min-w-0 truncate text-right font-medium">
            {paymentConfig.network}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="shrink-0 text-muted-foreground">Number</dt>
          <dd className="flex min-w-0 items-center gap-1 font-medium">
            <span className="truncate">{paymentConfig.number}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-10 shrink-0"
              onClick={handleCopy}
              aria-label="Copy payment number"
            >
              {copied ? (
                <Check className="size-3.5 text-primary" />
              ) : (
                <Copy className="size-3.5" />
              )}
            </Button>
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="shrink-0 text-muted-foreground">Account name</dt>
          <dd className="min-w-0 truncate text-right font-medium">
            {paymentConfig.accountName}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3 border-t pt-3 text-base">
          <dt className="font-semibold">Amount to send</dt>
          <dd className="font-bold">{formatCedis(total)}</dd>
        </div>
        <p className="text-xs text-muted-foreground">
          Delivery is paid separately, in cash, to the rider.
        </p>
      </dl>
    </div>
  );
}
