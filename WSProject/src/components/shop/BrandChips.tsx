"use client";

import Link from "next/link";
import { useState } from "react";
import { BRANDS, type Brand } from "@/lib/brands";
import { catalogHref, type CatalogFilter } from "@/lib/schemas/catalog";
import { ChevronDownIcon } from "./icons";

const ease = "ease-[cubic-bezier(0.16,1,0.3,1)]";

// Brand filter above the product grid. Brands with matching models come first, most models first;
// the rest (no models right now) wait behind "Xem thêm N hãng" and stay clickable once shown
// (they open the empty result with the "nhắn để order" note). Several brands can be selected;
// each click applies at once. Same language as the header menu: a red line draws under a name on
// hover and stays under the selected ones; once something is selected the other names fade back.
export function BrandChips({ filter, counts }: { filter: CatalogFilter; counts: Record<string, number> }) {
  const [showAll, setShowAll] = useState(false);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const selected = new Set<Brand>(filter.brands);
  const count = (b: Brand) => counts[b] ?? 0;
  const main = BRANDS.filter((b) => count(b) > 0 || selected.has(b)).sort((a, b) => count(b) - count(a));
  // "Khác" is only a fallback group: never listed when empty.
  const more = BRANDS.filter((b) => b !== "Khác" && !main.includes(b));
  const shown = showAll ? [...main, ...more] : main;
  const anySelected = selected.size > 0;

  const toggle = (brand: Brand) =>
    catalogHref(filter, {
      brands: selected.has(brand) ? filter.brands.filter((b) => b !== brand) : [...filter.brands, brand],
      page: 1,
    });

  return (
    <nav aria-label="Lọc theo hãng xe" className="flex flex-col gap-1 sm:gap-2">
      <span className="text-label tracking-eyebrow text-muted">HÃNG XE</span>
      {/* Phones: one row edge to edge, scrolling sideways, its right edge fading out. Wider screens: wraps, every brand in view. */}
      <ul className="-mx-4 flex snap-x scroll-px-4 gap-x-7 overflow-x-auto border-b border-line px-4 [scrollbar-width:none] [mask-image:linear-gradient(to_right,black_calc(100%-40px),transparent)] sm:mx-0 sm:flex-wrap sm:gap-x-9 sm:overflow-visible sm:px-0 sm:[mask-image:none]">
        <li className="brand-tile shrink-0 snap-start" style={{ "--i": 0 } as React.CSSProperties}>
          <Item href={catalogHref(filter, { brands: [], page: 1 })} label="MỌI HÃNG" count={total} on={!anySelected} dim={anySelected} />
        </li>
        {shown.map((brand, i) => (
          // Revealed brands rise in one after another from the button.
          <li
            key={brand}
            className="brand-tile shrink-0 snap-start"
            style={{ "--i": i < main.length ? Math.min(i + 1, 12) : Math.min(i - main.length, 14) } as React.CSSProperties}
          >
            <Item
              href={toggle(brand)}
              label={brand.toUpperCase()}
              count={counts[brand] ?? 0}
              on={selected.has(brand)}
              dim={anySelected && !selected.has(brand)}
              empty={!counts[brand] && !selected.has(brand)}
              removable
              ariaLabel={`${brand}, ${counts[brand] ?? 0} mẫu${selected.has(brand) ? ", đang chọn, bấm để bỏ" : ""}`}
            />
          </li>
        ))}
        {more.length > 0 && (
          <li className="shrink-0 snap-start">
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              aria-expanded={showAll}
              className="group/more flex cursor-pointer items-center gap-1.5 py-3.5 text-xs tracking-eyebrow whitespace-nowrap text-muted transition-colors duration-300 hover:text-accent"
            >
              {showAll ? "THU GỌN" : `XEM THÊM ${more.length} HÃNG`}
              <span className={`transition-transform duration-300 ${ease} ${showAll ? "rotate-180" : "group-hover/more:translate-y-0.5"}`}>
                <ChevronDownIcon size={12} />
              </span>
            </button>
          </li>
        )}
      </ul>
    </nav>
  );
}

function Item({
  href,
  label,
  count,
  on,
  dim,
  empty = false,
  removable = false,
  ariaLabel,
}: {
  href: string;
  label: string;
  count: number;
  on: boolean;
  dim: boolean;
  // No models right now: lightest, still clickable (opens the empty result).
  empty?: boolean;
  removable?: boolean;
  ariaLabel?: string;
}) {
  return (
    <Link
      href={href}
      scroll={false}
      // A link, not a toggle button: aria-current marks the selected brands.
      aria-current={on ? "true" : undefined}
      aria-label={ariaLabel}
      className={`group/brand relative flex items-start gap-1 py-3.5 text-xs tracking-eyebrow whitespace-nowrap transition-colors duration-300 hover:text-ink ${on ? "text-ink" : empty ? "text-ink/35" : dim ? "text-muted" : "text-ink"}`}
    >
      <span className={on ? "font-medium" : ""}>{label}</span>
      <sup className="top-0 text-[10px] tracking-normal text-muted tabular-nums">{count}</sup>
      {on && removable && (
        <span aria-hidden="true" className={`ml-0.5 text-[13px] leading-none text-accent transition-transform duration-300 ${ease} starting:scale-0`}>
          ×
        </span>
      )}
      {/* Sits on the row's bottom border: drawn from the left on hover, kept while selected. */}
      <span
        aria-hidden="true"
        className={`absolute inset-x-0 -bottom-px h-0.5 origin-left bg-accent transition-transform duration-500 ${ease} ${on ? "scale-x-100" : "scale-x-0 group-hover/brand:scale-x-100"}`}
      />
    </Link>
  );
}
