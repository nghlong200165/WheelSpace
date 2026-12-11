"use client";

import { useSyncExternalStore } from "react";
import { PACKAGINGS, type Packaging } from "@/lib/schemas/product";

// Guest-friendly cart kept in localStorage (decision: no server cart). It only stores ids and
// quantities; prices and availability are always re-read from the server at checkout.

// One line per model and packaging version (Box / Card, decision 2026-12-09).
export type CartLine = { productId: string; pack: Packaging; quantity: number };

const isLine = (l: CartLine, productId: string, pack: Packaging) => l.productId === productId && l.pack === pack;

const STORAGE_KEY = "ws_cart_v1";
export const MAX_QUANTITY = 99;
const EMPTY: CartLine[] = [];

let cache: CartLine[] | null = null;
const listeners = new Set<() => void>();

function read(): CartLine[] {
  if (cache) return cache;
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    // Lines saved before versions have no `pack`: they were the Box version.
    cache = Array.isArray(parsed)
      ? parsed
          .filter((l) => typeof l?.productId === "string" && Number.isInteger(l?.quantity) && l.quantity > 0)
          .map((l) => ({ productId: l.productId, quantity: l.quantity, pack: PACKAGINGS.includes(l.pack) ? l.pack : "box" }))
      : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(lines: CartLine[]) {
  cache = lines;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  } catch {
    // Private mode / storage full: the cart still works for this page view.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Keep tabs in sync.
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useCart(): CartLine[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function useCartCount(): number {
  return useCart().reduce((sum, l) => sum + l.quantity, 0);
}

// Adds up to `maxQuantity` (the version's stock); returns how many were actually added.
export function addToCart(productId: string, pack: Packaging, quantity: number, maxQuantity: number): number {
  const lines = read();
  const current = lines.find((l) => isLine(l, productId, pack))?.quantity ?? 0;
  const next = Math.min(current + quantity, maxQuantity, MAX_QUANTITY);
  const added = Math.max(next - current, 0);
  if (added > 0) {
    write(
      current > 0
        ? lines.map((l) => (isLine(l, productId, pack) ? { ...l, quantity: next } : l))
        : [...lines, { productId, pack, quantity: next }],
    );
  }
  return added;
}

export function setCartQuantity(productId: string, pack: Packaging, quantity: number) {
  const lines = read();
  write(
    quantity > 0
      ? lines.map((l) => (isLine(l, productId, pack) ? { ...l, quantity: Math.min(quantity, MAX_QUANTITY) } : l))
      : lines.filter((l) => !isLine(l, productId, pack)),
  );
}

export function clearCart() {
  write([]);
}
