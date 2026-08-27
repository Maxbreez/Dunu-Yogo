"use client";

import { useRef, useState } from "react";
import { Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { validateReceiptFile } from "@/lib/checkout/validation";
import { cn } from "@/lib/utils";

export function ReceiptUpload({
  file,
  onChange,
  error,
}: {
  file: File | null;
  onChange: (file: File | null, error: string | null) => void;
  error?: string | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const handleFile = (selected: File | null) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);

    if (!selected) {
      setPreviewUrl(null);
      onChange(null, null);
      return;
    }

    const validationError = validateReceiptFile(selected);
    setPreviewUrl(validationError ? null : URL.createObjectURL(selected));
    onChange(validationError ? null : selected, validationError);
  };

  const clear = () => {
    handleFile(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(event) => handleFile(event.target.files?.[0] ?? null)}
      />

      {file && previewUrl ? (
        <div className="flex items-center gap-3 rounded-lg border p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="Payment receipt preview"
            className="h-16 w-16 rounded-md object-cover"
          />
          <div className="flex-1 truncate text-sm">
            <p className="truncate font-medium">{file.name}</p>
            <p className="text-muted-foreground">
              {(file.size / 1024 / 1024).toFixed(1)} MB
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11 shrink-0"
            onClick={clear}
            aria-label="Remove receipt"
          >
            <X className="size-4" />
          </Button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={cn(
            "flex w-full flex-col items-center gap-2 rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground hover:border-primary hover:text-primary",
            error && "border-destructive/50 text-destructive",
          )}
        >
          <Upload className="size-6" />
          Tap to upload your payment screenshot
          <span className="text-xs">JPG, PNG or WebP, up to 6MB</span>
        </button>
      )}

      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
    </div>
  );
}
