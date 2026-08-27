import { Skeleton } from "@/components/ui/skeleton";
import { ProductGridSkeleton } from "@/components/products/product-grid-skeleton";

export default function HomeLoading() {
  return (
    <div>
      <div className="border-b bg-primary/5 px-4 py-16 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4">
          <Skeleton className="h-10 w-2/3 max-w-md" />
          <Skeleton className="h-5 w-1/2 max-w-sm" />
          <Skeleton className="h-11 w-40" />
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <Skeleton className="mb-8 h-8 w-56" />
        <ProductGridSkeleton count={4} />
      </div>
    </div>
  );
}
