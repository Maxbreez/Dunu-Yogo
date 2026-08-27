"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { CartItem } from "@/lib/types";

const STORAGE_KEY = "dunu-yogo-cart";

/** The line being added — a plain product or a specific variant, since
 * price/stock/name all depend on which one was picked. */
export type CartLineInput = {
  productId: string;
  variantId: string | null;
  name: string;
  price: number;
  imageUrl: string | null;
  stock: number;
};

function sameLine(item: CartItem, productId: string, variantId: string | null) {
  return item.productId === productId && item.variantId === variantId;
}

type CartContextValue = {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  /** Adds a line to the cart, or increases its quantity if already present. */
  addItem: (line: CartLineInput, quantity?: number) => void;
  /** Sets a line's quantity directly (clamped to 1..stock). */
  setQuantity: (productId: string, variantId: string | null, quantity: number) => void;
  removeItem: (productId: string, variantId: string | null) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

function readStoredCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    // Corrupted or inaccessible storage shouldn't break the app.
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  // localStorage isn't available during SSR/the first client render, so the
  // cart starts empty and hydrates right after mount.
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setItems(readStoredCart());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore write failures (e.g. private browsing storage limits).
    }
  }, [items, hydrated]);

  const addItem = useCallback((line: CartLineInput, quantity = 1) => {
    setItems((current) => {
      const existing = current.find((item) =>
        sameLine(item, line.productId, line.variantId),
      );
      if (existing) {
        const nextQuantity = Math.min(existing.quantity + quantity, line.stock);
        return current.map((item) =>
          sameLine(item, line.productId, line.variantId)
            ? { ...item, quantity: nextQuantity, stock: line.stock }
            : item,
        );
      }
      return [
        ...current,
        {
          productId: line.productId,
          variantId: line.variantId,
          name: line.name,
          price: line.price,
          imageUrl: line.imageUrl,
          quantity: Math.min(Math.max(quantity, 1), line.stock),
          stock: line.stock,
        },
      ];
    });
  }, []);

  const setQuantity = useCallback(
    (productId: string, variantId: string | null, quantity: number) => {
      setItems((current) =>
        current.map((item) =>
          sameLine(item, productId, variantId)
            ? { ...item, quantity: Math.min(Math.max(quantity, 1), item.stock) }
            : item,
        ),
      );
    },
    [],
  );

  const removeItem = useCallback((productId: string, variantId: string | null) => {
    setItems((current) =>
      current.filter((item) => !sameLine(item, productId, variantId)),
    );
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const { itemCount, subtotal } = useMemo(
    () => ({
      itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
      subtotal: items.reduce((sum, item) => sum + item.quantity * item.price, 0),
    }),
    [items],
  );

  const value = useMemo(
    () => ({ items, itemCount, subtotal, addItem, setQuantity, removeItem, clear }),
    [items, itemCount, subtotal, addItem, setQuantity, removeItem, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
