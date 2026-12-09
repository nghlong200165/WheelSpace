import type { Brand } from "@/lib/brands";

// Storefront menu, shared by the desktop bar and the mobile drawer. "Hãng xe" sits after "Sản phẩm".
export const NAV_LINKS = [
  { href: "/products", label: "Sản phẩm" },
  { href: "/products?stock=preorder", label: "Pre-order" },
  { href: "/products?rarity=rare", label: "Chase & Limited" },
  { href: "/order-lookup", label: "Tra cứu đơn" },
  { href: "/about", label: "Giới thiệu" },
] as const;

export type NavBrand = { brand: Brand; count: number };

export const brandHref = (brand: Brand) => `/products?brand=${encodeURIComponent(brand)}`;
