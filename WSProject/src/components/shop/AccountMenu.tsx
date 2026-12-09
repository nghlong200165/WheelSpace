"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { logoutCustomerAction } from "@/server/actions/account";
import { UserIcon } from "./icons";

const ITEMS = [
  { href: "/account", label: "Tài khoản" },
  { href: "/account#orders", label: "Đơn hàng" },
  { href: "/account#wishlist", label: "Yêu thích" },
];

// Header menu for a signed-in customer. Closes on outside click, Escape or picking an item.
export function AccountMenu({ name, firstName }: { name: string; firstName: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="account-menu"
        aria-label={`Tài khoản của ${name}`}
        className="flex cursor-pointer items-center gap-2 p-3 text-[13px] sm:px-0 sm:py-3"
      >
        <UserIcon />
        <span className="sr-only !whitespace-nowrap sm:not-sr-only sm:max-w-24 sm:truncate lg:sr-only xl:not-sr-only">{firstName}</span>
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`hidden transition-transform sm:block ${open ? "rotate-180" : ""}`}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open && (
        <div id="account-menu" className="absolute top-full right-0 z-50 flex w-52 flex-col border border-line bg-surface py-2 shadow-[0_12px_32px_rgba(0,0,0,0.08)]">
          <span className="truncate px-4 pt-1 pb-2 text-xs text-muted">{name}</span>
          {ITEMS.map((item) => (
            <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className="px-4 py-2.5 text-sm hover:bg-ground">
              {item.label}
            </Link>
          ))}
          <form action={logoutCustomerAction} className="mt-1 border-t border-line pt-1">
            <button type="submit" className="w-full cursor-pointer px-4 py-2.5 text-left text-sm hover:bg-ground">
              Đăng xuất
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
