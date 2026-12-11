import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ClearCart } from "@/components/shop/ClearCart";
import { OrderTrack } from "@/components/shop/OrderTrack";
import { TransferInstructions } from "@/components/shop/TransferInstructions";
import { ArrowRightIcon, ChatIcon } from "@/components/shop/icons";
import { CopyButton } from "@/components/ui/CopyButton";
import { canViewOrder } from "@/server/auth/order-access";
import { getStoreSettings } from "@/server/queries/storefront";
import { getOrderSummary } from "@/server/services/orders";
import { formatVnd } from "@/lib/format";
import { packagingNote, preorderNote } from "@/lib/preorder";
import { PAYMENT_METHOD_LABELS } from "@/lib/schemas/order";

export const metadata: Metadata = { title: "Đặt hàng thành công", robots: { index: false } };

export default function OrderPlacedPage({ params }: PageProps<"/checkout/success/[code]">) {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-12 px-4 py-14 sm:px-8">
      {/* Reads the recent-orders cookie: request time only. */}
      <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
        <OrderPlaced params={params} />
      </Suspense>
    </div>
  );
}

async function OrderPlaced({ params }: { params: PageProps<"/checkout/success/[code]">["params"] }) {
  const code = decodeURIComponent((await params).code).toUpperCase();
  // Only the browser that placed the order sees it here; anyone else uses the lookup with a phone.
  if (!(await canViewOrder(code))) redirect("/order-lookup");
  const [order, settings] = await Promise.all([getOrderSummary(code), getStoreSettings()]);
  if (!order) redirect("/order-lookup");

  const awaitingTransfer = order.paymentMethod === "transfer" && order.paymentStatus === "pending" && order.status !== "cancelled";

  return (
    <>
      <ClearCart />
      <div className="flex flex-col gap-4">
        <span className="text-xs tracking-[0.2em] text-success">● ĐẶT HÀNG THÀNH CÔNG</span>
        <h1 className="text-[clamp(32px,5vw,52px)] leading-[1.05] font-extralight tracking-tight">Cảm ơn bạn đã đặt hàng!</h1>
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
          <span className="text-[15px] text-muted">Mã đơn của bạn:</span>
          <span className="text-2xl font-medium tracking-wide tabular-nums">{order.code}</span>
          <CopyButton text={order.code} label="Sao chép mã" />
        </div>
        <p className="max-w-xl text-[15px] leading-relaxed text-muted">
          {awaitingTransfer
            ? "Vui lòng chuyển khoản theo thông tin bên dưới. Shop sẽ xác nhận đơn khi nhận được tiền."
            : "Shop sẽ gọi hoặc nhắn tin để xác nhận đơn trước khi giao. Giữ lại mã đơn để tra cứu."}
        </p>
      </div>

      {awaitingTransfer && <TransferInstructions bank={settings} amount={order.total} code={order.code} />}

      <OrderTrack order={order} />

      <section className="flex flex-col gap-4 border-t border-line pt-8">
        <ul className="flex flex-col gap-2 text-sm">
          {order.items.map((item) => (
            <li key={`${item.code}-${item.packaging}`} className="flex justify-between gap-4">
              <span>
                {item.name} <span className="text-muted">{packagingNote(item) && `· ${packagingNote(item)} `}× {item.quantity}</span>
                {preorderNote(item) && <span className="block text-xs text-muted">{preorderNote(item)}</span>}
              </span>
              <span className="tabular-nums">{formatVnd(item.price * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="flex flex-col gap-2 border-t border-line pt-4 text-sm">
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
            <dd>{PAYMENT_METHOD_LABELS[order.paymentMethod]}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Giao tới</dt>
            <dd className="text-right">
              {order.recipient.name} · {order.recipient.area}
            </dd>
          </div>
        </dl>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/order-lookup"
          className="btn-sweep inline-flex items-center gap-2.5 bg-ink px-7 py-4 text-[13px] tracking-[0.12em] text-white"
        >
          TRA CỨU ĐƠN <ArrowRightIcon size={16} />
        </Link>
        {settings.messengerUrl && (
          <a
            href={settings.messengerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2.5 border border-ink px-7 py-4 text-[13px] tracking-[0.12em] transition-colors hover:bg-ink hover:text-white"
          >
            <ChatIcon /> NHẮN TIN CHO SHOP
          </a>
        )}
        <Link href="/products" className="inline-flex items-center px-4 py-4 text-[13px] underline">
          Tiếp tục mua sắm
        </Link>
      </div>
    </>
  );
}
