import { getAllOrdersAdmin } from "@/lib/supabase/admin";
import { OrdersTable } from "@/components/admin/orders-table";

export const metadata = { title: "Orders | Dunu Yogo Admin" };

export default async function AdminOrdersPage() {
  const orders = await getAllOrdersAdmin();

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold tracking-tight">Orders</h1>
      <OrdersTable orders={orders} />
    </div>
  );
}
