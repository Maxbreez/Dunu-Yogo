import { BulkProductImport } from "@/components/admin/bulk-product-import";

export const metadata = { title: "Bulk Add Products | Dunu Yogo Admin" };

export default function BulkImportPage() {
  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold tracking-tight">
        Bulk Add Products
      </h1>
      <p className="mb-6 max-w-2xl text-sm text-muted-foreground">
        Create every flavor × size × sweetness combination for a product line
        at once, instead of adding each one by hand. Each combination is
        still an ordinary product afterward — edit, delete, or adjust it like
        any other from the Products list.
      </p>
      <BulkProductImport />
    </div>
  );
}
