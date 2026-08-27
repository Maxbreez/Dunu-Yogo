import { Truck } from "lucide-react";
import { ProductImage } from "@/components/products/product-image";
import { formatCedis } from "@/lib/format";
import { DELIVERY_NOTE } from "@/lib/config/checkout";
import type { CartItem } from "@/lib/types";

export function OrderSummary({ items }: { items: CartItem[] }) {
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <div className="rounded-xl border p-4 sm:p-6">
      <h2 className="mb-4 font-semibold">Order Summary</h2>

      <div className="flex flex-col gap-3">
        {items.map((item) => (
          <div
            key={`${item.productId}-${item.variantId ?? "none"}`}
            className="flex items-center gap-3"
          >
            <ProductImage
              src={item.imageUrl}
              alt={item.name}
              className="size-14 shrink-0 rounded-md"
            />
            <div className="min-w-0 flex-1 text-sm">
              <p className="line-clamp-2 font-medium">{item.name}</p>
              <p className="text-muted-foreground">
                {item.quantity} × {formatCedis(item.price)}
              </p>
            </div>
            <span className="shrink-0 text-sm font-semibold">
              {formatCedis(item.price * item.quantity)}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-4 flex justify-between border-t pt-4 text-base font-bold">
        <span>Total</span>
        <span>{formatCedis(total)}</span>
      </div>

      <div className="mt-4 flex gap-2 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
        <Truck className="size-4 shrink-0" />
        <p>{DELIVERY_NOTE}</p>
      </div>
    </div>
  );
}
