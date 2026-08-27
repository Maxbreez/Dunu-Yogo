import Link from "next/link";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/admin/status-badge";
import { formatCedis } from "@/lib/format";
import type { Order } from "@/lib/types";

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function OrdersTable({ orders }: { orders: Order[] }) {
  if (orders.length === 0) {
    return (
      <div className="rounded-lg border border-dashed py-16 text-center text-muted-foreground">
        No orders yet.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full min-w-[760px] text-sm">
        <thead className="border-b bg-muted/50 text-left text-muted-foreground">
          <tr>
            <th className="p-3 font-medium">Order</th>
            <th className="p-3 font-medium">Customer</th>
            <th className="p-3 font-medium">Total</th>
            <th className="p-3 font-medium">Payment</th>
            <th className="p-3 font-medium">Status</th>
            <th className="p-3 font-medium">Placed</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id} className="border-b last:border-b-0">
              <td className="p-3">
                <Link
                  href={`/admin/orders/${order.id}`}
                  className="font-mono text-xs font-medium hover:underline"
                >
                  {order.id.slice(0, 8)}
                </Link>
              </td>
              <td className="p-3">
                <Link href={`/admin/orders/${order.id}`} className="hover:underline">
                  <p className="font-medium">{order.customer_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {order.customer_phone}
                  </p>
                </Link>
              </td>
              <td className="p-3 font-medium">{formatCedis(order.total_amount)}</td>
              <td className="p-3">
                <PaymentStatusBadge status={order.payment_status} />
              </td>
              <td className="p-3">
                <OrderStatusBadge status={order.order_status} />
              </td>
              <td className="p-3 text-muted-foreground">
                {formatDate(order.created_at)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
