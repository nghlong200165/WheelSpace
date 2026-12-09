import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { AddressForm } from "@/components/shop/AddressForm";
import { EmptyState } from "@/components/shop/EmptyState";
import { PasswordForm } from "@/components/shop/PasswordForm";
import { ProductCard } from "@/components/shop/ProductCard";
import { WishlistButton } from "@/components/shop/WishlistButton";
import { OrderStatusBadge } from "@/components/ui/OrderStatusBadge";
import { buttonSecondary } from "@/components/ui/fields";
import { logoutCustomerAction } from "@/server/actions/account";
import { requireCustomer } from "@/server/auth/customer-session";
import { listOrdersForUser } from "@/server/services/orders";
import { listVisibleProductsByIds } from "@/server/services/products";
import { formatOrderTime, formatVnd } from "@/lib/format";
import { PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/schemas/order";

export const metadata: Metadata = { title: "Tài khoản", robots: { index: false } };

export default function AccountPage() {
  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-12 px-4 py-14 sm:px-8">
      <div className="flex flex-col gap-3">
        <span className="text-xs tracking-[0.2em] text-muted">TÀI KHOẢN</span>
        <h1 className="text-4xl font-light tracking-tight">Tài khoản của tôi</h1>
      </div>
      {/* Reads the session cookie: streams in at request time. */}
      <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
        <AccountContent />
      </Suspense>
    </div>
  );
}

async function AccountContent() {
  const user = await requireCustomer("/account");
  const [wishlist, orders] = await Promise.all([
    listVisibleProductsByIds([...user.wishlist].reverse()),
    listOrdersForUser(user.id),
  ]);

  return (
    <>
      <section className="flex flex-wrap items-center justify-between gap-6 border-b border-line pb-10">
        <div className="flex items-center gap-4">
          <div className="relative size-14 shrink-0 overflow-hidden rounded-full bg-placeholder">
            {user.avatarUrl && <Image src={user.avatarUrl} alt="" fill sizes="56px" className="object-cover" />}
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-lg">{user.name}</span>
            <span className="text-sm text-muted">
              {[user.phone, user.email].filter(Boolean).join(" · ")}
              {user.hasGoogle && " · đã liên kết Google"}
            </span>
          </div>
        </div>
        <form action={logoutCustomerAction}>
          <button type="submit" className={`${buttonSecondary} cursor-pointer`}>
            Đăng xuất
          </button>
        </form>
      </section>

      <section className="grid gap-12 lg:grid-cols-[1fr_1.2fr]">
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <h2 className="text-xs font-medium tracking-eyebrow">ĐỊA CHỈ GIAO HÀNG</h2>
            <p className="text-sm text-muted">Dùng để điền sẵn khi bạn đặt hàng.</p>
          </div>
          <div className="bg-surface p-6 sm:p-7">
            <AddressForm address={user.address} defaultName={user.name} />
          </div>

          <div className="flex flex-col gap-1.5 pt-6">
            <h2 className="text-xs font-medium tracking-eyebrow">MẬT KHẨU</h2>
            <p className="text-sm text-muted">
              {user.hasPassword
                ? "Đổi mật khẩu dùng để đăng nhập bằng số điện thoại / email."
                : "Bạn chưa có mật khẩu. Đặt mật khẩu để đăng nhập bằng số điện thoại / email, không cần Google."}
            </p>
          </div>
          <div className="bg-surface p-6 sm:p-7">
            <PasswordForm hasPassword={user.hasPassword} personal={[user.name, user.phone, user.email]} />
          </div>
        </div>

        <div id="orders" className="flex scroll-mt-32 flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <h2 className="text-xs font-medium tracking-eyebrow">ĐƠN HÀNG</h2>
            <p className="text-sm text-muted">Các đơn bạn đặt khi đã đăng nhập sẽ hiện ở đây.</p>
          </div>
          {orders.length === 0 ? (
            <EmptyState title="Bạn chưa có đơn hàng nào." text="Đơn bạn đặt khi đã đăng nhập sẽ hiện ở đây, kèm trạng thái giao hàng.">
              <Link href="/products" className="border border-ink px-5 py-3 text-[13px] tracking-[0.12em]">
                XEM BỘ SƯU TẬP
              </Link>
            </EmptyState>
          ) : (
            <ul className="flex flex-col bg-surface">
              {orders.map((o) => (
                <li key={o.code} className="flex flex-wrap items-center justify-between gap-3 border-b border-line-soft px-6 py-4 last:border-0">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-medium tabular-nums">{o.code}</span>
                    <span className="text-xs text-muted tabular-nums">
                      {formatOrderTime(o.createdAt, true)} · {o.itemCount} sản phẩm · {formatVnd(o.total)}
                    </span>
                    <span className="text-xs text-muted">
                      {PAYMENT_METHOD_LABELS[o.paymentMethod]} · {PAYMENT_STATUS_LABELS[o.paymentStatus]}
                    </span>
                  </div>
                  <OrderStatusBadge status={o.status} />
                </li>
              ))}
            </ul>
          )}
          {orders.length > 0 && (
            <Link href="/order-lookup" className="self-start text-[13px] underline">
              Xem tiến trình giao hàng
            </Link>
          )}
        </div>
      </section>

      <section id="wishlist" className="flex scroll-mt-32 flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <h2 className="text-xs font-medium tracking-eyebrow">WISHLIST ({wishlist.length})</h2>
          <p className="text-sm text-muted">Mẫu bạn đã lưu. Mẫu hết hàng có thể nhắn tin để order.</p>
        </div>
        {wishlist.length === 0 ? (
          <EmptyState title="Chưa có mẫu nào." text="Bấm biểu tượng trái tim ở trang sản phẩm để lưu lại mẫu bạn thích." />
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
            {wishlist.map((p) => (
              <div key={p.id} className="relative">
                <ProductCard product={p} sizes="(min-width: 1024px) 25vw, 50vw" />
                <div className="absolute top-2 right-2">
                  <WishlistButton productId={p.id} saved loginNext="/account" compact />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
