"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { AdminRole } from "@/lib/schemas/admin";

// ownerOnly links are hidden from staff (the pages also refuse them on the server).
const LINKS = [
  { href: "/admin/products", label: "Sản phẩm" },
  { href: "/admin/orders", label: "Đơn hàng" },
  { href: "/admin/stats", label: "Thống kê", ownerOnly: true },
  { href: "/admin/customers", label: "Khách hàng", ownerOnly: true },
  { href: "/admin/settings", label: "Cài đặt", ownerOnly: true },
  { href: "/admin/about", label: "Giới thiệu shop", ownerOnly: true },
  { href: "/admin/staff", label: "Nhân viên", ownerOnly: true },
  { href: "/admin/account", label: "Tài khoản của tôi" },
];

// role null = not known yet (streaming fallback): only the links everyone can use.
export function NavLinks({ pathname, role }: { pathname: string | null; role: AdminRole | null }) {
  return LINKS.filter((link) => !link.ownerOnly || role === "owner").map((link) => {
    const active = !!pathname?.startsWith(link.href);
    return (
      <Link
        key={link.href}
        href={link.href}
        aria-current={active ? "page" : undefined}
        className={`px-3 py-3 text-sm ${active ? "bg-ground font-medium" : ""}`}
      >
        {link.label}
      </Link>
    );
  });
}

// The pathname is only known at request time, so this part streams in behind a Suspense boundary.
export function ActiveNavLinks({ role }: { role: AdminRole | null }) {
  return <NavLinks pathname={usePathname()} role={role} />;
}
