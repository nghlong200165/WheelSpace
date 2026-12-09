import Link from "next/link";
import { catalogHref, type CatalogFilter, type StockFilter } from "@/lib/schemas/catalog";

const TABS: { label: string; stock: StockFilter[] }[] = [
  { label: "TẤT CẢ", stock: [] },
  { label: "SẴN HÀNG", stock: ["in"] },
  { label: "PRE-ORDER", stock: ["preorder"] },
];

// "Tất cả · Sẵn hàng · Pre-order" under the catalog title, each with how many models it would show
// under the other filters. A segmented control, so it never reads like the brand row (text tabs).
// Shortcuts for the "Kho hàng" boxes in the filter panel; when those hold another mix (e.g. only
// "Hết hàng"), no segment is current. Pre-order hides while there is none (unless it is current).
export function StockTabs({ filter, counts }: { filter: CatalogFilter; counts: Record<StockFilter | "all", number> }) {
  const current = filter.stock.length === 0 ? "" : filter.stock.join(",");
  const tabs = TABS.filter((t) => t.stock[0] !== "preorder" || counts.preorder > 0 || current === "preorder");
  return (
    <nav aria-label="Trạng thái hàng" className="flex self-start border border-line bg-surface">
      {tabs.map((t, i) => {
        const on = t.stock.join(",") === current;
        const n = t.stock.length === 0 ? counts.all : counts[t.stock[0]];
        return (
          <Link
            key={t.label}
            href={catalogHref(filter, { stock: t.stock, page: 1 })}
            scroll={false}
            aria-current={on ? "true" : undefined}
            className={`flex h-10 items-center gap-1.5 px-3.5 text-[11px] tracking-[0.12em] whitespace-nowrap transition-colors duration-300 sm:px-4 sm:text-xs ${
              i > 0 ? "border-l border-line" : ""
            } ${on ? "bg-ink text-white hover:text-white" : "text-ink/75 hover:bg-ground hover:text-ink"}`}
          >
            {t.label}
            <span className={`text-[10px] tabular-nums ${on ? "text-white/70" : "text-muted"}`}>{n}</span>
          </Link>
        );
      })}
    </nav>
  );
}
