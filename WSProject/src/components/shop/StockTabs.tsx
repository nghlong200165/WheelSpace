import Link from "next/link";
import { catalogHref, type CatalogFilter, type StockFilter } from "@/lib/schemas/catalog";

const TABS: { label: string; stock: StockFilter[] }[] = [
  { label: "TẤT CẢ", stock: [] },
  { label: "SẴN HÀNG", stock: ["in"] },
  { label: "PRE-ORDER", stock: ["preorder"] },
];

// "Tất cả · Sẵn hàng · Pre-order" under the catalog title, each with how many models it would show
// under the other filters. Shortcuts for the "Kho hàng" boxes in the filter panel; when those hold
// another mix (e.g. only "Hết hàng"), no tab is current.
export function StockTabs({ filter, counts }: { filter: CatalogFilter; counts: Record<StockFilter | "all", number> }) {
  const current = filter.stock.length === 0 ? "" : filter.stock.join(",");
  return (
    <nav aria-label="Trạng thái hàng" className="flex gap-x-7 border-b border-line">
      {TABS.map((t) => {
        const on = t.stock.join(",") === current;
        const n = t.stock.length === 0 ? counts.all : counts[t.stock[0]];
        return (
          <Link
            key={t.label}
            href={catalogHref(filter, { stock: t.stock, page: 1 })}
            scroll={false}
            aria-current={on ? "true" : undefined}
            className={`group/tab relative flex items-start gap-1 py-3 text-xs tracking-eyebrow whitespace-nowrap transition-colors duration-300 hover:text-ink ${on ? "font-medium text-ink" : "text-muted"}`}
          >
            {t.label}
            <sup className="top-0 text-[10px] font-normal tracking-normal text-muted tabular-nums">{n}</sup>
            <span
              aria-hidden="true"
              className={`absolute inset-x-0 -bottom-px h-0.5 origin-left bg-accent transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${on ? "scale-x-100" : "scale-x-0 group-hover/tab:scale-x-100"}`}
            />
          </Link>
        );
      })}
    </nav>
  );
}
