import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { MessengerButton } from "@/components/shop/MessengerButton";
import { NotFoundView } from "@/components/shop/NotFoundView";
import { SiteFooter } from "@/components/shop/SiteFooter";
import { SiteHeader } from "@/components/shop/SiteHeader";
import { pickContactSettings } from "@/lib/contact-links";
import { DEFAULT_SETTINGS } from "@/lib/schemas/settings";
import { getNavBrands, getShopAbout, getStoreSettings } from "@/server/queries/storefront";

export const metadata: Metadata = { title: "Không tìm thấy trang" };

// Any unknown URL. Rendered outside the (shop) layout, so it brings the shop header and footer itself.
// The page is prerendered as static at build time, and a static route must not read the database
// then (Atlas is unreachable from the build, see the sitemap): the parts that need it wait for a
// request and stream in. Until then the header shows without the brands and contact links.
export default function NotFound() {
  return (
    <>
      <Suspense fallback={<SiteHeader brands={[]} contact={pickContactSettings(DEFAULT_SETTINGS)} />}>
        <AtRequest>
          <Header />
        </AtRequest>
      </Suspense>
      <main className="flex flex-1 flex-col">
        <Suspense>
          <AtRequest>
            <NotFoundView />
          </AtRequest>
        </Suspense>
      </main>
      <Suspense>
        <AtRequest>
          <Footer />
        </AtRequest>
      </Suspense>
    </>
  );
}

async function AtRequest({ children }: { children: React.ReactNode }) {
  await connection();
  return children;
}

async function Header() {
  const [settings, brands] = await Promise.all([getStoreSettings(), getNavBrands()]);
  return <SiteHeader brands={brands} contact={pickContactSettings(settings)} />;
}

async function Footer() {
  const [settings, about] = await Promise.all([getStoreSettings(), getShopAbout()]);
  return (
    <>
      <SiteFooter settings={settings} about={about} />
      <MessengerButton url={settings.messengerUrl} />
    </>
  );
}
