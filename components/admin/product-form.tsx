"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ProductImageUpload } from "@/components/admin/product-image-upload";
import {
  validateProductForm,
  type ProductFormErrors,
} from "@/lib/admin/product-validation";
import type { Product } from "@/lib/types";

export function ProductForm({ product }: { product?: Product }) {
  const router = useRouter();
  const isEditing = Boolean(product);

  const [values, setValues] = useState({
    name: product?.name ?? "",
    description: product?.description ?? "",
    price: product ? String(product.price) : "",
    category: product?.category ?? "",
    stock: product ? String(product.stock) : "0",
    isAvailable: product?.is_available ?? true,
    imageUrl: product?.image_url ?? "",
  });
  const [errors, setErrors] = useState<ProductFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitError(null);

    const formErrors = validateProductForm(values);
    setErrors(formErrors);
    if (Object.keys(formErrors).length > 0) return;

    setSaving(true);
    const supabase = createClient();

    const payload = {
      name: values.name.trim(),
      description: values.description.trim() || null,
      price: Number(values.price),
      category: values.category.trim() || null,
      stock: Number(values.stock),
      is_available: values.isAvailable,
      image_url: values.imageUrl.trim() || null,
    };

    const { error } = isEditing
      ? await supabase.from("products").update(payload).eq("id", product!.id)
      : await supabase.from("products").insert(payload);

    if (error) {
      setSubmitError("Couldn't save this product. Please try again.");
      setSaving(false);
      return;
    }

    // Reset before navigating away — Next can keep this exact form instance
    // around and reuse it if you come back to this edit page shortly after
    // (back button, or opening it again from the products list), and
    // without this it'd still show a stuck, disabled "Saving…" button.
    setSaving(false);
    router.push("/admin/products");
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit} className="flex max-w-xl flex-col gap-5">
      <div className="grid gap-2">
        <Label htmlFor="name">Name</Label>
        <Input
          id="name"
          value={values.name}
          onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
        />
        {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
      </div>

      <div className="grid gap-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          rows={3}
          value={values.description}
          onChange={(e) =>
            setValues((v) => ({ ...v, description: e.target.value }))
          }
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label htmlFor="price">Price (GH₵)</Label>
          <Input
            id="price"
            type="number"
            step="0.01"
            min="0"
            inputMode="decimal"
            value={values.price}
            onChange={(e) => setValues((v) => ({ ...v, price: e.target.value }))}
          />
          {errors.price && <p className="text-sm text-destructive">{errors.price}</p>}
        </div>
        <div className="grid gap-2">
          <Label htmlFor="stock">Stock</Label>
          <Input
            id="stock"
            type="number"
            step="1"
            min="0"
            inputMode="numeric"
            value={values.stock}
            onChange={(e) => setValues((v) => ({ ...v, stock: e.target.value }))}
          />
          {errors.stock && <p className="text-sm text-destructive">{errors.stock}</p>}
        </div>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="category">Category</Label>
        <Input
          id="category"
          placeholder="e.g. Fruit Yogurt"
          value={values.category}
          onChange={(e) => setValues((v) => ({ ...v, category: e.target.value }))}
        />
      </div>

      <ProductImageUpload
        value={values.imageUrl}
        onChange={(url) => setValues((v) => ({ ...v, imageUrl: url }))}
      />

      <div className="flex items-center gap-2">
        <Checkbox
          id="isAvailable"
          checked={values.isAvailable}
          onCheckedChange={(checked) =>
            setValues((v) => ({ ...v, isAvailable: checked === true }))
          }
        />
        <Label htmlFor="isAvailable" className="font-normal">
          Available for purchase
        </Label>
      </div>

      {submitError && <p className="text-sm text-destructive">{submitError}</p>}

      <div className="flex gap-3">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : isEditing ? "Save Changes" : "Add Product"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
