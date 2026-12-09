"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { NAV_LINKS, brandHref, type NavBrand } from "@/lib/nav";
import { ChevronDownIcon } from "./icons";

const link = "flex shrink-0 items-center gap-1.5 py-2 uppercase";

// Desktop menu (lg and up) with a red underline that slides to whichever item the pointer is on,
// and a "Hãng xe" panel listing every brand in stock. Phones and tablets use MobileMenu.
export function MainNav({ brands }: { brands: NavBrand[] }) {
  const [ink, setInk] = useState({ left: 0, width: 0 });
  const [visible, setVisible] = useState(false);
  const [brandsOpen, setBrandsOpen] = useState(false);
  const brandsRef = useRef<HTMLDivElement>(null);

  const follow = (e: MouseEvent<HTMLElement>) => {
    setInk({ left: e.currentTarget.offsetLeft, width: e.currentTarget.offsetWidth });
    setVisible(true);
  };

  useEffect(() => {
    if (!brandsOpen) return;
    const onPointer = (e: PointerEvent) => {
      if (!brandsRef.current?.contains(e.target as Node)) setBrandsOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setBrandsOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [brandsOpen]);

  const [products, ...rest] = NAV_LINKS;

  return (
    <nav
      aria-label="Điều hướng chính"
      onMouseLeave={() => setVisible(false)}
      className="relative hidden items-center gap-x-6 text-xs tracking-eyebrow whitespace-nowrap lg:flex 2xl:gap-x-8"
    >
      <Link href={products.href} onMouseEnter={follow} className={link}>
        {products.label}
      </Link>

      {brands.length > 0 && (
        <div
          ref={brandsRef}
          onMouseEnter={(e) => {
            follow(e);
            setBrandsOpen(true);
          }}
          onMouseLeave={() => setBrandsOpen(false)}
          className="relative"
        >
          <button
            type="button"
            onClick={() => setBrandsOpen((o) => !o)}
            aria-expanded={brandsOpen}
            aria-controls="brands-menu"
            className={`${link} cursor-pointer tracking-eyebrow`}
          >
            HÃNG XE
            <span className={`transition-transform duration-300 ${brandsOpen ? "rotate-180" : ""}`}>
              <ChevronDownIcon size={12} />
            </span>
          </button>
          {brandsOpen && (
            // Padding, not margin, above the panel: the pointer crosses it without leaving the menu.
            <div id="brands-menu" className="absolute top-full -left-7 z-50 pt-4">
              <div className="flex w-150 flex-col gap-5 border border-line bg-surface p-7 tracking-normal whitespace-normal shadow-[0_16px_40px_rgba(18,18,18,0.08)]">
                <span className="text-label tracking-eyebrow text-muted">MUA THEO HÃNG</span>
                <ul className="grid grid-cols-3 gap-x-8 gap-y-1">
                  {brands.map(({ brand, count }) => (
                    <li key={brand}>
                      <Link
                        href={brandHref(brand)}
                        onClick={() => setBrandsOpen(false)}
                        className="flex items-baseline justify-between gap-3 py-1.5 text-sm"
                      >
                        {brand}
                        <span className="text-xs text-muted tabular-nums">{count}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link
                  href={products.href}
                  onClick={() => setBrandsOpen(false)}
                  className="self-start border-t border-line pt-4 text-[13px] underline underline-offset-3"
                >
                  Xem tất cả sản phẩm →
                </Link>
              </div>
            </div>
          )}
        </div>
      )}

      {rest.map((l) => (
        // Between lg and xl the bar has no room for "Giới thiệu"; it stays in the footer there.
        <Link key={l.href} href={l.href} onMouseEnter={follow} className={l.href === "/about" ? `${link} hidden xl:flex` : link}>
          {l.label}
        </Link>
      ))}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 h-0.5 bg-accent transition-[left,width,opacity] duration-450 ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={{ left: ink.left, width: ink.width, opacity: visible ? 1 : 0 }}
      />
    </nav>
  );
}
