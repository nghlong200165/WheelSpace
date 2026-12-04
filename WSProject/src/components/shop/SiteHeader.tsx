import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/ui/Logo";
import { AccountLink, AccountLinkFallback } from "./AccountLink";
import { CartLink } from "./CartLink";
import { MainNav } from "./MainNav";
import { StickyHeader } from "./StickyHeader";
import { SearchIcon } from "./icons";

export function SiteHeader() {
  return (
    <StickyHeader>
      {/* Phones: logo + icons on one row, the menu on a second (scrollable) row. */}
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 pt-3 pb-1 sm:gap-x-10 sm:gap-y-4 sm:px-8 sm:py-5">
        <Link href="/" aria-label="WheelSpace, về trang chủ" className="group py-1 text-[15px]">
          <Logo />
        </Link>
        <MainNav />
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
