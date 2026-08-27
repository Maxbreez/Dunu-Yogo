import Link from "next/link";
import { Layers } from "lucide-react";
import { getCategories } from "@/lib/supabase/products";

export async function CategoriesSection() {
  const categories = await getCategories();

  if (categories.length === 0) return null;

  return (
    <section className="bg-muted/40">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h2 className="mb-4 text-center text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Shop by Category
        </h2>
        <div className="flex flex-wrap justify-center gap-3">
          {categories.map((category) => (
            <Link
              key={category}
              href={`/products?category=${encodeURIComponent(category)}`}
              className="group flex items-center gap-2 rounded-full border bg-card px-5 py-2.5 text-sm font-medium shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
            >
              <Layers className="size-4 text-primary transition-transform group-hover:scale-110" />
              {category}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
