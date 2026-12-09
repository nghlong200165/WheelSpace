import { Suspense } from "react";
import { RevealObserver } from "@/components/motion/RevealObserver";
import { RouteProgress } from "@/components/motion/RouteProgress";
import { AdminBar } from "@/components/shop/AdminBar";
import { CartToast } from "@/components/shop/CartToast";
import { MessengerButton } from "@/components/shop/MessengerButton";
import { SiteFooter } from "@/components/shop/SiteFooter";
import { SiteHeader } from "@/components/shop/SiteHeader";
import { pickContactSettings } from "@/lib/contact-links";
import { getNavBrands, getShopAbout, getStoreSettings } from "@/server/queries/storefront";

export default async function ShopLayout({ children }: LayoutProps<"/">) {
  const [settings, about, brands] = await Promise.all([getStoreSettings(), getShopAbout(), getNavBrands()]);
  return (
    <>
      {/* Reads the search params, which are only known at request time. */}
      <Suspense>
        <RouteProgress />
      </Suspense>
      {/* Admins only; reads the admin cookie, so it streams in. */}
      <Suspense>
        <AdminBar />
      </Suspense>
      <SiteHeader brands={brands} contact={pickContactSettings(settings)} />
      <main data-shop-main className="flex flex-1 flex-col">
        {children}
      </main>
      <SiteFooter settings={settings} about={about} />
      <MessengerButton url={settings.messengerUrl} />
      <CartToast />
      <RevealObserver />
    </>
  );
}
