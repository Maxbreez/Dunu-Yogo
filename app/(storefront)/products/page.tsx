import type { Metadata } from "next";
import { getAllProducts, getCategories } from "@/lib/supabase/products";
import { ProductGrid } from "@/components/products/product-grid";
import { CategoryFilter } from "@/components/products/category-filter";

export const metadata: Metadata = {
  title: "Shop | Dunu Yogo",
  description: "Browse our full range of small-batch yogurt.",
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  const [products, categories] = await Promise.all([
    getAllProducts(category),
    getCategories(),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-semibold tracking-tight">
          Shop All Yogurt
        </h1>
        <p className="mt-1 text-muted-foreground">
          {category
            ? `Browsing: ${category}`
            : "Fresh yogurt, made in small batches."}
        </p>
      </div>

      <div className="mb-8">
        <CategoryFilter categories={categories} activeCategory={category} />
      </div>

      <ProductGrid
        products={products}
        emptyMessage={
          category
            ? `No products in "${category}" right now.`
            : "No products available yet. Please check back soon!"
        }
      />
    </div>
  );
}
