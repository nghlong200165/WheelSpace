import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS } from "../cache-tags";
import {
  countProductsByBrand,
  countProductsByStock,
  listPreorderProducts,
  listBrandShowcase,
  getVisibleProductBySlug,
  listBannerProducts,
  listNewArrivals,
  listProductsForStore,
  listRelatedProducts,
  listRareProducts,
  listSitemapProducts,
} from "../services/products";
import { isBrand, type Brand } from "@/lib/brands";
import { CATALOG_PAGE_SIZE, parseCatalogParams, type CatalogFilter } from "@/lib/schemas/catalog";
import type { ProductDTO } from "@/lib/schemas/product";
import { getAbout, getSettings } from "../services/settings";

// Cached storefront reads (Next-specific layer on top of the framework-agnostic services).
// Admin Server Actions call updateTag() with the same tags, so edits show up immediately.

export async function getNewArrivals(limit = 4) {
  "use cache";
  cacheTag(CACHE_TAGS.products);
  cacheLife("hours");
  return listNewArrivals(limit);
}

export async function getBannerProducts(limit = 6) {
  "use cache";
  cacheTag(CACHE_TAGS.products);
  cacheLife("hours");
  return listBannerProducts(limit);
}

export async function getRareProducts(limit = 3) {
  "use cache";
  cacheTag(CACHE_TAGS.products);
  cacheLife("hours");
  return listRareProducts(limit);
}

export async function getPreorderProducts(limit = 8) {
  "use cache";
  cacheTag(CACHE_TAGS.products);
  cacheLife("hours");
  return listPreorderProducts(limit);
}

// Status tabs on /products ("Tất cả · Sẵn hàng · Pre-order").
export async function getStockCounts(filter: CatalogFilter) {
  "use cache";
  cacheTag(CACHE_TAGS.products);
  cacheLife("hours");
  return countProductsByStock(filter);
}

// One cache entry per normalized filter (the filter object is the cache key).
export async function getCatalog(filter: CatalogFilter) {
  "use cache";
  cacheTag(CACHE_TAGS.products);
  cacheLife("hours");
  return listProductsForStore(filter, CATALOG_PAGE_SIZE);
}

export async function getBrandCounts(filter: CatalogFilter) {
  "use cache";
  cacheTag(CACHE_TAGS.products);
  cacheLife("hours");
  return countProductsByBrand(filter);
}

// Header "Hãng xe" menu: every brand with visible products, A to Z, "Khác" last.
export async function getNavBrands(): Promise<{ brand: Brand; count: number }[]> {
  "use cache";
  cacheTag(CACHE_TAGS.products);
  cacheLife("hours");
  const counts = await countProductsByBrand(parseCatalogParams({}));
  return Object.entries(counts)
    .filter((entry): entry is [Brand, number] => isBrand(entry[0]))
    .map(([brand, count]) => ({ brand, count }))
    .sort((a, b) => (a.brand === "Khác" ? 1 : b.brand === "Khác" ? -1 : a.brand.localeCompare(b.brand)));
}

export async function getBrandShowcase(limit = 8) {
  "use cache";
  cacheTag(CACHE_TAGS.products);
  cacheLife("hours");
  return listBrandShowcase(limit);
}

export async function getProductBySlug(slug: string) {
  "use cache";
  cacheTag(CACHE_TAGS.products);
  cacheLife("hours");
  return getVisibleProductBySlug(slug);
}

export async function getSitemapProducts() {
  "use cache";
  cacheTag(CACHE_TAGS.products);
  cacheLife("hours");
  return listSitemapProducts();
}

export async function getRelatedProducts(product: Pick<ProductDTO, "id" | "brand" | "rarity">, limit = 4) {
  "use cache";
  cacheTag(CACHE_TAGS.products);
  cacheLife("hours");
  return listRelatedProducts(product, limit);
}

export async function getStoreSettings() {
  "use cache";
  cacheTag(CACHE_TAGS.settings);
  cacheLife("hours");
  return getSettings();
}

// /about. Same tag as the settings: both live in the settings document.
export async function getShopAbout() {
  "use cache";
  cacheTag(CACHE_TAGS.settings);
  cacheLife("hours");
  return getAbout();
}
