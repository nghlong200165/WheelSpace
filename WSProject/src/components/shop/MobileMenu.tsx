"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Logo } from "@/components/ui/Logo";
import type { ContactLink } from "@/lib/contact-links";
import { NAV_LINKS, brandHref, type NavBrand } from "@/lib/nav";
import { ChevronDownIcon, CloseIcon, MenuIcon } from "./icons";

type Props = {
  brands: NavBrand[];
  policies: { href: string; label: string }[];
  contacts: ContactLink[];
};

// Phones and tablets (below lg): the ☰ button opens a drawer from the left with the whole menu,
// the brands, the policies and the ways to message the shop.
export function MobileMenu({ brands, policies, contacts }: Props) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Mở menu"
        aria-expanded={open}
        aria-controls="mobile-menu"
        className="-ml-2.5 flex cursor-pointer p-2.5 lg:hidden"
      >
        <MenuIcon size={22} />
      </button>
      {/* Portal: the sticky header's backdrop blur would otherwise trap the fixed drawer inside it. */}
      {open && createPortal(<Drawer brands={brands} policies={policies} contacts={contacts} onClose={close} />, document.body)}
    </>
  );
}

function Drawer({ brands, policies, contacts, onClose }: Props & { onClose: () => void }) {
  const pathname = usePathname();
  const [brandsOpen, setBrandsOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const row = (active: boolean) =>
    `flex min-h-13 items-center px-5 text-[15px] ${active ? "bg-ink text-white hover:text-white" : ""}`;

  return (
    <div className="fixed inset-0 z-60 lg:hidden">
      <button
        type="button"
        aria-label="Đóng menu"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-ink/45 transition-opacity duration-300 starting:opacity-0"
      />
      <div
        id="mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className="absolute inset-y-0 left-0 flex w-[86vw] max-w-sm flex-col overflow-y-auto bg-surface transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] starting:-translate-x-full"
      >
        <div className="flex items-center justify-between px-5 py-4">
          <Link href="/" onClick={onClose} aria-label="WheelSpace, về trang chủ" className="text-[15px]">
            <Logo size={20} />
          </Link>
          <button type="button" onClick={onClose} aria-label="Đóng menu" autoFocus className="-mr-3 flex cursor-pointer p-3">
            <CloseIcon size={22} />
          </button>
        </div>

        <nav aria-label="Menu" className="flex flex-col px-3">
          <Link href="/" onClick={onClose} className={row(pathname === "/")}>
            Trang chủ
          </Link>
          <Link href={NAV_LINKS[0].href} onClick={onClose} className={row(pathname === "/products")}>
            {NAV_LINKS[0].label}
          </Link>
          {brands.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setBrandsOpen((o) => !o)}
                aria-expanded={brandsOpen}
                aria-controls="mobile-brands"
                className={`${row(false)} cursor-pointer justify-between`}
              >
                Hãng xe
                <span className={`transition-transform duration-300 ${brandsOpen ? "rotate-180" : ""}`}>
                  <ChevronDownIcon size={16} />
                </span>
              </button>
              {brandsOpen && (
                <ul id="mobile-brands" className="mx-5 mb-2 grid grid-cols-2 gap-x-6 border-l border-line pl-4">
                  {brands.map(({ brand, count }) => (
                    <li key={brand}>
                      <Link href={brandHref(brand)} onClick={onClose} className="flex items-baseline justify-between gap-2 py-2 text-sm">
                        {brand}
                        <span className="text-xs text-muted tabular-nums">{count}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
          {NAV_LINKS.slice(1).map((l) => (
            <Link key={l.href} href={l.href} onClick={onClose} className={row(!l.href.includes("?") && pathname === l.href)}>
              {l.href === "/about" ? "Giới thiệu shop" : l.label}
            </Link>
          ))}
        </nav>

        <div className="mt-6 flex flex-col gap-8 border-t border-line px-8 pt-8 pb-10 text-sm text-muted">
          <div className="flex flex-col gap-3">
            <span className="text-label tracking-eyebrow text-ink">CHÍNH SÁCH</span>
            {policies.map((p) => (
              <Link key={p.href} href={p.href} onClick={onClose}>
                {p.label}
              </Link>
            ))}
          </div>
          {contacts.length > 0 && (
            <div className="flex flex-col gap-3">
              <span className="text-label tracking-eyebrow text-ink">NHẮN SHOP</span>
              {contacts.map((c) => (
                <a key={c.href} href={c.href} {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                  {c.label}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
