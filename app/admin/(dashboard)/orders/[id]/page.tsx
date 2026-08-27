import { notFound } from "next/navigation";
import { ImageOff } from "lucide-react";
import {
  getOrderByIdAdmin,
  getOrderItemsAdmin,
  getReceiptSignedUrl,
} from "@/lib/supabase/admin";
import {
  OrderStatusControl,
  PaymentStatusControl,
} from "@/components/admin/order-status-control";
import { DeleteOrderButton } from "@/components/admin/delete-order-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCedis } from "@/lib/format";
import { paymentConfig } from "@/lib/config/checkout";

export const metadata = { title: "Order Details | Dunu Yogo Admin" };

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await getOrderByIdAdmin(id);

  if (!order) notFound();

  const [items, receiptUrl] = await Promise.all([
    getOrderItemsAdmin(order.id),
    getReceiptSignedUrl(order.receipt_path),
  ]);

  return (
    <div className="max-w-4xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">
          Order <span className="font-mono text-lg">{order.id.slice(0, 8)}</span>
        </h1>
        <p className="text-sm text-muted-foreground">
          Placed {formatDate(order.created_at)}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Customer</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <p className="text-muted-foreground">Full name</p>
                <p className="font-medium">{order.customer_name}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Phone</p>
                <p className="font-medium">{order.customer_phone}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-muted-foreground">Email</p>
                <p className="font-medium">{order.customer_email}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-muted-foreground">Delivery address</p>
                <p className="font-medium">{order.delivery_address}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Items</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col gap-3">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">
                        {item.product_name}
                        {item.variant_label && (
                          <span className="font-normal text-muted-foreground">
                            {" "}
                            — {item.variant_label}
                          </span>
                        )}
                      </p>
                      <p className="text-muted-foreground">
                        {item.quantity} × {formatCedis(item.unit_price)}
                      </p>
                    </div>
                    <span className="shrink-0 font-medium">
                      {formatCedis(item.unit_price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex justify-between border-t pt-4 font-bold">
                <span>Total</span>
                <span>{formatCedis(order.total_amount)}</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Excludes delivery — paid in cash to the rider on delivery.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Payment Receipt</CardTitle>
            </CardHeader>
            <CardContent>
              {receiptUrl ? (
                <a href={receiptUrl} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={receiptUrl}
                    alt="Payment receipt"
                    className="max-h-96 w-full max-w-sm rounded-lg border object-contain"
                  />
                </a>
              ) : (
                <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
                  <ImageOff className="size-6" />
                  Receipt image unavailable. If this persists, confirm the
                  payment-receipts storage migration has been applied.
                </div>
              )}
              <p className="mt-2 text-xs text-muted-foreground">
                This link is private and expires shortly — it is never a
                public URL.
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Status</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <PaymentStatusControl
                orderId={order.id}
                currentStatus={order.payment_status}
              />
              <OrderStatusControl
                orderId={order.id}
                currentStatus={order.order_status}
              />
              <div className="border-t pt-3 text-sm">
                <p className="text-muted-foreground">Payment method</p>
                <p className="font-medium">{paymentConfig.network} (manual)</p>
              </div>
              {order.stock_restored && (
                <p className="rounded-md bg-muted p-2 text-xs text-muted-foreground">
                  Stock for this order has been restored to inventory.
                </p>
              )}
              {order.order_status === "cancelled" && (
                <div className="border-t pt-3">
                  <DeleteOrderButton orderId={order.id} />
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
