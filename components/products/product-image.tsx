"use client";

import { useEffect, useState } from "react";
import { Milk } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Product photo, or a placeholder if image_url is null. Plain <img> instead
 * of next/image since admins can paste in a photo from anywhere, not just
 * Supabase Storage.
 *
 * Crossfades when `src` changes (picking a different size on the product
 * page) instead of popping instantly — preloads the new image first so the
 * fade-in never starts on something half-loaded or broken.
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
  const [shown, setShown] = useState(src);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (src === shown) return;

    setFading(true);

    if (!src) {
      // Nothing to preload — just fade out to the placeholder.
      const timeout = setTimeout(() => {
        setShown(src);
        setFading(false);
      }, 300);
      return () => clearTimeout(timeout);
    }

    const preload = new window.Image();
    preload.src = src;

    const swapIn = () => {
      setShown(src);
      setFading(false);
    };

    // Wait out the fade-out either way, so a cached image doesn't skip
    // straight past the transition.
    const timeout = setTimeout(swapIn, 300);
    preload.onerror = () => {
      clearTimeout(timeout);
      swapIn();
    };

    return () => {
      clearTimeout(timeout);
      preload.onerror = null;
    };
  }, [src, shown]);

  const fadeClass = cn(
    "transition-opacity duration-300 ease-in-out",
    fading ? "opacity-0" : "opacity-100",
  );

  if (!shown) {
    return (
      <div
        className={cn(
          "flex items-center justify-center bg-gradient-to-br from-primary/10 to-primary/5 text-primary/40",
          fadeClass,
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
      src={shown}
      alt={alt}
      loading="lazy"
      className={cn("object-cover", fadeClass, className)}
    />
  );
}
