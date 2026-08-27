import { notFound } from "next/navigation";
import { getProductByIdAdmin } from "@/lib/supabase/admin";
import { ProductForm } from "@/components/admin/product-form";
import { ProductVariantsEditor } from "@/components/admin/product-variants-editor";

export const metadata = { title: "Edit Product | Dunu Yogo Admin" };

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await getProductByIdAdmin(id);

  if (!product) notFound();

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold tracking-tight">Edit Product</h1>
      <ProductForm product={product} />

      <div className="mt-10 max-w-2xl">
        <h2 className="mb-1 text-lg font-semibold">Size &amp; Sweetness Options</h2>
        <p className="mb-4 text-sm text-muted-foreground">
          If this product has variants, customers pick one of these on its
          page instead of buying it at a single price. Adjust price, stock,
          and availability here, or add a new size.
        </p>
        <ProductVariantsEditor
          productId={product.id}
          initialVariants={product.variants ?? []}
        />
      </div>
    </div>
  );
}
