import Image from "next/image";
import Link from "next/link";
import { MiniCar } from "@/components/motion/MiniCar";
import { ArrowRightIcon } from "@/components/shop/icons";
import type { Brand } from "@/lib/brands";

export type BrandTile = { brand: Brand; count: number; image: string };

// Full rows only on large screens: 8 or 4 tiles, or every tile when there are fewer than 4.
const COLS = { 2: "lg:grid-cols-2", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4" } as const;

// "Mua theo hãng": one photo tile per brand, linking to the catalog filtered by that brand.
export function BrandTiles({ eyebrow, tiles }: { eyebrow: string; tiles: BrandTile[] }) {
  const shown = tiles.length >= 8 ? tiles.slice(0, 8) : tiles.length >= 4 ? tiles.slice(0, 4) : tiles;
  const cols = COLS[Math.min(shown.length, 4) as keyof typeof COLS];

  return (
    <section className="mx-auto flex w-full max-w-page flex-col gap-10 px-4 pt-28 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div data-reveal className="flex flex-col gap-3">
          <span className="text-[13px] tracking-[0.14em] text-accent tabular-nums">{eyebrow}</span>
          <h2 className="text-[clamp(32px,4.4vw,56px)] leading-[1.05] font-extralight tracking-tight">
            Mua theo
            <br />
            hãng xe
          </h2>
        </div>
        <Link
          data-reveal
          style={{ "--i": 1 } as React.CSSProperties}
          href="/products"
          className="inline-flex items-center gap-2.5 text-[13px] tracking-[0.12em] underline-offset-8 hover:underline"
        >
          TẤT CẢ SẢN PHẨM <ArrowRightIcon size={16} />
        </Link>
      </div>
      <ul className={`grid grid-cols-2 gap-3 sm:gap-4 ${cols}`}>
        {shown.map((t, i) => (
          <li key={t.brand} data-reveal style={{ "--i": i % 4 } as React.CSSProperties}>
            <Link
              href={`/products?brand=${encodeURIComponent(t.brand)}`}
              className="group/tile relative block aspect-square overflow-hidden bg-[#161616] text-white hover:text-white sm:aspect-4/3"
            >
              {t.image ? (
                <Image
                  src={t.image}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 25vw, 50vw"
                  className="object-cover transition-transform duration-1100 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/tile:scale-[1.07]"
                />
              ) : (
                // No photo yet: a faint car silhouette that drives forward a little on hover.
                <span className="car-still absolute inset-x-[18%] top-[30%] text-[#2c2c2c] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/tile:translate-x-3">
                  <MiniCar className="block w-full" />
                </span>
              )}
              {/* Darkens the lower half so the name reads on any photo; deepens on hover. */}
              <span className="absolute inset-0 bg-linear-to-t from-black/75 via-black/20 to-transparent transition-opacity duration-500 group-hover/tile:opacity-90" />
              <span className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 sm:inset-x-5 sm:bottom-5">
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="text-tag tracking-eyebrow text-white/70 tabular-nums">{t.count} MẪU</span>
                  <span className="text-lg leading-tight font-light sm:text-2xl">{t.brand}</span>
                </span>
                <span className="hidden size-9 shrink-0 -translate-x-2 place-items-center rounded-full bg-white text-ink opacity-0 transition-[translate,opacity] duration-500 group-hover/tile:translate-x-0 group-hover/tile:opacity-100 sm:grid">
                  <ArrowRightIcon size={16} />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
