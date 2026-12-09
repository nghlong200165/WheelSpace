"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { searchProductsAction, type SearchHit } from "@/server/actions/search";
import { formatVnd } from "@/lib/format";
import { brandHref, type NavBrand } from "@/lib/nav";
import { CloseIcon, SearchIcon } from "./icons";

// Header 🔍: opens a search sheet over the page with suggestions while typing (decision 2026-12-09).
// Without JavaScript the link still goes to /products, where the filter panel has a search box.
export function SearchOverlay({ brands }: { brands: NavBrand[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Link
        href="/products"
        aria-label="Tìm kiếm"
        aria-haspopup="dialog"
        onClick={(e) => {
          e.preventDefault();
          setOpen(true);
        }}
        className="flex p-3"
      >
        <SearchIcon />
      </Link>
      {open && createPortal(<Sheet brands={brands} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

function Sheet({ brands, onClose }: { brands: NavBrand[]; onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<{ q: string; hits: SearchHit[]; total: number } | null>(null);
  const latest = useRef("");
  const q = query.trim();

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

  // Suggestions 250 ms after the last keystroke; answers to older queries are dropped.
  useEffect(() => {
    latest.current = q;
    if (q.length < 2) return;
    const timer = setTimeout(() => {
      searchProductsAction(q).then((r) => {
        if (latest.current === q) setResult({ q, ...r });
      });
    }, 250);
    return () => clearTimeout(timer);
  }, [q]);

  const shown = q.length >= 2 && result?.q === q ? result : null;
  const loading = q.length >= 2 && !shown;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!q) return;
    onClose();
    router.push(`/products?q=${encodeURIComponent(q)}`);
  }

  return (
    <div className="fixed inset-0 z-60" role="dialog" aria-modal="true" aria-label="Tìm kiếm sản phẩm">
      <button type="button" aria-label="Đóng tìm kiếm" onClick={onClose} className="absolute inset-0 cursor-default bg-ink/45 transition-opacity duration-300 starting:opacity-0" />
      <div className="relative max-h-dvh overflow-y-auto bg-surface shadow-[0_20px_48px_rgba(18,18,18,0.14)] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] starting:-translate-y-6">
        <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 pt-4 pb-8 sm:px-8 sm:pt-8">
          <form onSubmit={submit} role="search" className="flex items-center gap-3 border-b-2 border-ink">
            <SearchIcon size={20} />
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tên xe hoặc mã MGT (R34, 512…)"
              aria-label="Tìm theo tên xe hoặc mã MGT"
              enterKeyHint="search"
              // The browser's own clear (×) would sit next to our close button.
              className="h-14 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-muted sm:text-xl [&::-webkit-search-cancel-button]:appearance-none"
            />
            <button type="button" onClick={onClose} aria-label="Đóng" className="-mr-2 flex cursor-pointer p-2">
              <CloseIcon size={22} />
            </button>
          </form>

          {q.length < 2 ? (
            brands.length > 0 && (
              <div className="flex flex-col gap-3">
                <span className="text-label tracking-eyebrow text-muted">TÌM THEO HÃNG</span>
                <div className="flex flex-wrap gap-2">
                  {brands.slice(0, 10).map(({ brand, count }) => (
                    <Link key={brand} href={brandHref(brand)} onClick={onClose} className="border border-line px-3.5 py-2 text-[13px] hover:border-ink">
                      {brand} <span className="text-xs text-muted">{count}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )
          ) : loading ? (
            <p className="text-sm text-muted" aria-live="polite">
              Đang tìm…
            </p>
          ) : shown && shown.hits.length === 0 ? (
            <p className="text-sm leading-relaxed text-muted" aria-live="polite">
              Không có mẫu nào khớp &quot;{q}&quot;. Thử tên hãng hoặc số trên hộp (VD: 512). Không thấy mẫu bạn cần? Nhắn shop để order.
            </p>
          ) : shown ? (
            <div className="flex flex-col gap-2" aria-live="polite">
              <ul className="flex flex-col">
                {shown.hits.map((h) => (
                  <li key={h.id}>
                    <Link href={h.href} onClick={onClose} className="flex items-center gap-4 border-b border-line-soft py-3 text-ink hover:text-ink">
                      <span className="relative aspect-4/3 w-20 shrink-0 overflow-hidden bg-placeholder">
                        {h.image && <Image src={h.image} alt="" fill sizes="80px" className="object-cover" />}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="truncate text-label tracking-[0.14em] text-muted">
                          {h.brand.toUpperCase()} · {h.code}
                        </span>
                        <span className="truncate text-[15px]">{h.name}</span>
                        <span className="text-sm tabular-nums">
                          {formatVnd(h.price)}
                          {h.status && <span className="ml-2 text-xs text-accent">{h.status}</span>}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <button type="button" onClick={submit} className="self-start py-2 text-[13px] tracking-[0.12em] underline underline-offset-4">
                XEM TẤT CẢ {shown.total} KẾT QUẢ →
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
