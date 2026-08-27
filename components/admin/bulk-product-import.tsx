"use client";

import { useState } from "react";
import { Plus, Trash2, Loader2, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ProductImageUpload } from "@/components/admin/product-image-upload";
import type { Sweetness } from "@/lib/types";

type SizeRow = { label: string; price: string };
type FlavorRow = { name: string; imageUrl: string };

/**
 * Creates one product per flavor, with one variant per size × sweetness
 * combo. Lets customers pick sweetness/size/quantity on a single product
 * page instead of browsing a separate listing for every combination.
 */
export function BulkProductImport() {
  const [productLine, setProductLine] = useState("Dunu Yogo");
  const [category, setCategory] = useState("Drinking Yogurt");
  const [sizes, setSizes] = useState<SizeRow[]>([
    { label: "300ml", price: "15" },
    { label: "1L", price: "50" },
    { label: "2L", price: "100" },
  ]);
  const [offerSweetened, setOfferSweetened] = useState(true);
  const [offerUnsweetened, setOfferUnsweetened] = useState(true);
  const [defaultStock, setDefaultStock] = useState("20");
  const [flavors, setFlavors] = useState<FlavorRow[]>([
    { name: "Strawberry", imageUrl: "" },
    { name: "Vanilla", imageUrl: "" },
    { name: "Lemon Grass", imageUrl: "" },
    { name: "Chocolate", imageUrl: "" },
  ]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successCount, setSuccessCount] = useState<number | null>(null);

  const sweetnessValues: Sweetness[] = [
    ...(offerSweetened ? (["sweetened"] as const) : []),
    ...(offerUnsweetened ? (["unsweetened"] as const) : []),
  ];
  const effectiveSweetness: Sweetness[] =
    sweetnessValues.length > 0 ? sweetnessValues : ["none"];

  const validFlavors = flavors.filter((f) => f.name.trim());
  const validSizes = sizes.filter((s) => s.label.trim() && s.price.trim());
  const variantsPerFlavor = validSizes.length * effectiveSweetness.length;
  const previewProductCount = validFlavors.length;
  const previewVariantCount = previewProductCount * variantsPerFlavor;

  const updateSize = (i: number, patch: Partial<SizeRow>) =>
    setSizes((rows) => rows.map((row, idx) => (idx === i ? { ...row, ...patch } : row)));
  const removeSize = (i: number) =>
    setSizes((rows) => rows.filter((_, idx) => idx !== i));
  const addSize = () => setSizes((rows) => [...rows, { label: "", price: "" }]);

  const updateFlavor = (i: number, patch: Partial<FlavorRow>) =>
    setFlavors((rows) => rows.map((row, idx) => (idx === i ? { ...row, ...patch } : row)));
  const removeFlavor = (i: number) =>
    setFlavors((rows) => rows.filter((_, idx) => idx !== i));
  const addFlavor = () => setFlavors((rows) => [...rows, { name: "", imageUrl: "" }]);

  const handleGenerate = async () => {
    setError(null);
    setSuccessCount(null);

    const stock = Number(defaultStock);

    if (validFlavors.length === 0) {
      setError("Add at least one flavor.");
      return;
    }
    if (validSizes.length === 0) {
      setError("Add at least one size.");
      return;
    }
    if (!Number.isInteger(stock) || stock < 0) {
      setError("Enter a valid default stock quantity.");
      return;
    }
    const prices = validSizes.map((s) => Number(s.price));
    if (prices.some((p) => Number.isNaN(p) || p < 0)) {
      setError("Every size needs a valid price.");
      return;
    }

    setSaving(true);
    const supabase = createClient();
    let createdProducts = 0;

    for (const flavor of validFlavors) {
      const { data: productRow, error: productError } = await supabase
        .from("products")
        .insert({
          name: [productLine.trim(), flavor.name.trim()].filter(Boolean).join(" "),
          category: category.trim() || null,
          image_url: flavor.imageUrl.trim() || null,
          // price/stock here are just fallback display values for the admin
          // products list once variants exist — cart/ordering always reads
          // from the variant, so keep this as the plain entered number.
          price: Math.min(...prices),
          stock,
          is_available: true,
        })
        .select("id")
        .single();

      if (productError || !productRow) {
        setError(
          `Couldn't create "${flavor.name}" — stopped after ${createdProducts} flavor(s). Nothing already created was removed.`,
        );
        setSaving(false);
        return;
      }

      const variantRows = validSizes.flatMap((size) =>
        effectiveSweetness.map((sweetness) => ({
          product_id: productRow.id as string,
          size: size.label.trim(),
          sweetness,
          price: Number(size.price),
          stock,
          is_available: true,
        })),
      );

      const { error: variantError } = await supabase
        .from("product_variants")
        .insert(variantRows);

      if (variantError) {
        setError(
          `Created "${flavor.name}" but couldn't add its sizes — edit it directly to add them.`,
        );
        setSaving(false);
        return;
      }

      createdProducts++;
    }

    setSaving(false);
    setSuccessCount(createdProducts);
  };

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="productLine">Product line (optional prefix)</Label>
          <Input
            id="productLine"
            value={productLine}
            onChange={(e) => setProductLine(e.target.value)}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="category">Category</Label>
          <Input
            id="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
        </div>
      </div>

      <div>
        <Label className="mb-2 block">Flavors (one product each)</Label>
        <div className="flex flex-col gap-4">
          {flavors.map((flavor, i) => (
            <div key={i} className="rounded-lg border p-3">
              <div className="mb-3 flex items-center gap-2">
                <Input
                  placeholder="Flavor name, e.g. Strawberry"
                  value={flavor.name}
                  onChange={(e) => updateFlavor(i, { name: e.target.value })}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-10 shrink-0 text-muted-foreground hover:text-destructive"
                  onClick={() => removeFlavor(i)}
                  aria-label={`Remove flavor ${i + 1}`}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
              <ProductImageUpload
                value={flavor.imageUrl}
                onChange={(url) => updateFlavor(i, { imageUrl: url })}
              />
            </div>
          ))}
        </div>
        <Button type="button" variant="outline" size="sm" className="mt-3" onClick={addFlavor}>
          <Plus />
          Add Flavor
        </Button>
      </div>

      <div>
        <Label className="mb-2 block">Sizes &amp; prices (GH₵) — same for every flavor</Label>
        <div className="flex flex-col gap-2">
          {sizes.map((size, i) => (
            <div key={i} className="flex items-center gap-2">
              <Input
                placeholder="Size, e.g. 300ml"
                value={size.label}
                onChange={(e) => updateSize(i, { label: e.target.value })}
              />
              <Input
                type="number"
                min="0"
                step="0.01"
                placeholder="Price"
                value={size.price}
                onChange={(e) => updateSize(i, { price: e.target.value })}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-10 shrink-0 text-muted-foreground hover:text-destructive"
                onClick={() => removeSize(i)}
                aria-label={`Remove size ${i + 1}`}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))}
        </div>
        <Button type="button" variant="outline" size="sm" className="mt-3" onClick={addSize}>
          <Plus />
          Add Size
        </Button>
      </div>

      <div>
        <Label className="mb-2 block">Sweetness options</Label>
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <Checkbox
              id="sweetened"
              checked={offerSweetened}
              onCheckedChange={(c) => setOfferSweetened(c === true)}
            />
            <Label htmlFor="sweetened" className="font-normal">
              Sweetened
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="unsweetened"
              checked={offerUnsweetened}
              onCheckedChange={(c) => setOfferUnsweetened(c === true)}
            />
            <Label htmlFor="unsweetened" className="font-normal">
              Unsweetened
            </Label>
          </div>
          <p className="text-xs text-muted-foreground">
            Leave both unchecked for a product that only varies by size.
          </p>
        </div>
      </div>

      <div className="grid gap-2 sm:w-48">
        <Label htmlFor="stock">Default stock (per size/sweetness)</Label>
        <Input
          id="stock"
          type="number"
          min="0"
          step="1"
          value={defaultStock}
          onChange={(e) => setDefaultStock(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          A starting number — adjust real counts per variant afterward.
        </p>
      </div>

      <div className="rounded-lg border bg-muted/40 p-4">
        <p className="text-sm">
          This will create <span className="font-semibold">{previewProductCount}</span>{" "}
          product{previewProductCount === 1 ? "" : "s"} (one per flavor), each with{" "}
          <span className="font-semibold">{variantsPerFlavor}</span> size/sweetness
          option{variantsPerFlavor === 1 ? "" : "s"} —{" "}
          <span className="font-semibold">{previewVariantCount}</span> total.
          On the storefront, customers pick size and sweetness on each
          flavor&apos;s own page.
        </p>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
      {successCount !== null && (
        <p className="flex items-center gap-2 text-sm text-primary">
          <CheckCircle2 className="size-4" />
          Created {successCount} flavor{successCount === 1 ? "" : "s"}. View them
          in the Products list.
        </p>
      )}

      <Button
        type="button"
        size="lg"
        className="w-full sm:w-auto"
        disabled={saving || previewProductCount === 0}
        onClick={handleGenerate}
      >
        {saving && <Loader2 className="animate-spin" />}
        {saving
          ? "Creating…"
          : `Create ${previewProductCount || ""} Flavor${previewProductCount === 1 ? "" : "s"}`}
      </Button>
    </div>
  );
}
