import { ProductForm } from "@/components/admin/product-form";

export const metadata = { title: "Add Product | Dunu Yogo Admin" };

export default function NewProductPage() {
  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold tracking-tight">Add Product</h1>
      <ProductForm />
    </div>
  );
}
