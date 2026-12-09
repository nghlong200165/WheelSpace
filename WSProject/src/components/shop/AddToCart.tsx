"use client";

import Link from "next/link";
import { useState } from "react";
import { MAX_QUANTITY, addToCart, useCart } from "@/lib/cart";
import { flyToCart } from "@/lib/fly-to-cart";
import { QuantityInput } from "./QuantityInput";

// Quantity picker + "Thêm vào giỏ" (or "Đặt trước" for a pre-order). No stock count to respect
// (decision 2026-12-09): the only cap is the cart's MAX_QUANTITY per model.
export function AddToCart({ productId, preorder = false }: { productId: string; preorder?: boolean }) {
  const inCart = useCart().find((l) => l.productId === productId)?.quantity ?? 0;
  const room = Math.max(MAX_QUANTITY - inCart, 0);
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const qty = Math.min(quantity, Math.max(room, 1));
  const limitText = `Mỗi mẫu đặt tối đa ${MAX_QUANTITY} chiếc một lần. Cần nhiều hơn, hãy nhắn shop.`;

  function add() {
    if (room === 0) {
      setWarning(limitText);
      return;
    }
    const added = addToCart(productId, qty);
    flyToCart(document.querySelector("[data-gallery-main]"));
    setMessage(`Đã thêm ${added} sản phẩm vào giỏ${preorder ? " (pre-order)" : ""}.`);
    setWarning(null);
    setQuantity(1);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-stretch gap-3">
        <QuantityInput
          value={qty}
          max={Math.max(room, 1)}
          onChange={(n) => {
            setQuantity(n);
            setWarning(null);
            setMessage(null);
          }}
          onExceed={() => setWarning(limitText)}
        />
        <button
          type="button"
          onClick={add}
          className="btn-sweep min-h-13 flex-[1_1_200px] cursor-pointer bg-ink px-6 text-[13px] tracking-[0.12em] text-white"
        >
          {preorder ? "ĐẶT TRƯỚC" : "THÊM VÀO GIỎ"}
        </button>
      </div>
      {warning && (
        <p role="alert" className="text-[13px] text-warning">
          {warning}
        </p>
      )}
      {inCart > 0 && (
        <span className="text-[13px] text-muted">
          Trong giỏ: {inCart} chiếc ·{" "}
          <Link href="/cart" className="text-ink underline">
            Xem giỏ hàng
          </Link>
        </span>
      )}
      {message && (
        <p role="status" className="text-[13px] text-success">
          {message}
        </p>
      )}
    </div>
  );
}
