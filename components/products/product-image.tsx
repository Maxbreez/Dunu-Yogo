import { Milk } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Product photo, or a placeholder if image_url is null. Plain <img> instead
 * of next/image since admins can paste in a photo from anywhere, not just
 * Supabase Storage.
 */
export function ProductImage({
  src,
  alt,
  className,
}: {
  src: string | null;
  alt: string;
  className?: string;
}) {
  if (!src) {
    return (
      <div
        className={cn(
          "flex items-center justify-center bg-gradient-to-br from-primary/10 to-primary/5 text-primary/40",
          className,
        )}
        role="img"
        aria-label={alt}
      >
        <Milk className="size-10" />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className={cn("object-cover", className)}
    />
  );
}
