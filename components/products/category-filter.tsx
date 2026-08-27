import Link from "next/link";
import { cn } from "@/lib/utils";

export function CategoryFilter({
  categories,
  activeCategory,
}: {
  categories: string[];
  activeCategory?: string;
}) {
  if (categories.length === 0) return null;

  const pillClass = (active: boolean) =>
    cn(
      "shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
      active
        ? "border-primary bg-primary text-primary-foreground"
        : "border-border hover:bg-accent hover:text-accent-foreground",
    );

  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      <Link href="/products" className={pillClass(!activeCategory)}>
        All
      </Link>
      {categories.map((category) => (
        <Link
          key={category}
          href={`/products?category=${encodeURIComponent(category)}`}
          className={pillClass(activeCategory === category)}
        >
          {category}
        </Link>
      ))}
    </div>
  );
}
