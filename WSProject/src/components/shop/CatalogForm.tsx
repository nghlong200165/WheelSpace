"use client";

import Form from "next/form";
import { createContext, useContext, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";

// true while the visitor has changed filters that are not applied yet.
const DirtyContext = createContext(false);
// Phones: whether the filter panel is open (toggled from the toolbar above the results).
const OpenContext = createContext<{ open: boolean; toggle: () => void }>({ open: false, toggle: () => {} });

// GET form around the whole catalog (client-side navigation to /products?...).
// Filters apply only when the visitor presses "Tìm kiếm" (or Enter in the search box);
// the sort select applies at once. The scroll position is kept, so nothing jumps.
// Page is never part of the form, so any change goes back to page 1.
export function CatalogForm({ children }: { children: ReactNode }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [dirty, setDirty] = useState(false);
  const [open, setOpen] = useState(false);

  function onChange(e: ChangeEvent<HTMLFormElement>) {
    if ((e.target as unknown as HTMLElement).tagName === "SELECT") formRef.current?.requestSubmit();
    else setDirty(true);
  }

  // Keep shared links short: empty fields and the default sort are left out of the URL
  // (disabled controls are not submitted; the form remounts after navigation anyway).
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    const controls = Array.from(e.currentTarget.elements) as (HTMLInputElement | HTMLSelectElement)[];
    const skipped = controls.filter((el) => el.name && (el.value === "" || (el.name === "sort" && el.value === "newest")));
    skipped.forEach((el) => (el.disabled = true));
    setTimeout(() => skipped.forEach((el) => (el.disabled = false)));
  }

  return (
    <Form ref={formRef} action="/products" scroll={false} onChange={onChange} onSubmit={onSubmit} className="contents">
      <DirtyContext value={dirty}>
        <OpenContext value={{ open, toggle: () => setOpen((o) => !o) }}>{children}</OpenContext>
      </DirtyContext>
    </Form>
  );
}

export function FilterSubmitButton() {
  const dirty = useContext(DirtyContext);
  return (
    <button
      type="submit"
      className={`min-h-12 cursor-pointer text-[13px] tracking-[0.12em] transition-colors ${
        dirty ? "bg-ink text-white" : "border border-ink bg-surface text-ink"
      }`}
    >
      TÌM KIẾM
    </button>
  );
}

// Filters stay open on desktop; on phones they collapse behind the "Bộ lọc" button (FilterToggle).
export function FilterPanel({ className = "", children }: { className?: string; children: ReactNode }) {
  const { open } = useContext(OpenContext);
  return (
    <div id="catalog-filters" className={`${open ? "flex" : "hidden"} flex-col gap-9 border-b border-line pb-8 lg:flex lg:border-0 lg:pb-0 ${className}`}>
      {children}
    </div>
  );
}

// Phones only: "Bộ lọc (n)" in the toolbar above the results.
export function FilterToggle({ activeCount }: { activeCount: number }) {
  const { open, toggle } = useContext(OpenContext);
  return (
    <button
      type="button"
      onClick={toggle}
      aria-expanded={open}
      aria-controls="catalog-filters"
      className={`flex h-11 shrink-0 cursor-pointer items-center gap-2 border px-3.5 text-[13px] tracking-[0.12em] lg:hidden ${
        open || activeCount > 0 ? "border-ink bg-ink text-white" : "border-line bg-surface"
      }`}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
        <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" />
        <circle cx="16" cy="6" r="2" />
        <circle cx="10" cy="12" r="2" />
        <circle cx="18" cy="18" r="2" />
      </svg>
      BỘ LỌC{activeCount > 0 ? ` (${activeCount})` : ""}
    </button>
  );
}
