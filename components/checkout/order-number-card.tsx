"use client";

import { useState } from "react";
import { Bookmark, Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCedis } from "@/lib/format";

/**
 * The confirmation page's order number, made hard to miss — customers only
 * see this once, and it's all they need for /track later (no account/email
 * to fall back on). Same copy-to-clipboard pattern as the Mobile Money
 * number at checkout — nobody wants to retype a long id by hand.
 */
export function OrderNumberCard({
  orderId,
  totalAmount,
}: {
  orderId: string;
  totalAmount: number | null;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(orderId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access can fail (permissions, insecure context) — not critical.
    }
  };

  return (
    <div className="w-full rounded-xl border-2 border-primary/40 bg-primary/5 p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-sm font-semibold text-primary-foreground">
        <Bookmark className="size-4 shrink-0" />
        Save this number — you&apos;ll need it to track your order
      </div>

      <p className="text-sm text-muted-foreground">Order number</p>
      <div className="mt-1 flex items-center justify-center gap-2">
        <p className="break-all font-mono text-lg font-semibold">{orderId}</p>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-10 shrink-0"
          onClick={handleCopy}
          aria-label="Copy order number"
        >
          {copied ? (
            <Check className="size-4 text-primary" />
          ) : (
            <Copy className="size-4" />
          )}
        </Button>
      </div>
      {copied && (
        <p className="mt-1 text-xs font-medium text-primary">Copied!</p>
      )}

      {totalAmount !== null && !Number.isNaN(totalAmount) && (
        <>
          <p className="mt-4 text-sm text-muted-foreground">Total amount</p>
          <p className="text-lg font-semibold">{formatCedis(totalAmount)}</p>
        </>
      )}
    </div>
  );
}
