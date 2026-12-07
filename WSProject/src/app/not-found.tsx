import type { Metadata } from "next";
import { MessengerButton } from "@/components/shop/MessengerButton";
import { NotFoundView } from "@/components/shop/NotFoundView";
import { SiteFooter } from "@/components/shop/SiteFooter";
import { SiteHeader } from "@/components/shop/SiteHeader";
import { getShopAbout, getStoreSettings } from "@/server/queries/storefront";

export const metadata: Metadata = { title: "Không tìm thấy trang" };

// Any unknown URL. Rendered outside the (shop) layout, so it brings the shop header and footer itself.
export default async function NotFound() {
  const [settings, about] = await Promise.all([getStoreSettings(), getShopAbout()]);
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col">
        <NotFoundView />
      </main>
      <SiteFooter settings={settings} about={about} />
      <MessengerButton url={settings.messengerUrl} />
    </>
  );
}
