import Link from "next/link";
import { PackageX } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ProductNotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
      <PackageX className="size-10 text-muted-foreground" />
      <h1 className="text-xl font-semibold">Product not found</h1>
      <p className="text-muted-foreground">
        This product doesn&apos;t exist or is no longer available.
      </p>
      <Button asChild>
        <Link href="/products">Back to Shop</Link>
      </Button>
    </div>
  );
}
