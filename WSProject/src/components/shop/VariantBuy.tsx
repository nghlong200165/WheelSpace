"use client";

import { useState, type ReactNode } from "react";
import { formatVnd } from "@/lib/format";
import { PACKAGING_HINTS, PACKAGING_LABELS, type Variant } from "@/lib/schemas/product";
import { AddToCart } from "./AddToCart";

// Product page buy box: picks the packaging version (Box / Card) when there are two, then shows its
// stock and the add-to-cart for it, or `soldOut` (the "nhắn shop" box) when that version has none.
// Starts on the first version in stock.
export function VariantBuy({
  productId,
  variants,
  preorder,
  soldOut,
}: {
  productId: string;
  variants: Variant[];
  preorder: boolean;
  soldOut: ReactNode;
}) {
  const [pack, setPack] = useState((variants.find((v) => v.inStock) ?? variants[0]).kind);
  const selected = variants.find((v) => v.kind === pack) ?? variants[0];

  return (
    <div className="flex flex-col gap-5">
      {variants.length > 1 && (
        <fieldset className="flex flex-col gap-2.5">
          <legend className="pb-2.5 text-label tracking-eyebrow text-muted">PHIÊN BẢN</legend>
          <div className="grid grid-cols-2 gap-2.5">
            {variants.map((v) => {
              const on = v.kind === pack;
              return (
                <button
                  key={v.kind}
                  type="button"
                  onClick={() => setPack(v.kind)}
                  aria-pressed={on}
                  className={`flex cursor-pointer flex-col items-start gap-0.5 border px-4 py-3 text-left transition-colors ${
                    on ? "border-ink bg-surface outline-1 outline-ink" : "border-line bg-surface hover:border-ink"
                  }`}
                >
                  <span className="flex w-full items-baseline justify-between gap-2">
                    <span className="text-[13px] font-medium tracking-[0.12em]">{PACKAGING_LABELS[v.kind].toUpperCase()}</span>
                    <span className="text-sm tabular-nums">{formatVnd(v.price)}</span>
                  </span>
                  <span className={`text-xs ${v.inStock ? "text-muted" : "text-accent"}`}>
                    {PACKAGING_HINTS[v.kind]}
                    {!v.inStock && (preorder ? " · hết suất" : " · hết hàng")}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>
      )}
      {selected.inStock ? (
        <>
          <span className="text-[13px] text-success">
            {preorder
              ? `● Còn ${selected.stock} suất đặt trước`
              : `● Còn ${selected.stock} chiếc${selected.stock === 1 ? " (chiếc cuối cùng)" : ""}`}
            {variants.length > 1 && ` · bản ${PACKAGING_LABELS[selected.kind]}`}
          </span>
          {/* Keyed by version: switching resets the quantity and messages. */}
          <AddToCart key={selected.kind} productId={productId} pack={selected.kind} stock={selected.stock} preorder={preorder} />
        </>
      ) : (
        soldOut
      )}
    </div>
  );
}
