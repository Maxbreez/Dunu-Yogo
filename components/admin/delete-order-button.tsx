"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

/** Only rendered for cancelled orders — the DB's orders_admin_delete_cancelled
 * policy enforces that too, so hiding it here is just UX, not the real guard. */
export function DeleteOrderButton({ orderId }: { orderId: string }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleDelete = async () => {
    if (
      !window.confirm(
        "Permanently delete this cancelled order? This can't be undone.",
      )
    ) {
      return;
    }

    setDeleting(true);
    setError(null);
    const supabase = createClient();
    const { error: deleteError } = await supabase
      .from("orders")
      .delete()
      .eq("id", orderId);

    if (deleteError) {
      setError("Couldn't delete this order. Please try again.");
      setDeleting(false);
      return;
    }

    router.push("/admin/orders");
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-1">
      <Button
        type="button"
        variant="outline"
        className="text-destructive hover:bg-destructive hover:text-destructive-foreground"
        disabled={deleting}
        onClick={handleDelete}
      >
        {deleting ? <Loader2 className="animate-spin" /> : <Trash2 />}
        {deleting ? "Deleting…" : "Delete Order"}
      </Button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
