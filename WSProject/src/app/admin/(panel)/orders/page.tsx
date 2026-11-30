import type { Metadata } from "next";
import Link from "next/link";
import { OrderStatusBadge } from "@/components/admin/OrderStatusBadge";
import { buttonSecondary } from "@/components/ui/fields";
import { requireAdmin } from "@/server/auth/session";
import { listOrdersForAdmin } from "@/server/services/orders";
import { formatOrderTime, formatVnd } from "@/lib/format";
import { ORDER_STATUSES, ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, type OrderStatus } from "@/lib/schemas/order";

export const metadata: Metadata = { title: "Đơn hàng" };

const TABS: { value: OrderStatus | "all"; label: string }[] = [
  { value: "all", label: "Tất cả" },
  ...ORDER_STATUSES.map((s) => ({ value: s, label: ORDER_STATUS_LABELS[s] })),
];

function tabHref(status: OrderStatus | "all", q: string): string {
  const params = new URLSearchParams();
  if (status !== "all") params.set("status", status);
  if (q) params.set("q", q);
  const query = params.toString();
  return query ? `/admin/orders?${query}` : "/admin/orders";
}

export default async function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  await requireAdmin();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const status = (ORDER_STATUSES as readonly string[]).includes(String(params.status)) ? (params.status as OrderStatus) : undefined;
  const { orders, counts } = await listOrdersForAdmin({ status, q });
  const active = status ?? "all";

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[28px] font-normal">Đơn hàng</h1>
        <span className="text-[13px] text-muted">
          {counts.pending > 0 ? `${counts.pending} đơn chờ xác nhận · ` : ""}
          {counts.all} đơn
        </span>
      </div>

      <nav aria-label="Lọc theo trạng thái" className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <Link
            key={tab.value}
            href={tabHref(tab.value, q)}
            aria-current={active === tab.value ? "page" : undefined}
            className={`inline-flex items-center gap-2 border px-3.5 py-2 text-[13px] ${
              active === tab.value ? "border-ink bg-ink text-white hover:text-white" : "border-line bg-surface"
            }`}
          >
            {tab.value === "pending" && counts.pending > 0 && <span className="size-1.5 rounded-full bg-accent" />}
            {tab.label}
            <span className={`tabular-nums ${active === tab.value ? "text-white/70" : "text-muted"}`}>{counts[tab.value]}</span>
          </Link>
        ))}
      </nav>

      <form className="flex flex-wrap gap-3" role="search">
        {status && <input type="hidden" name="status" value={status} />}
        <label htmlFor="q" className="sr-only">
          Tìm đơn hàng
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Tìm theo mã đơn, tên hoặc số điện thoại khách"
          className="h-11 flex-[1_1_320px] border border-line bg-surface px-3.5 text-sm"
        />
        <button type="submit" className={buttonSecondary}>
          Tìm
        </button>
        {q && (
          <Link href={tabHref(active, "")} className="self-center text-[13px] underline">
            Xóa tìm kiếm
          </Link>
        )}
      </form>

      <div className="overflow-x-auto bg-surface">
        <table className="w-full min-w-200 border-collapse text-sm">
          <thead>
            <tr className="text-left text-[11px] tracking-[0.14em] text-muted">
              <th scope="col" className="border-b border-line px-5 py-4 font-medium">MÃ ĐƠN</th>
              <th scope="col" className="border-b border-line px-3 py-4 font-medium">KHÁCH HÀNG</th>
              <th scope="col" className="border-b border-line px-3 py-4 font-medium">SỐ MÓN</th>
              <th scope="col" className="border-b border-line px-3 py-4 font-medium">TỔNG</th>
              <th scope="col" className="border-b border-line px-3 py-4 font-medium">THANH TOÁN</th>
              <th scope="col" className="border-b border-line px-5 py-4 font-medium">TRẠNG THÁI</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.code} className="hover:bg-ground">
                <td className="border-b border-line-soft px-5 py-3.5">
                  <Link href={`/admin/orders/${o.code}`} className="flex flex-col gap-0.5">
                    <span className="flex items-center gap-2 font-medium">
                      {o.status === "pending" && <span className="size-1.5 rounded-full bg-accent" aria-label="Đơn mới" />}
                      {o.code}
                    </span>
                    <span className="text-xs text-muted tabular-nums">{formatOrderTime(o.createdAt, true)}</span>
                  </Link>
                </td>
                <td className="border-b border-line-soft px-3 py-3.5">
                  <div className="flex flex-col gap-0.5">
                    <span>{o.customerName}</span>
                    <span className="text-xs text-muted tabular-nums">{o.customerPhone}</span>
                  </div>
                </td>
                <td className="border-b border-line-soft px-3 py-3.5 tabular-nums">{o.itemCount}</td>
                <td className="border-b border-line-soft px-3 py-3.5 tabular-nums">{formatVnd(o.total)}</td>
                <td className="border-b border-line-soft px-3 py-3.5">
                  <div className="flex flex-col gap-0.5">
                    <span>{PAYMENT_METHOD_LABELS[o.paymentMethod]}</span>
                    <span className={`text-xs ${o.paymentStatus === "paid" ? "text-success" : "text-muted"}`}>
                      {o.paymentStatus === "paid" ? "Đã thu tiền" : "Chưa thu tiền"}
                    </span>
                  </div>
                </td>
                <td className="border-b border-line-soft px-5 py-3.5">
                  <OrderStatusBadge status={o.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-muted">
            {q ? "Không tìm thấy đơn phù hợp." : status ? "Không có đơn nào ở trạng thái này." : "Chưa có đơn hàng nào."}
          </p>
        )}
      </div>
    </>
  );
}
