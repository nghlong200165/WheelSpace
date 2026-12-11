import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { RoadLoader } from "@/components/motion/MiniCar";
import { CatalogForm, FilterPanel, FilterSubmitButton, FilterToggle } from "@/components/shop/CatalogForm";
import { Pagination } from "@/components/shop/Pagination";
import { ProductCard } from "@/components/shop/ProductCard";
import { ChatIcon, SearchIcon } from "@/components/shop/icons";
import { BrandChips } from "@/components/shop/BrandChips";
import { EmptyState } from "@/components/shop/EmptyState";
import { Suggestions } from "@/components/shop/NotFoundView";
import { StockTabs } from "@/components/shop/StockTabs";
import { getBrandCounts, getCatalog, getNewArrivals, getStockCounts, getStoreSettings } from "@/server/queries/storefront";
import {
  CATALOG_PAGE_SIZE,
  SORTS,
  SORT_LABELS,
  STOCK_FILTERS,
  STOCK_LABELS,
  activeFilterCount,
  catalogHref,
  parseCatalogParams,
  type CatalogFilter,
} from "@/lib/schemas/catalog";
import { CONDITIONS, CONDITION_LABELS, PACKAGINGS, PACKAGING_HINTS, PACKAGING_LABELS, RARITIES, RARITY_LABELS } from "@/lib/schemas/product";

export const metadata: Metadata = {
  title: "Sản phẩm",
  description: "Mô hình Mini GT 1:64: hàng có sẵn, Chase, Limited, New / Lướt / Used. Ảnh chụp thật từng chiếc.",
};

export default function ProductsPage({ searchParams }: PageProps<"/products">) {
  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-6 px-4 pt-8 sm:gap-10 sm:px-8 sm:pt-14">
      {/* Filters live in the URL, which is only known at request time. */}
      <Suspense fallback={<CatalogSkeleton />}>
        <Catalog searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function heading(f: CatalogFilter): { eyebrow: string; title: string } {
  const rareOnly = f.rarities.length === 2 && f.rarities.includes("chase") && f.rarities.includes("limited");
  if (f.q) return { eyebrow: "TÌM KIẾM", title: `Kết quả cho “${f.q}”` };
  if (f.brands.length) {
    const title = f.brands.length <= 2 ? f.brands.join(" & ") : `${f.brands.slice(0, 2).join(", ")} +${f.brands.length - 2}`;
    return { eyebrow: rareOnly ? "CHASE & LIMITED" : "HÃNG XE", title };
  }
  if (rareOnly) return { eyebrow: "PHIÊN BẢN ĐẶC BIỆT", title: "Chase & Limited" };
  if (f.stock.length === 1 && f.stock[0] === "preorder") return { eyebrow: "PRE-ORDER", title: "Hàng sắp về" };
  return { eyebrow: "BỘ SƯU TẬP", title: "Tất cả sản phẩm" };
}

async function Catalog({ searchParams }: { searchParams: PageProps<"/products">["searchParams"] }) {
  const filter = parseCatalogParams(await searchParams);
  const [{ items, total, page, pageCount }, settings, brandCounts, stockCounts] = await Promise.all([
    getCatalog(filter),
    getStoreSettings(),
    // Counts ignore brand, sort and page, so they share one cache entry per set of other filters.
    getBrandCounts({ ...filter, brands: [], sort: "newest", page: 1 }),
    getStockCounts({ ...filter, stock: [], sort: "newest", page: 1 }),
  ]);
  // Nothing matched: offer the newest products instead of a dead end.
  const suggestions = items.length === 0 ? await getNewArrivals(4) : [];
  const { eyebrow, title } = heading(filter);
  const activeCount = activeFilterCount(filter);
  const from = total === 0 ? 0 : (page - 1) * CATALOG_PAGE_SIZE + 1;
  const to = Math.min(page * CATALOG_PAGE_SIZE, total);

  return (
    <>
      <div className="flex flex-col gap-2 sm:gap-3">
        <span className="text-xs tracking-[0.2em] text-muted">{eyebrow}</span>
        <h1 className="text-[26px] leading-tight font-light tracking-tight sm:text-[40px]">{title}</h1>
      </div>
      <StockTabs filter={filter} counts={stockCounts} />

      {/* Keyed by the filter so the uncontrolled inputs reset when the URL changes
          without a full reload (e.g. "Xóa bộ lọc", back button). */}
      <CatalogForm key={catalogHref(filter, { page: 1 })}>
        {/* Phones: toolbar, then the (collapsible) filters right below it, then the results.
            lg and up: filters in a left column beside the toolbar and results. */}
        <div className="grid gap-5 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-x-12 lg:gap-y-8">
          <div className="flex items-center gap-3 border-b border-line pb-4 lg:col-start-2 lg:row-start-1 lg:justify-between lg:pb-5">
            <FilterToggle activeCount={activeCount} />
            <span className="text-[13px] text-muted" aria-live="polite">
              {total === 0 ? (
                "Không có sản phẩm"
              ) : (
                <>
                  <span className="lg:hidden">{total} mẫu</span>
                  <span className="hidden lg:inline">{`Hiển thị ${from}–${to} / ${total} sản phẩm`}</span>
                </>
              )}
            </span>
            <div className="ml-auto flex items-center gap-3 lg:ml-0">
              {/* Brands are picked with the brand row below; keep them when the form is submitted. */}
              {filter.brands.map((b) => (
                <input key={b} type="hidden" name="brand" value={b} />
              ))}
              <label htmlFor="sort" className="sr-only text-[13px] text-muted lg:not-sr-only">
                Sắp xếp
              </label>
              <select id="sort" name="sort" defaultValue={filter.sort} className="h-11 border border-line bg-surface px-3 text-sm">
                {SORTS.map((s) => (
                  <option key={s} value={s}>
                    {SORT_LABELS[s]}
                  </option>
                ))}
              </select>
              <noscript>
                <button type="submit" className="h-11 border border-ink px-4 text-[13px]">
                  Áp dụng
                </button>
              </noscript>
            </div>
          </div>

          <FilterPanel className="lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:self-start">
            <div className="flex flex-col gap-2">
              <label htmlFor="q" className="text-label tracking-eyebrow">
                TÌM KIẾM
              </label>
              <div className="flex border border-line bg-surface focus-within:border-ink">
                <input
                  id="q"
                  name="q"
                  type="search"
                  defaultValue={filter.q}
                  placeholder="Tên xe hoặc mã MGT"
                  className="h-11 min-w-0 flex-1 bg-transparent px-3.5 text-sm outline-none"
                />
                <button type="submit" aria-label="Tìm" className="flex w-11 cursor-pointer items-center justify-center">
                  <SearchIcon />
                </button>
              </div>
            </div>
            <CheckboxGroup legend="ĐỘ HIẾM" name="rarity" options={RARITIES.map((r) => [r, RARITY_LABELS[r]])} checked={filter.rarities} />
            <CheckboxGroup
              legend="TÌNH TRẠNG"
              name="condition"
              options={CONDITIONS.map((c) => [c, CONDITION_LABELS[c]])}
              checked={filter.conditions}
            />
            <CheckboxGroup legend="ĐÓNG GÓI" name="pack" options={PACKAGINGS.map((p) => [p, `${PACKAGING_LABELS[p]} (${PACKAGING_HINTS[p].toLowerCase()})`])} checked={filter.packs} />
            <CheckboxGroup legend="KHO HÀNG" name="stock" options={STOCK_FILTERS.map((s) => [s, STOCK_LABELS[s]])} checked={filter.stock} />
            <div className="flex flex-col gap-3">
              <FilterSubmitButton />
              {activeCount > 0 && (
                <Link href="/products" scroll={false} className="self-center py-2 text-[13px] underline">
                  Xóa bộ lọc
                </Link>
              )}
            </div>
          </FilterPanel>

          <div className="flex min-w-0 flex-col gap-6 lg:col-start-2 lg:gap-8">
            <BrandChips filter={filter} counts={brandCounts} />

            {items.length > 0 ? (
              <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 xl:grid-cols-3 3xl:grid-cols-4">
                {items.map((p, i) => (
                  <ProductCard key={p.id} product={p} index={i} sizes="(min-width: 1280px) 300px, (min-width: 1024px) 30vw, 50vw" />
                ))}
              </div>
            ) : (
              <>
                <EmptyState
                  title="Không tìm thấy mẫu phù hợp."
                  text="Thử bỏ bớt bộ lọc, hoặc nhắn tin để chúng tôi kiểm tra nguồn hàng và nhận order mẫu bạn cần."
                >
                  {activeCount > 0 && (
                    <Link href="/products" className="border border-ink px-5 py-3 text-[13px] tracking-[0.12em]">
                      XÓA BỘ LỌC
                    </Link>
                  )}
                  {settings.messengerUrl && (
                    <a
                      href={settings.messengerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 bg-ink px-5 py-3 text-[13px] tracking-[0.12em] text-white hover:text-white"
                    >
                      <ChatIcon size={16} /> NHẮN TIN ĐỂ ORDER
                    </a>
                  )}
                </EmptyState>
                {suggestions.length > 0 && <Suggestions narrow title="Có thể bạn sẽ thích" products={suggestions} />}
              </>
            )}

            <Pagination page={page} pageCount={pageCount} href={(p) => catalogHref(filter, { page: p })} />
          </div>
        </div>
      </CatalogForm>
    </>
  );
}

function CheckboxGroup({
  legend,
  name,
  options,
  checked,
}: {
  legend: string;
  name: string;
  options: [string, string][];
  checked: readonly string[];
}) {
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="pb-3 text-label tracking-eyebrow">{legend}</legend>
      {options.map(([value, label]) => (
        <label key={value} className="flex min-h-9 cursor-pointer items-center gap-3 text-sm">
          <input type="checkbox" name={name} value={value} defaultChecked={checked.includes(value)} className="size-4.5 accent-ink" />
          {label}
        </label>
      ))}
    </fieldset>
  );
}

function CatalogSkeleton() {
  return (
    <div className="flex flex-col gap-10" aria-hidden="true">
      <div className="h-12 w-64 bg-placeholder" />
      <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 xl:grid-cols-3 3xl:grid-cols-4 lg:ml-72">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex flex-col gap-4">
            <div className="relative aspect-4/3">
              <RoadLoader delay={(i % 3) * 0.35} />
            </div>
            <div className="h-4 w-2/3 bg-placeholder" />
          </div>
        ))}
      </div>
    </div>
  );
}
