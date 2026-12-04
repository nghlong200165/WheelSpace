import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { RevenueChart } from "@/components/admin/RevenueChart";
import { requireAdmin } from "@/server/auth/session";
import { getSalesStats, getStatsBacklog } from "@/server/services/stats";
import { formatVnd } from "@/lib/format";
import { PAYMENT_METHOD_LABELS } from "@/lib/schemas/order";
import { STATS_RANGES, STATS_RANGE_LABELS, isStatsRange } from "@/lib/stats";

export const metadata: Metadata = { title: "Thống kê" };

// Change against the previous period of the same length, e.g. "+12% so với kỳ trước".
function Change({ now, before }: { now: number; before: number }) {
  if (before === 0) return <span className="text-xs text-muted">{now > 0 ? "Kỳ trước chưa có đơn" : " "}</span>;
  const pct = Math.round(((now - before) / before) * 100);
  return (
    <span className="text-xs text-muted">
      <span className="text-ink tabular-nums">{pct > 0 ? `↑ ${pct}%` : pct < 0 ? `↓ ${-pct}%` : "0%"}</span> so với kỳ trước
    </span>
  );
}

function Tile({ label, value, children }: { label: string; value: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 bg-surface px-6 py-5">
      <span className="text-[11px] tracking-[0.14em] text-muted">{label}</span>
      <span className="text-[26px] leading-none font-light tabular-nums">{value}</span>
      {children}
    </div>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-5 bg-surface px-6 py-6">
      <h2 className="text-xs font-medium tracking-eyebrow">{title}</h2>
      {children}
    </section>
  );
}

// Ranked list with a thin bar proportional to the first row (magnitude in one hue).
function Ranked({ rows }: { rows: { key: string; label: ReactNode; value: number; detail: string }[] }) {
  if (rows.length === 0) return <p className="text-sm text-muted">Chưa có đơn trong khoảng này.</p>;
  const top = rows[0].value || 1;
  return (
    <ol className="flex flex-col gap-4">
      {rows.map((r) => (
        <li key={r.key} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-4 text-sm">
            <span className="min-w-0 truncate">{r.label}</span>
            <span className="shrink-0 text-muted tabular-nums">{r.detail}</span>
          </div>
          <span className="h-1 bg-line-soft">
            <span className="block h-full rounded-r-[2px] bg-ink" style={{ width: `${(r.value / top) * 100}%` }} />
          </span>
        </li>
      ))}
    </ol>
  );
}

export default async function AdminStatsPage({ searchParams }: PageProps<"/admin/stats">) {
  await requireAdmin({ role: "owner" });
  const param = (await searchParams).range;
  const range = isStatsRange(param) ? param : "30d";
  const [stats, backlog] = await Promise.all([getSalesStats(range), getStatsBacklog()]);
  const cancelRate = stats.orders + stats.cancelledOrders ? Math.round((stats.cancelledOrders / (stats.orders + stats.cancelledOrders)) * 100) : 0;

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[28px] font-normal">Thống kê</h1>
        <span className="text-[13px] text-muted">
          Doanh thu là tiền hàng (không gồm phí ship) của các đơn không bị hủy, tính theo ngày đặt.
        </span>
      </div>

      {(backlog.toConfirm > 0 || backlog.awaitingTransfer > 0 || backlog.shipping > 0) && (
        <div className="flex flex-wrap gap-x-6 gap-y-2 border border-line bg-surface px-5 py-3.5 text-sm">
          <span className="text-muted">Cần xử lý:</span>
          {backlog.toConfirm > 0 && (
            <Link href="/admin/orders?status=pending" className="underline">
              {backlog.toConfirm} đơn chờ xác nhận
            </Link>
          )}
          {backlog.awaitingTransfer > 0 && (
            <Link href="/admin/orders" className="underline">
              {backlog.awaitingTransfer} đơn chờ tiền chuyển khoản
            </Link>
          )}
          {backlog.shipping > 0 && (
            <Link href="/admin/orders?status=shipping" className="underline">
              {backlog.shipping} đơn đang giao
            </Link>
          )}
        </div>
      )}

      <nav aria-label="Khoảng thời gian" className="flex flex-wrap gap-2">
        {STATS_RANGES.map((r) => (
          <Link
            key={r}
            href={r === "30d" ? "/admin/stats" : `/admin/stats?range=${r}`}
            aria-current={r === range ? "page" : undefined}
            className={`border px-3.5 py-2 text-[13px] ${r === range ? "border-ink bg-ink text-white hover:text-white" : "border-line bg-surface"}`}
          >
            {STATS_RANGE_LABELS[r]}
          </Link>
        ))}
      </nav>

      <div className="grid gap-px bg-line sm:grid-cols-2 xl:grid-cols-4">
        <Tile label="DOANH THU" value={formatVnd(stats.revenue)}>
          <Change now={stats.revenue} before={stats.previous.revenue} />
        </Tile>
        <Tile label="ĐÃ THU" value={formatVnd(stats.collected)}>
          <span className="text-xs text-muted">Chờ thu {formatVnd(stats.toCollect)}</span>
        </Tile>
        <Tile label="SỐ ĐƠN" value={String(stats.orders)}>
          <Change now={stats.orders} before={stats.previous.orders} />
        </Tile>
        <Tile label="TRUNG BÌNH / ĐƠN" value={formatVnd(stats.averageOrder)}>
          <span className="text-xs text-muted">
            {stats.cancelledOrders} đơn hủy ({cancelRate}%) · ship {formatVnd(stats.shippingFees)}
          </span>
        </Tile>
      </div>

      {range !== "today" && (
        <Panel title="DOANH THU THEO NGÀY">
          <RevenueChart days={stats.daily} />
        </Panel>
      )}

      <div className="grid gap-px bg-line lg:grid-cols-3">
        <Panel title="BÁN CHẠY">
          <Ranked
            rows={stats.topProducts.map((p) => ({
              key: p.code,
              label: (
                <>
                  {p.name} <span className="text-xs text-muted">{p.code}</span>
                </>
              ),
              value: p.quantity,
              detail: `${p.quantity} chiếc · ${formatVnd(p.revenue)}`,
            }))}
          />
        </Panel>
        <Panel title="THEO TỈNH / THÀNH">
          <Ranked
            rows={stats.topProvinces.map((p) => ({
              key: p.province,
              label: p.province,
              value: p.revenue,
              detail: `${p.orders} đơn · ${formatVnd(p.revenue)}`,
            }))}
          />
        </Panel>
        <Panel title="CÁCH THANH TOÁN">
          <Ranked
            rows={[...stats.byPayment]
              .sort((a, b) => b.revenue - a.revenue)
              .filter((p) => p.orders > 0)
              .map((p) => ({
                key: p.method,
                label: PAYMENT_METHOD_LABELS[p.method],
                value: p.revenue,
                detail: `${p.orders} đơn · ${formatVnd(p.revenue)}`,
              }))}
          />
        </Panel>
      </div>
    </>
  );
}
