import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { MessengerButton } from "@/components/shop/MessengerButton";
import { NotFoundView } from "@/components/shop/NotFoundView";
import { SiteFooter } from "@/components/shop/SiteFooter";
import { SiteHeader } from "@/components/shop/SiteHeader";
import { getShopAbout, getStoreSettings } from "@/server/queries/storefront";

export const metadata: Metadata = { title: "Không tìm thấy trang" };

// Any unknown URL. Rendered outside the (shop) layout, so it brings the shop header and footer itself.
// The page is prerendered as static at build time, and a static route must not read the database
// then (Atlas is unreachable from the build, see the sitemap): the parts that need it wait for a
// request and stream in.
export default function NotFound() {
  return (
    <>
      <SiteHeader />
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

async function Footer() {
  const [settings, about] = await Promise.all([getStoreSettings(), getShopAbout()]);
  return (
    <>
      <SiteFooter settings={settings} about={about} />
      <MessengerButton url={settings.messengerUrl} />
    </>
  );
}
