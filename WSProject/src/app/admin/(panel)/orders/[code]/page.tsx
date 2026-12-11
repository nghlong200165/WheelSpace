import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderActions, OrderNoteForm } from "@/components/admin/OrderActions";
import { OrderStatusBadge } from "@/components/ui/OrderStatusBadge";
import { CopyButton } from "@/components/ui/CopyButton";
import { Panel } from "@/components/ui/fields";
import { requireAdmin } from "@/server/auth/session";
import { getOrderForAdmin } from "@/server/services/orders";
import { formatOrderTime, formatVnd } from "@/lib/format";
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/schemas/order";
import { packagingNote, preorderNote } from "@/lib/preorder";
import { productHref } from "@/lib/slug";

export async function generateMetadata({ params }: PageProps<"/admin/orders/[code]">): Promise<Metadata> {
  return { title: `Đơn ${decodeURIComponent((await params).code)}` };
}

export default async function AdminOrderPage({ params }: PageProps<"/admin/orders/[code]">) {
  await requireAdmin();
  const code = decodeURIComponent((await params).code).toUpperCase();
  const order = await getOrderForAdmin(code);
  if (!order) notFound();

  const { customer } = order;
  const fullAddress = [customer.address, customer.ward, customer.province].filter(Boolean).join(", ");
  const phoneHref = `tel:${customer.phone.replace(/\s/g, "")}`;

  return (
    <>
      <Link href="/admin/orders" className="self-start text-[13px] text-muted">
        ← Tất cả đơn hàng
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[28px] font-normal">Đơn {order.code}</h1>
          <span className="text-[13px] text-muted tabular-nums">Đặt lúc {formatOrderTime(order.createdAt, true)}</span>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      <div className="grid items-start gap-7 xl:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-7">
          <Panel title="XỬ LÝ ĐƠN">
            {order.status === "cancelled" && order.cancelReason && (
              <p className="text-sm text-muted">Lý do hủy: {order.cancelReason}</p>
            )}
            <OrderActions
              code={order.code}
              status={order.status}
              paymentStatus={order.paymentStatus}
              canUndo={order.status !== "pending" && order.statusHistory.length >= 2}
            />
          </Panel>

          <Panel title="SẢN PHẨM">
            <ul className="flex flex-col">
              {order.items.map((item) => (
                <li key={`${item.code}-${item.packaging}`} className="flex items-center gap-4 border-b border-line-soft py-3.5 last:border-0">
                  <div className="relative aspect-4/3 w-20 shrink-0 overflow-hidden bg-placeholder">
                    {item.image && <Image src={item.image} alt="" fill sizes="80px" className="object-cover" />}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <Link href={productHref(item)} target="_blank" className="text-sm font-medium">
                      {item.name}
                    </Link>
                    <span className="text-xs text-muted tabular-nums">
                      {item.code}{packagingNote(item) && <strong className="font-medium text-ink"> · {packagingNote(item)}</strong>} · {formatVnd(item.price)} × {item.quantity}
                    </span>
                    {preorderNote(item) && <span className="text-xs font-medium text-accent">{preorderNote(item)}</span>}
                  </div>
                  <span className="shrink-0 text-sm tabular-nums">{formatVnd(item.price * item.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="flex flex-col gap-2 border-t border-line pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Tạm tính</dt>
                <dd className="tabular-nums">{formatVnd(order.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Phí vận chuyển</dt>
                <dd className="tabular-nums">{order.shippingFee === 0 ? "Miễn phí" : formatVnd(order.shippingFee)}</dd>
              </div>
              <div className="flex justify-between text-base font-medium">
                <dt>Tổng cộng</dt>
                <dd className="tabular-nums">{formatVnd(order.total)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Thanh toán</dt>
                <dd>
                  {PAYMENT_METHOD_LABELS[order.paymentMethod]} ·{" "}
                  <span className={order.paymentStatus === "paid" ? "text-success" : ""}>
                    {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                  </span>
                </dd>
              </div>
            </dl>
            {!order.stockDeducted && (
              <p className="text-xs text-muted">Đơn này không trừ tồn kho lúc đặt (đơn mẫu hoặc đặt khi chưa đếm tồn kho), hủy đơn sẽ không cộng lại kho.</p>
            )}
          </Panel>
        </div>

        <div className="flex flex-col gap-7">
          <Panel title="GIAO HÀNG">
            <dl className="flex flex-col gap-3 text-sm">
              <div className="flex flex-col gap-0.5">
                <dt className="text-xs text-muted">Người nhận</dt>
                <dd className="font-medium">{customer.name}</dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-xs text-muted">Điện thoại</dt>
                <dd className="flex items-center gap-4 tabular-nums">
                  <a href={phoneHref} className="underline">
                    {customer.phone}
                  </a>
                  <CopyButton text={customer.phone} />
                </dd>
              </div>
              {customer.email && (
                <div className="flex flex-col gap-0.5">
                  <dt className="text-xs text-muted">Email</dt>
                  <dd>{customer.email}</dd>
                </div>
              )}
              <div className="flex flex-col gap-0.5">
                <dt className="text-xs text-muted">Địa chỉ</dt>
                <dd className="flex flex-col items-start gap-1">
                  <span className="leading-relaxed">{fullAddress}</span>
                  <CopyButton text={`${customer.name} - ${customer.phone} - ${fullAddress}`} label="Sao chép thông tin giao hàng" />
                </dd>
              </div>
              {customer.note && (
                <div className="flex flex-col gap-0.5">
                  <dt className="text-xs text-muted">Khách ghi chú</dt>
                  <dd className="leading-relaxed">{customer.note}</dd>
                </div>
              )}
            </dl>
          </Panel>

          <Panel title="GHI CHÚ NỘI BỘ">
            <OrderNoteForm code={order.code} note={order.internalNote} />
          </Panel>

          <Panel title="LỊCH SỬ">
            <ol className="flex flex-col gap-3 text-sm">
              {[...order.activity].reverse().map((a, i) => (
                <li key={i} className="flex flex-col gap-0.5 border-l-2 border-line pl-3">
                  <span>{a.text}</span>
                  <span className="text-xs text-muted tabular-nums">
                    {formatOrderTime(a.at, true)} · {a.by}
                  </span>
                </li>
              ))}
              <li className="flex flex-col gap-0.5 border-l-2 border-line pl-3">
                <span>Khách đặt hàng ({ORDER_STATUS_LABELS.pending.toLowerCase()})</span>
                <span className="text-xs text-muted tabular-nums">{formatOrderTime(order.createdAt, true)}</span>
              </li>
            </ol>
          </Panel>
        </div>
      </div>
    </>
  );
}
