"use server";

import { getCatalog } from "../queries/storefront";
import { parseCatalogParams } from "@/lib/schemas/catalog";
import { productHref } from "@/lib/slug";

export type SearchHit = {
  id: string;
  href: string;
  name: string;
  code: string;
  brand: string;
  price: number;
  image: string | null;
  // "Hết hàng" / "Pre-order" shown next to the price; "" when it can be bought now.
  status: string;
};

// Header search suggestions: the same search as /products?q= (name, SKU, Mini GT number typed any
// way), from the cached catalog page, so typing fast costs little.
export async function searchProductsAction(query: string): Promise<{ hits: SearchHit[]; total: number }> {
  const q = query.trim().slice(0, 80);
  if (q.length < 2) return { hits: [], total: 0 };
  const { items, total } = await getCatalog(parseCatalogParams({ q }));
  return {
    total,
    hits: items.slice(0, 6).map((p) => ({
      id: p.id,
      href: productHref(p),
      name: p.name,
      code: p.code,
      brand: p.brand,
      price: p.price,
      image: p.images[0] ?? null,
      status: p.isPreorder ? "Pre-order" : p.inStock ? "" : "Hết hàng",
    })),
  };
}
