import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProductById } from "@/lib/supabase/products";
import { getDisplayPrice, hasAvailableVariant } from "@/lib/products-helpers";
import { ProductImage } from "@/components/products/product-image";
import { ProductDetailActions } from "@/components/products/product-detail-actions";
import { Badge } from "@/components/ui/badge";
import { formatCedis } from "@/lib/format";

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
      <div className="grid gap-8 sm:grid-cols-2">
        <ProductImage
          src={product.image_url}
          alt={product.name}
          className="aspect-square w-full rounded-xl"
        />

        <div className="flex flex-col gap-4">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              {product.category && (
                <Badge variant="outline">{product.category}</Badge>
              )}
              <Badge variant={inStock ? "secondary" : "outline"}>
                {inStock ? "In Stock" : "Out of Stock"}
              </Badge>
            </div>
            <h1 className="font-display text-3xl font-semibold tracking-tight">
              {product.name}
            </h1>
          </div>

          <p className="text-2xl font-bold text-primary">
            {isStartingPrice && (
              <span className="text-base font-normal text-muted-foreground">
                From{" "}
              </span>
            )}
            {formatCedis(price)}
          </p>

          {product.description && (
            <p className="text-muted-foreground">{product.description}</p>
          )}

          <ProductDetailActions product={product} />
        </div>
      </div>
    </div>
  );
}
