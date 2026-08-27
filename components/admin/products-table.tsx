import Link from "next/link";
import { Pencil } from "lucide-react";
import { ProductImage } from "@/components/products/product-image";
import { DeleteProductButton } from "@/components/admin/delete-product-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCedis } from "@/lib/format";
import type { Product } from "@/lib/types";

export function ProductsTable({ products }: { products: Product[] }) {
  if (products.length === 0) {
    return (
      <div className="rounded-lg border border-dashed py-16 text-center text-muted-foreground">
        No products yet. Add your first one to get started.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full min-w-[720px] text-sm">
        <thead className="border-b bg-muted/50 text-left text-muted-foreground">
          <tr>
            <th className="p-3 font-medium">Product</th>
            <th className="p-3 font-medium">Category</th>
            <th className="p-3 font-medium">Price</th>
            <th className="p-3 font-medium">Stock</th>
            <th className="p-3 font-medium">Status</th>
            <th className="p-3 font-medium text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product.id} className="border-b last:border-b-0">
              <td className="p-3">
                <div className="flex items-center gap-3">
                  <ProductImage
                    src={product.image_url}
                    alt={product.name}
                    className="size-10 shrink-0 rounded-md"
                  />
                  <span className="font-medium">{product.name}</span>
                </div>
              </td>
              <td className="p-3 text-muted-foreground">
                {product.category || "—"}
              </td>
              <td className="p-3">{formatCedis(product.price)}</td>
              <td className="p-3">{product.stock}</td>
              <td className="p-3">
                <Badge variant={product.is_available ? "secondary" : "outline"}>
                  {product.is_available ? "Available" : "Unavailable"}
                </Badge>
              </td>
              <td className="p-3">
                <div className="flex items-center justify-end gap-1">
                  <Button variant="ghost" size="icon" className="size-10" asChild>
                    <Link
                      href={`/admin/products/${product.id}/edit`}
                      aria-label={`Edit ${product.name}`}
                    >
                      <Pencil className="size-4" />
                    </Link>
                  </Button>
                  <DeleteProductButton
                    productId={product.id}
                    productName={product.name}
                  />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
