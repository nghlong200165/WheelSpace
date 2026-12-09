import type { Metadata } from "next";
import { Suspense, type ComponentProps } from "react";
import { CheckoutView } from "@/components/shop/CheckoutView";
import { getCurrentCustomer } from "@/server/auth/customer-session";
import { getStoreSettings } from "@/server/queries/storefront";

export const metadata: Metadata = { title: "Đặt hàng", robots: { index: false } };

type ShopProps = Omit<ComponentProps<typeof CheckoutView>, "prefill" | "signedIn">;

export default async function CheckoutPage() {
  const settings = await getStoreSettings();
  const shop: ShopProps = {
    shippingFees: settings.shippingFees,
    freeShippingThreshold: settings.freeShippingThreshold,
    codEnabled: settings.codEnabled,
    // A transfer needs the QR code to show after ordering.
    transferEnabled: settings.transferEnabled && !!settings.bankQrImage,
  };

  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-10 px-4 py-14 sm:px-8">
      <div className="flex flex-col gap-3">
        <span className="text-xs tracking-[0.2em] text-muted">ĐẶT HÀNG</span>
        <h1 className="text-4xl font-light tracking-tight">Thông tin giao hàng</h1>
      </div>
      {/* Reads the session cookie to pre-fill a signed-in customer's address: streams in. */}
      <Suspense fallback={<CheckoutView {...shop} prefill={null} signedIn={false} />}>
        <CheckoutForCustomer {...shop} />
      </Suspense>
    </div>
  );
}

async function CheckoutForCustomer(shop: ShopProps) {
  const user = await getCurrentCustomer();
  const prefill = user
    ? {
        name: user.address?.name ?? user.name,
        phone: user.address?.phone ?? user.phone ?? "",
        province: user.address?.province ?? "",
        ward: user.address?.ward ?? "",
        address: user.address?.address ?? "",
        email: user.email ?? "",
      }
    : null;
  return <CheckoutView {...shop} prefill={prefill} signedIn={!!user} />;
}
