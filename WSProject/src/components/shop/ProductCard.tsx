import Image from "next/image";
import Link from "next/link";
import { formatVnd } from "@/lib/format";
import { etaShort } from "@/lib/preorder";
import { productHref } from "@/lib/slug";
import { CONDITION_LABELS, type ProductDTO } from "@/lib/schemas/product";
import { ArrowRightIcon } from "./icons";
import { QuickAdd } from "./QuickAdd";
import { SpecPlate } from "./SpecPlate";

// "PRE-ORDER · Q2/2027" (or "HẾT SUẤT" once the pre-order places are gone).
export function PreorderBadge({ product, className = "" }: { product: Pick<ProductDTO, "inStock" | "preorderEta">; className?: string }) {
  const eta = etaShort(product.preorderEta);
  return (
    <span className={`border border-ink bg-surface px-2 py-0.5 text-tag tracking-eyebrow text-ink sm:px-2.5 sm:py-1 ${className}`}>
      {!product.inStock ? "PRE-ORDER · HẾT SUẤT" : `PRE-ORDER${eta ? ` · ${eta}` : ""}`}
    </span>
  );
}

export function RarityBadge({ rarity }: { rarity: ProductDTO["rarity"] }) {
  if (rarity === "normal") return null;
  return (
    <span
      className={`px-2 py-0.5 text-tag tracking-eyebrow text-white sm:px-2.5 sm:py-1 ${rarity === "chase" ? "bg-accent" : "bg-ink"}`}
    >
      {rarity === "chase" ? "CHASE" : "LIMITED"}
    </span>
  );
}

// Hover lifts the card onto a white sheet with a soft shadow, zooms the picture, slides up a
// "XEM CHI TIẾT" bar and shows a quick-add button. The padding is cancelled by the negative margin
// (and fits inside the grid gap) so cards line up as if there were none.
// `index` staggers the scroll-in animation within a row.
export function ProductCard({ product, sizes, index = 0 }: { product: ProductDTO; sizes: string; index?: number }) {
  const [cover, second] = product.images;
  // Arrived and sold out ("nhận order" via chat), as opposed to a pre-order with no places left.
  const soldOut = !product.inStock && !product.isPreorder;
  return (
    <div
      data-card
      data-reveal
      style={{ "--i": index % 4 } as React.CSSProperties}
      className="group/card relative -m-2 p-2 transition-[translate,background-color,box-shadow] duration-450 ease-[cubic-bezier(0.16,1,0.3,1)] hover:z-10 hover:-translate-y-1.5 hover:bg-surface hover:shadow-[0_22px_44px_rgba(18,18,18,0.10)] focus-within:bg-surface motion-reduce:hover:translate-y-0 sm:-m-3 sm:p-3"
    >
      <Link href={productHref(product)} className="flex flex-col gap-4">
        <div data-fly-source className="relative aspect-4/3 overflow-hidden bg-placeholder">
          {cover ? (
            <Image
              src={cover}
              alt={product.name}
              fill
              sizes={sizes}
              className="object-cover transition-transform duration-1100 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/card:scale-[1.07]"
            />
          ) : (
            <SpecPlate code={product.code} brand={product.brand} />
          )}
          {/* Second photo fades in on hover. display:none until then, so the lazy image is only
              downloaded by visitors who hover (never on touch screens). */}
          {second && (
            <div className="absolute inset-0 hidden opacity-0 transition-[display,opacity] transition-discrete duration-500 group-hover/card:block group-hover/card:opacity-100 starting:group-hover/card:opacity-0 motion-reduce:transition-none">
              <Image
                src={second}
                alt=""
                fill
                sizes={sizes}
                className="object-cover transition-transform duration-1100 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/card:scale-[1.07]"
              />
            </div>
          )}
          {/* Badges stacked top left (the bottom of a photo-less card holds the model code). Phone cards
              are too short for two badges, so there "Hết hàng" moves next to the price instead. */}
          <div className="absolute top-2.5 left-2.5 flex flex-col items-start gap-1.5 sm:top-3 sm:left-3">
            <RarityBadge rarity={product.rarity} />
            {product.isPreorder && <PreorderBadge product={product} className="hidden sm:inline-block" />}
            {soldOut && (
              <span className="hidden bg-surface px-2.5 py-1 text-tag tracking-eyebrow text-ink sm:inline-block">HẾT HÀNG</span>
            )}
          </div>
          <span className="absolute inset-x-0 bottom-0 flex translate-y-full items-center justify-between bg-ink/85 py-3.5 pr-16 pl-4 text-label tracking-eyebrow text-white backdrop-blur-sm transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/card:translate-y-0">
            XEM CHI TIẾT <ArrowRightIcon size={16} />
          </span>
        </div>
        {/* Explicit ink: the global red link hover would otherwise tint the text. */}
        <div className="flex flex-col gap-1.5 text-ink">
          <span className="truncate text-label tracking-[0.14em] text-muted">
            <span className="text-ink">{product.brand.toUpperCase()}</span> · {product.code}
          </span>
          <span className="text-[15px] leading-snug font-medium">{product.name}</span>
          {/* "New" is the norm, so only Lướt / Used are called out. */}
          <span className="flex flex-wrap items-baseline gap-x-2 text-sm tabular-nums">
            <span>
              {product.maxPrice > product.price && <span className="text-muted">từ </span>}
              {formatVnd(product.price)}
            </span>
            {product.condition !== "new" && (
              <span className="border border-line px-1.5 text-tag tracking-eyebrow text-muted">
                {CONDITION_LABELS[product.condition].toUpperCase()}
              </span>
            )}
            {soldOut && <span className="text-label text-accent sm:hidden">Hết hàng</span>}
            {product.isPreorder && (
              <span className="text-label text-ink sm:hidden">
                Pre-order{etaShort(product.preorderEta) ? ` · ${etaShort(product.preorderEta)}` : ""}
              </span>
            )}
          </span>
        </div>
      </Link>
      {product.variants.length === 1 && product.inStock && (
        // Outside the link (a button can't sit in an <a>), overlaid on the picture box.
        <div className="pointer-events-none absolute inset-x-2 top-2 aspect-4/3 sm:inset-x-3 sm:top-3">
          <QuickAdd productId={product.id} pack={product.variants[0].kind} stock={product.variants[0].stock} name={product.name} preorder={product.isPreorder} />
        </div>
      )}
    </div>
  );
}
