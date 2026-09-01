import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProductById } from "@/lib/supabase/products";
import { getDisplayPrice, hasAvailableVariant } from "@/lib/products-helpers";
import { ProductDetailView } from "@/components/products/product-detail-view";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = await getProductById(id);
  if (!product) return { title: "Product not found | Dunu Yogo" };
  return {
    title: `${product.name} | Dunu Yogo`,
    description: product.description ?? undefined,
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await getProductById(id);

  if (!product) notFound();

  const hasVariants = Boolean(product.variants && product.variants.length > 0);
  const inStock =
    product.is_available &&
    (hasVariants ? hasAvailableVariant(product) : product.stock > 0);
  const { price, isStartingPrice } = getDisplayPrice(product);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <ProductDetailView
        product={product}
        inStock={inStock}
        price={price}
        isStartingPrice={isStartingPrice}
      />
    </div>
  );
}
