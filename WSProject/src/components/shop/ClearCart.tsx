"use client";

import { useEffect } from "react";
import { clearCart } from "@/lib/cart";

// Rendered on the "order placed" page: the ordered items leave the browser cart.
export function ClearCart() {
  useEffect(() => clearCart(), []);
  return null;
}
