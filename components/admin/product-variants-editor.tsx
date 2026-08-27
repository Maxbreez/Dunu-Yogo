"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import type { ProductVariant, Sweetness } from "@/lib/types";

const SWEETNESS_OPTIONS: { value: Sweetness; label: string }[] = [
  { value: "none", label: "None" },
  { value: "sweetened", label: "Sweetened" },
  { value: "unsweetened", label: "Unsweetened" },
];

type EditableVariant = ProductVariant & { _dirty?: boolean };

/**
 * Add/edit/remove a product's size × sweetness variants without redoing
 * the whole flavor through Bulk Add. Needs a real product_id, so this only
 * shows up on the edit page, never while creating a new product.
 */
export function ProductVariantsEditor({
  productId,
  initialVariants,
}: {
  productId: string;
  initialVariants: ProductVariant[];
}) {
  const router = useRouter();
  const [variants, setVariants] = useState<EditableVariant[]>(initialVariants);
  const [newRow, setNewRow] = useState({
    size: "",
    sweetness: "none" as Sweetness,
    price: "",
    stock: "0",
  });
  const [savingId, setSavingId] = useState<string | null>(null);
  const [addingRow, setAddingRow] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateVariant = (id: string, patch: Partial<EditableVariant>) =>
    setVariants((rows) =>
      rows.map((row) => (row.id === id ? { ...row, ...patch, _dirty: true } : row)),
    );

  const saveVariant = async (variant: EditableVariant) => {
    setError(null);
    setSavingId(variant.id);
    const supabase = createClient();
    const { error: updateError } = await supabase
      .from("product_variants")
      .update({
        price: variant.price,
        stock: variant.stock,
        is_available: variant.is_available,
      })
      .eq("id", variant.id);

    setSavingId(null);
    if (updateError) {
      setError(`Couldn't save the ${variant.size} variant. Please try again.`);
      return;
    }
    updateVariant(variant.id, { _dirty: false });
    router.refresh();
  };

  const deleteVariant = async (variant: EditableVariant) => {
    if (!window.confirm(`Remove the "${variant.size}" option?`)) return;
    setError(null);
    setSavingId(variant.id);
    const supabase = createClient();
    const { error: deleteError } = await supabase
      .from("product_variants")
      .delete()
      .eq("id", variant.id);

    setSavingId(null);
    if (deleteError) {
      setError(
        deleteError.code === "23503"
          ? "Can't remove — this option has order history. Mark it unavailable instead."
          : `Couldn't remove the ${variant.size} variant. Please try again.`,
      );
      return;
    }
    setVariants((rows) => rows.filter((row) => row.id !== variant.id));
    router.refresh();
  };

  const addVariant = async () => {
    setError(null);
    const price = Number(newRow.price);
    const stock = Number(newRow.stock);
    if (!newRow.size.trim()) {
      setError("Enter a size for the new option.");
      return;
    }
    if (Number.isNaN(price) || price < 0) {
      setError("Enter a valid price for the new option.");
      return;
    }
    if (!Number.isInteger(stock) || stock < 0) {
      setError("Enter a valid stock quantity for the new option.");
      return;
    }

    setAddingRow(true);
    const supabase = createClient();
    const { data, error: insertError } = await supabase
      .from("product_variants")
      .insert({
        product_id: productId,
        size: newRow.size.trim(),
        sweetness: newRow.sweetness,
        price,
        stock,
        is_available: true,
      })
      .select("id, product_id, size, sweetness, price, stock, is_available")
      .single();

    setAddingRow(false);
    if (insertError || !data) {
      setError(
        insertError?.code === "23505"
          ? "That size/sweetness combination already exists."
          : "Couldn't add this option. Please try again.",
      );
      return;
    }

    setVariants((rows) => [...rows, data as ProductVariant]);
    setNewRow({ size: "", sweetness: "none", price: "", stock: "0" });
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-3">
      {variants.length > 0 && (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[520px] text-sm">
            <thead className="border-b bg-muted/50 text-left text-muted-foreground">
              <tr>
                <th className="p-2 font-medium">Size</th>
                <th className="p-2 font-medium">Sweetness</th>
                <th className="p-2 font-medium">Price (GH₵)</th>
                <th className="p-2 font-medium">Stock</th>
                <th className="p-2 font-medium">Available</th>
                <th className="p-2 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {variants.map((variant) => (
                <tr key={variant.id} className="border-b last:border-b-0">
                  <td className="p-2 font-medium">{variant.size}</td>
                  <td className="p-2 text-muted-foreground">
                    {SWEETNESS_OPTIONS.find((o) => o.value === variant.sweetness)?.label}
                  </td>
                  <td className="p-2">
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      className="h-9 w-24"
                      value={variant.price}
                      onChange={(e) =>
                        updateVariant(variant.id, { price: Number(e.target.value) })
                      }
                    />
                  </td>
                  <td className="p-2">
                    <Input
                      type="number"
                      min="0"
                      step="1"
                      className="h-9 w-20"
                      value={variant.stock}
                      onChange={(e) =>
                        updateVariant(variant.id, { stock: Number(e.target.value) })
                      }
                    />
                  </td>
                  <td className="p-2">
                    <Checkbox
                      checked={variant.is_available}
                      onCheckedChange={(c) =>
                        updateVariant(variant.id, { is_available: c === true })
                      }
                    />
                  </td>
                  <td className="p-2">
                    <div className="flex justify-end gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={savingId === variant.id || !variant._dirty}
                        onClick={() => saveVariant(variant)}
                      >
                        {savingId === variant.id ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          "Save"
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-9 shrink-0 text-muted-foreground hover:text-destructive"
                        disabled={savingId === variant.id}
                        onClick={() => deleteVariant(variant)}
                        aria-label={`Remove ${variant.size}`}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-wrap items-end gap-2 rounded-lg border border-dashed p-3">
        <div className="grid gap-1">
          <label className="text-xs text-muted-foreground">Size</label>
          <Input
            className="h-9 w-28"
            placeholder="e.g. 500ml"
            value={newRow.size}
            onChange={(e) => setNewRow((r) => ({ ...r, size: e.target.value }))}
          />
        </div>
        <div className="grid gap-1">
          <label className="text-xs text-muted-foreground">Sweetness</label>
          <select
            className="h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground"
            value={newRow.sweetness}
            onChange={(e) =>
              setNewRow((r) => ({ ...r, sweetness: e.target.value as Sweetness }))
            }
          >
            {SWEETNESS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-1">
          <label className="text-xs text-muted-foreground">Price</label>
          <Input
            type="number"
            min="0"
            step="0.01"
            className="h-9 w-24"
            value={newRow.price}
            onChange={(e) => setNewRow((r) => ({ ...r, price: e.target.value }))}
          />
        </div>
        <div className="grid gap-1">
          <label className="text-xs text-muted-foreground">Stock</label>
          <Input
            type="number"
            min="0"
            step="1"
            className="h-9 w-20"
            value={newRow.stock}
            onChange={(e) => setNewRow((r) => ({ ...r, stock: e.target.value }))}
          />
        </div>
        <Button type="button" size="sm" disabled={addingRow} onClick={addVariant}>
          {addingRow ? <Loader2 className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />}
          Add Option
        </Button>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
