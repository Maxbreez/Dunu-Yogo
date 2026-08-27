"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

export function DeleteProductButton({
  productId,
  productName,
}: {
  productId: string;
  productName: string;
}) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${productName}"? This can't be undone.`)) {
      return;
    }

    setDeleting(true);
    setError(null);
    const supabase = createClient();
    const { error: deleteError } = await supabase
      .from("products")
      .delete()
      .eq("id", productId);

    if (deleteError) {
      // 23503 = foreign_key_violation — order_items references products
      // with ON DELETE RESTRICT, so anything that's ever been ordered can't
      // be hard-deleted. That's intentional, keeps order history intact.
      setError(
        deleteError.code === "23503"
          ? "Can't delete — this product has order history. Mark it unavailable instead."
          : "Couldn't delete this product. Please try again.",
      );
      setDeleting(false);
      return;
    }

    router.refresh();
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-10 text-muted-foreground hover:text-destructive"
        onClick={handleDelete}
        disabled={deleting}
        aria-label={`Delete ${productName}`}
      >
        {deleting ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <Trash2 className="size-4" />
        )}
      </Button>
      {error && <p className="max-w-40 text-right text-xs text-destructive">{error}</p>}
    </div>
  );
}
