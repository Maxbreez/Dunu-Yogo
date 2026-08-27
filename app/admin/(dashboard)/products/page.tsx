import Link from "next/link";
import { Plus, Layers } from "lucide-react";
import { getAllProductsAdmin } from "@/lib/supabase/admin";
import { ProductsTable } from "@/components/admin/products-table";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Products | Dunu Yogo Admin" };

export default async function AdminProductsPage() {
  const products = await getAllProductsAdmin();

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Products</h1>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/admin/products/bulk-import">
              <Layers />
              Bulk Add
            </Link>
          </Button>
          <Button asChild>
            <Link href="/admin/products/new">
              <Plus />
              Add Product
            </Link>
          </Button>
        </div>
      </div>

      <ProductsTable products={products} />
    </div>
  );
}
