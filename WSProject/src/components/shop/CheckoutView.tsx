"use client";

import Image from "next/image";
import Link from "next/link";
import { startTransition, useActionState, useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { RoadLoader } from "@/components/motion/MiniCar";
import { getCartProductsAction } from "@/server/actions/cart";
import { placeOrderAction } from "@/server/actions/checkout";
import { FormMessage, SelectField, TextAreaField, TextField } from "@/components/ui/fields";
import { useCart } from "@/lib/cart";
import { INITIAL_FORM_STATE } from "@/lib/form-state";
import { formatVnd } from "@/lib/format";
import { PROVINCES, isProvince } from "@/lib/provinces";
import { shippingFeeFor, type ShippingFees } from "@/lib/shipping";
import type { PaymentMethod } from "@/lib/schemas/order";
import { PACKAGING_LABELS, findVariant, type CartProductDTO } from "@/lib/schemas/product";
import type { SavedAddress } from "@/lib/schemas/user";
import { ArrowRightIcon } from "./icons";
import { preorderNote } from "@/lib/preorder";
import { WardField } from "./WardField";
import { SpecPlate } from "./SpecPlate";

type Props = {
  shippingFees: ShippingFees;
  freeShippingThreshold: number | null;
  codEnabled: boolean;
  transferEnabled: boolean;
  // Saved address of a signed-in customer, or null for a guest.
  prefill: (SavedAddress & { email: string }) | null;
  signedIn: boolean;
};

const noopSubscribe = () => () => {};
const PROVINCE_OPTIONS = [{ value: "", label: "Chọn tỉnh / thành phố" }, ...PROVINCES.map((p) => ({ value: p, label: p }))];

// Checkout form + order summary. Prices shown here are fresh from the server, but the server
// recomputes everything again when the order is placed.
export function CheckoutView({
  shippingFees,
  freeShippingThreshold,
  codEnabled,
  transferEnabled,
  prefill,
  signedIn,
}: Props) {
  const lines = useCart();
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [products, setProducts] = useState<Map<string, CartProductDTO> | null>(null);
  const [state, formAction, pending] = useActionState(placeOrderAction, INITIAL_FORM_STATE);
  const errors = state.fieldErrors ?? {};
  const methods = [
    codEnabled && { value: "cod" as const, title: "Thanh toán khi nhận hàng (COD)", text: "Trả tiền mặt cho shipper khi nhận xe." },
    transferEnabled && {
      value: "transfer" as const,
      title: "Chuyển khoản qua mã QR",
      text: "Đặt xong sẽ hiện mã QR của shop. Shop xác nhận đơn khi nhận được tiền.",
    },
  ].filter((m): m is { value: PaymentMethod; title: string; text: string } => !!m);
  const [method, setMethod] = useState<PaymentMethod | undefined>(methods[0]?.value);
  // Shipping depends on the province, so the summary follows the select.
  const [province, setProvince] = useState(prefill && isProvince(prefill.province) ? prefill.province : "");

  const idsKey = [...new Set(lines.map((l) => l.productId))].join(",");
  useEffect(() => {
    if (!idsKey) return;
    let cancelled = false;
    getCartProductsAction(idsKey.split(",")).then((list) => {
      if (!cancelled) setProducts(new Map(list.map((p) => [p.id, p])));
    });
    return () => {
      cancelled = true;
    };
    // Refetch only when the set of products changes, and again after a failed order (stock moved).
  }, [idsKey, state]);

  if (!hydrated || (lines.length > 0 && !products)) return <CheckoutSkeleton />;

  // What can actually be ordered: lines still on sale whose version (Box / Card) has stock,
  // quantities capped at that stock.
  const order = lines.flatMap((line) => {
    const p = products?.get(line.productId);
    const variant = p ? findVariant(p, line.pack) : undefined;
    if (!p || !p.available || !variant?.inStock) return [];
    return [{ product: p, pack: line.pack, price: variant.price, quantity: Math.min(line.quantity, variant.stock) }];
  });
  const adjusted =
    order.length !== lines.length || order.some((o) => o.quantity !== lines.find((l) => l.productId === o.product.id && l.pack === o.pack)?.quantity);

  if (order.length === 0) {
    return (
      <div className="flex flex-col items-start gap-5 border-t border-line pt-10">
        {/* A refused order (e.g. the last item just sold out) empties the list: keep saying why. */}
        <FormMessage message={state.message} />
        <p className="text-[15px] text-muted">Giỏ hàng chưa có mẫu nào đặt được.</p>
        <Link href="/cart" className="bg-ink px-7 py-4 text-[13px] tracking-[0.12em] text-white hover:text-white">
          VỀ GIỎ HÀNG
        </Link>
      </div>
    );
  }

  const subtotal = order.reduce((sum, o) => sum + o.price * o.quantity, 0);
  const shipping = province ? shippingFeeFor(province, subtotal, { shippingFees, freeShippingThreshold }) : null;
  const itemsJson = JSON.stringify(order.map((o) => ({ productId: o.product.id, pack: o.pack, quantity: o.quantity })));

  // Submit through a transition so React does not reset the form when validation fails.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-10 lg:flex-row lg:items-start lg:gap-16" noValidate>
      <input type="hidden" name="items" value={itemsJson} />

      <div className="flex min-w-0 flex-col gap-10 lg:flex-[1.4]">
        {!signedIn && (
          <p className="text-[13px] text-muted">
            Đã có tài khoản?{" "}
            <Link href="/login?next=/checkout" className="text-ink underline">
              Đăng nhập
            </Link>{" "}
            để điền sẵn địa chỉ và xem lại đơn trong tài khoản. Không bắt buộc.
          </p>
        )}

        <fieldset className="flex flex-col gap-5">
          <legend className="mb-5 text-xs font-medium tracking-eyebrow">NGƯỜI NHẬN</legend>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <TextField label="Họ và tên *" name="name" autoComplete="name" defaultValue={prefill?.name} error={errors.name} />
            <TextField label="Số điện thoại *" name="phone" type="tel" autoComplete="tel" defaultValue={prefill?.phone} error={errors.phone} />
          </div>
          <TextField
            label="Email *"
            name="email"
            type="email"
            autoComplete="email"
            defaultValue={prefill?.email}
            hint="Nhận mã đơn và cập nhật trạng thái đơn qua email."
            error={errors.email}
          />
        </fieldset>

        <fieldset className="flex flex-col gap-5">
          <legend className="mb-5 text-xs font-medium tracking-eyebrow">ĐỊA CHỈ GIAO HÀNG</legend>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <SelectField
              label="Tỉnh / Thành phố *"
              name="province"
              options={PROVINCE_OPTIONS}
              value={province}
              onChange={(e) => setProvince(e.target.value)}
              error={errors.province}
            />
            {/* Keyed by province: a ward typed for another province starts over. */}
            <WardField
              key={province}
              province={province}
              label="Phường / Xã *"
              defaultValue={prefill && prefill.province === province ? prefill.ward : ""}
              error={errors.ward}
            />
          </div>
          <TextField
            label="Số nhà, tên đường *"
            name="address"
            autoComplete="street-address"
            defaultValue={prefill?.address}
            error={errors.address}
          />
          <TextAreaField label="Ghi chú cho shop" name="note" rows={2} placeholder="VD: Giao giờ hành chính" error={errors.note} />
        </fieldset>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-5 text-xs font-medium tracking-eyebrow">THANH TOÁN</legend>
          {methods.length === 0 && <p className="text-sm text-accent">Shop đang tạm ngưng nhận đơn trực tuyến.</p>}
          {methods.map((m) => (
            <label
              key={m.value}
              className={`flex cursor-pointer gap-4 border bg-surface p-5 transition-colors ${method === m.value ? "border-ink" : "border-line hover:border-muted"}`}
            >
              <input
                type="radio"
                name="paymentMethod"
                value={m.value}
                checked={method === m.value}
                onChange={() => setMethod(m.value)}
                className="mt-1 size-4 accent-ink"
              />
              <span className="flex flex-col gap-1">
                <span className="text-sm font-medium">{m.title}</span>
                <span className="text-[13px] leading-relaxed text-muted">{m.text}</span>
              </span>
            </label>
          ))}
          {errors.paymentMethod && <span className="text-xs text-accent">{errors.paymentMethod}</span>}
        </fieldset>
      </div>

      <aside className="flex flex-col gap-6 border border-line bg-surface p-6 sm:p-8 lg:sticky lg:top-28 lg:flex-1">
        <h2 className="text-xs font-medium tracking-eyebrow">ĐƠN HÀNG ({order.reduce((s, o) => s + o.quantity, 0)} SẢN PHẨM)</h2>
        <ul className="flex flex-col gap-4">
          {order.map(({ product, pack, price, quantity }) => (
            <li key={`${product.id}:${pack}`} className="group/card flex items-center gap-4">
              <div className="relative aspect-4/3 w-20 shrink-0 overflow-hidden bg-placeholder">
                {product.image ? (
                  <Image src={product.image} alt="" fill sizes="80px" className="object-cover" />
                ) : (
                  <SpecPlate code={product.code} brand={product.brand} />
                )}
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-sm">{product.name}</span>
                <span className="text-xs text-muted tabular-nums">
                  {PACKAGING_LABELS[pack]} · {formatVnd(price)} × {quantity}
                </span>
                {product.isPreorder && (
                  <span className="text-xs text-ink">{preorderNote({ preorder: true, preorderEta: product.preorderEta })}</span>
                )}
              </div>
              <span className="shrink-0 text-sm tabular-nums">{formatVnd(price * quantity)}</span>
            </li>
          ))}
        </ul>
        {order.some((o) => o.product.isPreorder) && (
          <p className="border-l-2 border-ink bg-surface px-4 py-3 text-[13px] leading-relaxed">
            Đơn có hàng <strong className="font-medium">pre-order</strong> (chưa về). Shop giao khi hàng về theo ngày dự kiến ghi ở
            từng mẫu, có thể trễ theo lịch hãng. Bạn sẽ nhận email khi đơn được giao.
          </p>
        )}
        {adjusted && (
          <p className="text-[13px] leading-relaxed text-warning">
            Một số mẫu trong giỏ đã hết hoặc không đủ số lượng nên được bỏ bớt.{" "}
            <Link href="/cart" className="underline">
              Xem giỏ hàng
            </Link>
          </p>
        )}
        <dl className="flex flex-col gap-3 border-t border-line pt-5 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Tạm tính</dt>
            <dd className="tabular-nums">{formatVnd(subtotal)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Phí vận chuyển</dt>
            <dd className="tabular-nums">
              {shipping === null ? (
                <span className="text-muted">Chọn tỉnh / thành để tính</span>
              ) : shipping === 0 ? (
                "Miễn phí"
              ) : (
                formatVnd(shipping)
              )}
            </dd>
          </div>
          <div className="flex justify-between gap-4 border-t border-line pt-4 text-base">
            <dt>Tổng cộng</dt>
            <dd className="text-xl tabular-nums">{formatVnd(subtotal + (shipping ?? 0))}</dd>
          </div>
        </dl>
        <FormMessage message={state.message} />
        <button
          type="submit"
          disabled={pending || methods.length === 0}
          className="btn-sweep inline-flex min-h-13 cursor-pointer items-center justify-center gap-2.5 bg-ink px-6 text-[13px] tracking-[0.12em] text-white disabled:cursor-default disabled:opacity-60"
        >
          {pending ? "ĐANG ĐẶT HÀNG…" : "ĐẶT HÀNG"} <ArrowRightIcon size={16} />
        </button>
        <p className="text-xs leading-relaxed text-muted">
          Shop sẽ gọi hoặc nhắn tin xác nhận trước khi giao. Bạn tra cứu đơn bằng mã đơn và số điện thoại.
        </p>
        <p className="text-xs leading-relaxed text-muted">
          Đặt hàng là bạn đồng ý với{" "}
          <Link href="/policies/returns" target="_blank" className="underline">
            chính sách đổi trả
          </Link>{" "}
          và{" "}
          <Link href="/policies/privacy" target="_blank" className="underline">
            bảo mật thông tin
          </Link>
          .
        </p>
      </aside>
    </form>
  );
}

function CheckoutSkeleton() {
  return (
    <div className="flex flex-col gap-10 lg:flex-row lg:gap-16" aria-hidden="true">
      <div className="flex flex-col gap-5 lg:flex-[1.4]">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-11 bg-placeholder" />
        ))}
      </div>
      <div className="relative h-64 lg:flex-1">
        <RoadLoader />
      </div>
    </div>
  );
}
