"use client";

import Link from "next/link";
import { useState } from "react";

const LINKS = [
  { href: "/products", label: "SẢN PHẨM" },
  { href: "/products?rarity=rare", label: "CHASE & LIMITED" },
  { href: "/order-lookup", label: "TRA CỨU ĐƠN" },
];

// Main menu with a red underline that slides to whichever link the pointer is on.
export function MainNav() {
  const [ink, setInk] = useState({ left: 0, width: 0 });
  const [visible, setVisible] = useState(false);

  return (
    <nav
      aria-label="Điều hướng chính"
      onMouseLeave={() => setVisible(false)}
      // Phones: one row that scrolls sideways if it doesn't fit, edge to edge (no scrollbar).
      className="relative order-3 -mx-4 flex w-[calc(100%+2rem)] gap-x-5 overflow-x-auto px-4 text-xs tracking-eyebrow whitespace-nowrap [scrollbar-width:none] sm:order-none sm:mx-0 sm:w-auto sm:gap-x-8 sm:overflow-visible sm:px-0"
    >
      {LINKS.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          onMouseEnter={(e) => {
            setInk({ left: e.currentTarget.offsetLeft, width: e.currentTarget.offsetWidth });
            setVisible(true);
          }}
          className="shrink-0 py-3 sm:py-2"
        >
          {link.label}
        </Link>
      ))}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0.5 hidden h-0.5 bg-accent transition-[left,width,opacity] duration-450 ease-[cubic-bezier(0.16,1,0.3,1)] sm:block"
        style={{ left: ink.left, width: ink.width, opacity: visible ? 1 : 0 }}
      />
    </nav>
  );
}
