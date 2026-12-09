import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/ui/Logo";
import { contactLinks, type ContactSettings } from "@/lib/contact-links";
import type { NavBrand } from "@/lib/nav";
import { POLICIES } from "@/lib/policies";
import { AccountLink, AccountLinkFallback } from "./AccountLink";
import { CartLink } from "./CartLink";
import { MainNav } from "./MainNav";
import { MobileMenu } from "./MobileMenu";
import { StickyHeader } from "./StickyHeader";
import { SearchIcon } from "./icons";

const POLICY_LINKS = POLICIES.map((p) => ({ href: `/policies/${p.slug}`, label: p.title }));

// One row everywhere. Below lg: ☰ (drawer), logo, icons. lg and up: logo, menu with "Hãng xe" panel, icons.
export function SiteHeader({ brands, contact }: { brands: NavBrand[]; contact: ContactSettings }) {
  return (
    <StickyHeader>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-x-2 px-4 py-1.5 sm:gap-x-6 sm:px-8 lg:py-4 xl:gap-x-10">
        <div className="flex items-center gap-1">
          <MobileMenu brands={brands} policies={POLICY_LINKS} contacts={contactLinks(contact)} />
          {/* Slightly smaller on the narrowest phones (360px), so ☰, logo and the three icons fit on one row. */}
          <Link href="/" aria-label="WheelSpace, về trang chủ" className="group py-1 text-[13px] min-[400px]:text-[15px]">
            <Logo />
          </Link>
        </div>
        <MainNav brands={brands} />
        <div className="-mr-3 flex items-center sm:mr-0 sm:gap-4">
          <Link href="/products" aria-label="Tìm kiếm" className="flex p-3">
            <SearchIcon />
          </Link>
          <Suspense fallback={<AccountLinkFallback />}>
            <AccountLink />
          </Suspense>
          <CartLink />
        </div>
      </div>
    </StickyHeader>
  );
}
