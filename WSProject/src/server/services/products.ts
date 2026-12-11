import "server-only";
import { Types, isValidObjectId, mongo } from "mongoose";
import { connectDb } from "../db";
import { Product, type ProductDoc } from "../models/Product";
import { storage } from "../integrations/storage";
import { ServiceError } from "./errors";
import {
  MAX_PRODUCT_IMAGES,
  PACKAGINGS,
  type Variant,
  type CartProductDTO,
  type Condition,
  type ProductDTO,
  type ProductInput,
  type Rarity,
} from "@/lib/schemas/product";
import { STOCK_FILTERS, type CatalogFilter, type StockFilter } from "@/lib/schemas/catalog";
import { etaSortKey } from "@/lib/preorder";
import { isBrand, type Brand } from "@/lib/brands";
import { productSlug, slugify } from "@/lib/slug";
import { normalizeMgtNumber, productSku } from "@/lib/sku";

type LeanProduct = ProductDoc & { _id: Types.ObjectId; createdAt: Date; updatedAt: Date };

// Packaging versions as stored; documents from before versions read as one Box version.
export function variantsOf(doc: Pick<LeanProduct, "variants" | "price" | "stock">): Variant[] {
  const stored = doc.variants?.length ? doc.variants : [{ kind: "box", price: doc.price, stock: doc.stock }];
  return PACKAGINGS.flatMap((kind) => {
    const v = stored.find((x) => x.kind === kind);
    return v ? [{ kind, price: v.price, stock: v.stock ?? 0, inStock: (v.stock ?? 0) > 0 }] : [];
  });
}

function toDTO(doc: LeanProduct): ProductDTO {
  const variants = variantsOf(doc);
  const prices = variants.map((v) => v.price);
  return {
    id: doc._id.toString(),
    code: doc.code,
    mgtNumber: doc.mgtNumber ?? "",
    name: doc.name,
    // Older documents may hold a brand outside the fixed list; show them as "Khác".
    brand: isBrand(doc.brand ?? "") ? (doc.brand as Brand) : "Khác",
    variants,
    price: Math.min(...prices),
    maxPrice: Math.max(...prices),
    rarity: doc.rarity as Rarity,
    condition: doc.condition as Condition,
    stock: variants.reduce((sum, v) => sum + v.stock, 0),
    inStock: variants.some((v) => v.inStock),
    conditionNote: doc.conditionNote ?? "",
    description: doc.description ?? "",
    images: [...(doc.images ?? [])],
    isVisible: doc.isVisible ?? true,
    isNewArrival: doc.isNewArrival ?? false,
    isFeatured: doc.isFeatured ?? false,
    isPreorder: doc.isPreorder ?? false,
    preorderEta: doc.preorderEta ?? "",
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

// Form input -> stored fields: the versions, and the product-level `price` / `stock` (lowest price,
// units of all versions) that sorting and filtering use (models/Product.ts).
function toDoc({ variants, ...rest }: ProductInput) {
  const ordered = PACKAGINGS.flatMap((kind) => variants.filter((v) => v.kind === kind));
  return {
    ...rest,
    variants: ordered.map((v) => ({ kind: v.kind, price: v.price, stock: v.stock })),
    price: Math.min(...ordered.map((v) => v.price)),
    stock: ordered.reduce((sum, v) => sum + v.stock, 0),
  };
}

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isDuplicateKeyError(err: unknown): boolean {
  return err instanceof mongo.MongoServerError && err.code === 11000;
}

function duplicateSkuError(code: string): ServiceError {
  return new ServiceError(`Đã có sản phẩm ${code}. Hãy tăng tồn kho ở sản phẩm đó.`, "mgtNumber");
}

// Name or code contains the text; a model number typed any way ("mgt 512", "512") also finds every
// version of that model (MGT00512-N, MGT00512-CH-N…).
function searchQuery(q: string): Record<string, unknown>[] {
  const pattern = new RegExp(escapeRegex(q), "i");
  const or: Record<string, unknown>[] = [{ name: pattern }, { code: pattern }];
  const mgtNumber = normalizeMgtNumber(q);
  if (mgtNumber) or.push({ mgtNumber });
  return or;
}

// SKU from the form input. A product created before SKUs keeps its old code until a number is
// entered. Fails early when another product already has the SKU, so the admin gets a clear message
// (the unique index still guards against races).
async function skuFor(input: ProductInput, existing?: LeanProduct): Promise<string> {
  if (!input.mgtNumber) {
    if (existing && !existing.mgtNumber) return existing.code;
    throw new ServiceError("Nhập số Mini GT", "mgtNumber");
  }
  const code = productSku(input.mgtNumber, input.rarity, input.condition);
  const taken = await Product.exists({ code, ...(existing ? { _id: { $ne: existing._id } } : {}) });
  if (taken) throw duplicateSkuError(code);
  return code;
}

async function uploadAll(files: File[]): Promise<string[]> {
  const urls: string[] = [];
  try {
    for (const file of files) urls.push(await storage().saveImage(file, "products"));
    return urls;
  } catch (err) {
    await deleteImages(urls);
    throw err;
  }
}

function deleteImages(urls: string[]): Promise<void> {
  return storage().deleteImages(urls);
}

export type AdminProductFilter = { q?: string; rarity?: Rarity; condition?: Condition };

export async function listProductsForAdmin(filter: AdminProductFilter = {}): Promise<ProductDTO[]> {
  await connectDb();
  const query: Record<string, unknown> = {};
  if (filter.q) query.$or = searchQuery(filter.q);
  if (filter.rarity) query.rarity = filter.rarity;
  if (filter.condition) query.condition = filter.condition;

  const docs = await Product.find(query).sort({ createdAt: -1 }).lean<LeanProduct[]>();
  return docs.map(toDTO);
}

// Storefront: products flagged "Mới về"; falls back to the latest visible products if none are flagged.
// Pre-orders have not arrived, so they are never "mới về" (they have their own home section).
export async function listNewArrivals(limit: number): Promise<ProductDTO[]> {
  await connectDb();
  const arrived = { isVisible: true, isPreorder: { $ne: true } };
  let docs = await Product.find({ ...arrived, isNewArrival: true })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean<LeanProduct[]>();
  if (docs.length === 0) {
    docs = await Product.find(arrived).sort({ createdAt: -1 }).limit(limit).lean<LeanProduct[]>();
  }
  return docs.map(toDTO);
}

// Storefront hero slider: products ticked "Hiện trên banner"; falls back to new arrivals.
// Only visible products that have at least one image.
export async function listBannerProducts(limit: number): Promise<ProductDTO[]> {
  await connectDb();
  const withImage = { isVisible: true, "images.0": { $exists: true } };
  let docs = await Product.find({ ...withImage, isFeatured: true })
    .sort({ updatedAt: -1 })
    .limit(limit)
    .lean<LeanProduct[]>();
  if (docs.length === 0) {
    docs = await Product.find({ ...withImage, isNewArrival: true }).sort({ createdAt: -1 }).limit(limit).lean<LeanProduct[]>();
  }
  return docs.map(toDTO);
}

// Storefront: visible Chase / Limited products, in stock first.
export async function listRareProducts(limit: number): Promise<ProductDTO[]> {
  await connectDb();
  const docs = await Product.find({ isVisible: true, rarity: { $in: ["chase", "limited"] } })
    .sort({ stock: -1, createdAt: -1 })
    .limit(limit)
    .lean<LeanProduct[]>();
  return docs.map(toDTO);
}

// Each storefront stock status as a query. Pre-orders are their own status whether or not they still
// take orders, so "in" and "out" only cover products that have arrived.
const STOCK_QUERIES: Record<StockFilter, Record<string, unknown>> = {
  in: { isPreorder: { $ne: true }, stock: { $gt: 0 } },
  preorder: { isPreorder: true },
  out: { isPreorder: { $ne: true }, stock: 0 },
};

// MongoDB query for the storefront filters (visible products only).
function storeQuery(filter: CatalogFilter, { ignoreBrands = false, ignoreStock = false } = {}): Record<string, unknown> {
  const query: Record<string, unknown> = { isVisible: true };
  const and: Record<string, unknown>[] = [];
  if (filter.q) and.push({ $or: searchQuery(filter.q) });
  if (filter.rarities.length) query.rarity = { $in: filter.rarities };
  if (!ignoreBrands && filter.brands.length) query.brand = { $in: filter.brands };
  if (filter.conditions.length) query.condition = { $in: filter.conditions };
  // Models with that packaging version; one without versions stored is a Box (see variantsOf).
  // Both ticked = no filter.
  if (filter.packs.length === 1) {
    and.push(filter.packs[0] === "box" ? { $or: [{ "variants.kind": "box" }, { "variants.0": { $exists: false } }] } : { "variants.kind": "card" });
  }
  // Every status ticked, or none = no stock filter.
  if (!ignoreStock && filter.stock.length > 0 && filter.stock.length < STOCK_FILTERS.length) {
    and.push({ $or: filter.stock.map((s) => STOCK_QUERIES[s]) });
  }
  if (and.length) query.$and = and;
  return query;
}

// Storefront status tabs: how many products each status would show under the other active filters.
export async function countProductsByStock(filter: CatalogFilter): Promise<Record<StockFilter | "all", number>> {
  await connectDb();
  const base = storeQuery(filter, { ignoreStock: true });
  const [all, ...counts] = await Promise.all([
    Product.countDocuments(base),
    ...STOCK_FILTERS.map((s) => Product.countDocuments({ $and: [base, STOCK_QUERIES[s]] })),
  ]);
  return { all, ...Object.fromEntries(STOCK_FILTERS.map((s, i) => [s, counts[i]])) } as Record<StockFilter | "all", number>;
}

// Home "Hàng sắp về": visible pre-orders, soonest release first (unannounced last), then newest.
export async function listPreorderProducts(limit: number): Promise<ProductDTO[]> {
  await connectDb();
  const docs = await Product.find({ isVisible: true, isPreorder: true }).sort({ createdAt: -1 }).limit(60).lean<LeanProduct[]>();
  return docs
    .map(toDTO)
    .sort((a, b) => etaSortKey(a.preorderEta).localeCompare(etaSortKey(b.preorderEta)))
    .slice(0, limit);
}

// Storefront product list: visible products only, filtered / sorted / paginated.
export async function listProductsForStore(
  filter: CatalogFilter,
  pageSize: number,
): Promise<{ items: ProductDTO[]; total: number; page: number; pageCount: number }> {
  await connectDb();
  const query = storeQuery(filter);

  const sort: Record<string, 1 | -1> =
    filter.sort === "price_asc"
      ? { price: 1, _id: 1 }
      : filter.sort === "price_desc"
        ? { price: -1, _id: -1 }
        : { createdAt: -1, _id: -1 };

  const total = await Product.countDocuments(query);
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(filter.page, pageCount);
  const docs = await Product.find(query)
    .sort(sort)
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .lean<LeanProduct[]>();
  return { items: docs.map(toDTO), total, page, pageCount };
}

// Storefront product page: hidden or unknown products are "not found".
// Storefront product page. The slug ends with the slugified code, so this matches every tail of the
// slug against the codes and keeps the longest hit: renamed products still resolve from old links.
// Old /products/<id> links resolve too; the page redirects both to the current slug.
export async function getVisibleProductBySlug(slug: string): Promise<ProductDTO | null> {
  if (slug.length > 200) return null;
  await connectDb();
  if (/^[a-f0-9]{24}$/.test(slug)) {
    const doc = await Product.findOne({ _id: slug, isVisible: true }).lean<LeanProduct>();
    if (doc) return toDTO(doc);
  }
  // slugify leaves only [a-z0-9-], so the tails are safe inside the patterns below.
  const parts = slugify(slug).split("-").filter(Boolean);
  const tails = parts.map((_, i) => parts.slice(i).join("-"));
  if (tails.length === 0) return null;
  // Codes are free text ("MGT 001", "mgt-001"): any run of other characters stands for one "-".
  const patterns = tails.map((tail) => new RegExp(`^[^a-z0-9]*${tail.split("-").join("[^a-z0-9]+")}[^a-z0-9]*$`, "i"));
  const docs = await Product.find({ isVisible: true, code: { $in: patterns } }).lean<LeanProduct[]>();
  const best = tails.map((tail) => docs.find((d) => slugify(d.code) === tail)).find(Boolean);
  return best ? toDTO(best) : null;
}

// "Có thể bạn cũng thích": same brand first, then same rarity, then newest; in-stock first.
export async function listRelatedProducts(product: Pick<ProductDTO, "id" | "brand" | "rarity">, limit: number): Promise<ProductDTO[]> {
  await connectDb();
  const docs = await Product.aggregate<LeanProduct>([
    { $match: { isVisible: true, _id: { $ne: new Types.ObjectId(product.id) } } },
    {
      $addFields: {
        _score: {
          $add: [
            { $cond: [{ $eq: ["$brand", product.brand] }, 4, 0] },
            { $cond: [{ $eq: ["$rarity", product.rarity] }, 2, 0] },
            { $cond: [{ $gt: ["$stock", 0] }, 1, 0] },
          ],
        },
      },
    },
    { $sort: { _score: -1, createdAt: -1 } },
    { $limit: limit },
    { $project: { _score: 0 } },
  ]);
  return docs.map(toDTO);
}

// Storefront brand chips: number of matching products per brand under the other active filters
// (so the counts say what a click would show).
export async function countProductsByBrand(filter: CatalogFilter): Promise<Record<string, number>> {
  await connectDb();
  const rows = await Product.aggregate<{ _id: string; count: number }>([
    { $match: storeQuery(filter, { ignoreBrands: true }) },
    { $group: { _id: "$brand", count: { $sum: 1 } } },
  ]);
  return Object.fromEntries(rows.filter((r) => r._id).map((r) => [r._id, r.count]));
}

// Home "Mua theo hãng" tiles: brands with the most visible products, each with the cover of its
// newest product that has a picture (empty when none has). "Khác" and unknown makers are left out.
export async function listBrandShowcase(limit: number): Promise<{ brand: Brand; count: number; image: string }[]> {
  await connectDb();
  const rows = await Product.aggregate<{ _id: string; count: number; covers: (string | null)[] }>([
    { $match: { isVisible: true } },
    { $sort: { createdAt: -1 } },
    {
      $group: {
        _id: "$brand",
        count: { $sum: 1 },
        covers: { $push: { $ifNull: [{ $arrayElemAt: ["$images", 0] }, null] } },
      },
    },
  ]);
  return rows
    .filter((r) => isBrand(r._id ?? "") && r._id !== "Khác")
    .sort((a, b) => b.count - a.count || a._id.localeCompare(b._id))
    .slice(0, limit)
    .map((r) => ({ brand: r._id as Brand, count: r.count, image: r.covers.find((c) => c) ?? "" }));
}

// Storefront: visible products for the given ids, in the same order (e.g. a wishlist).
export async function listVisibleProductsByIds(ids: string[]): Promise<ProductDTO[]> {
  const valid = ids.filter((id) => isValidObjectId(id));
  if (valid.length === 0) return [];
  await connectDb();
  const docs = await Product.find({ _id: { $in: valid }, isVisible: true }).lean<LeanProduct[]>();
  const byId = new Map(docs.map((d) => [d._id.toString(), d]));
  return valid.flatMap((id) => {
    const doc = byId.get(id);
    return doc ? [toDTO(doc)] : [];
  });
}

// Storefront cart: current price and stock for the given ids. Hidden products are returned too
// (available: false) so the cart can say why they can't be bought; deleted ids are just missing.
export async function listCartProducts(ids: string[]): Promise<CartProductDTO[]> {
  const valid = [...new Set(ids.filter((id) => isValidObjectId(id)))];
  if (valid.length === 0) return [];
  await connectDb();
  const docs = await Product.find({ _id: { $in: valid } })
    .select("code name brand price stock variants images isVisible isPreorder preorderEta")
    .lean<LeanProduct[]>();
  return docs.map((doc) => {
    const available = doc.isVisible ?? true;
    return {
      id: doc._id.toString(),
      code: doc.code,
      name: doc.name,
      brand: isBrand(doc.brand ?? "") ? (doc.brand as Brand) : "Khác",
      // A hidden product can't be bought in any version.
      variants: variantsOf(doc).map((v) => (available ? v : { ...v, stock: 0, inStock: false })),
      isPreorder: doc.isPreorder ?? false,
      preorderEta: doc.preorderEta ?? "",
      image: doc.images?.[0] ?? null,
      available,
    };
  });
}

// sitemap.xml: every visible product's current slug and last edit.
export async function listSitemapProducts(): Promise<{ slug: string; updatedAt: string }[]> {
  await connectDb();
  const docs = await Product.find({ isVisible: true })
    .select("name code updatedAt")
    .sort({ updatedAt: -1 })
    .lean<LeanProduct[]>();
  return docs.map((d) => ({ slug: productSlug(d), updatedAt: d.updatedAt.toISOString() }));
}

export async function getProductStats(): Promise<{ total: number; outOfStock: number; preorder: number; hidden: number }> {
  await connectDb();
  const [total, outOfStock, preorder, hidden] = await Promise.all([
    Product.countDocuments(),
    Product.countDocuments(STOCK_QUERIES.out),
    Product.countDocuments(STOCK_QUERIES.preorder),
    Product.countDocuments({ isVisible: false }),
  ]);
  return { total, outOfStock, preorder, hidden };
}

export async function getProductById(id: string): Promise<ProductDTO | null> {
  if (!isValidObjectId(id)) return null;
  await connectDb();
  const doc = await Product.findById(id).lean<LeanProduct>();
  return doc ? toDTO(doc) : null;
}

// input.images is ignored on create: a new product only has the uploaded files.
export async function createProduct(input: ProductInput, newImages: File[]): Promise<ProductDTO> {
  if (newImages.length > MAX_PRODUCT_IMAGES) {
    throw new ServiceError(`Tối đa ${MAX_PRODUCT_IMAGES} ảnh`, "images");
  }
  await connectDb();
  const code = await skuFor(input);
  const uploaded = await uploadAll(newImages);
  try {
    const doc = await Product.create({ ...toDoc(input), code, images: uploaded });
    return toDTO(doc.toObject() as LeanProduct);
  } catch (err) {
    await deleteImages(uploaded);
    if (isDuplicateKeyError(err)) throw duplicateSkuError(code);
    throw err;
  }
}

// input.images = existing images to keep, in display order (first = cover). New files are appended.
export async function updateProduct(id: string, input: ProductInput, newImages: File[]): Promise<ProductDTO> {
  if (!isValidObjectId(id)) throw new ServiceError("Không tìm thấy sản phẩm");
  await connectDb();
  const existing = await Product.findById(id).lean<LeanProduct>();
  if (!existing) throw new ServiceError("Không tìm thấy sản phẩm");

  // Only keep images that really belong to this product.
  const kept = input.images.filter((url) => existing.images.includes(url));
  if (kept.length + newImages.length > MAX_PRODUCT_IMAGES) {
    throw new ServiceError(`Tối đa ${MAX_PRODUCT_IMAGES} ảnh`, "images");
  }

  const code = await skuFor(input, existing);
  const uploaded = await uploadAll(newImages);
  try {
    const doc = await Product.findByIdAndUpdate(
      id,
      { ...toDoc(input), code, images: [...kept, ...uploaded] },
      { returnDocument: "after", runValidators: true },
    ).lean<LeanProduct>();
    if (!doc) throw new ServiceError("Không tìm thấy sản phẩm");
    await deleteImages(existing.images.filter((url) => !kept.includes(url)));
    return toDTO(doc);
  } catch (err) {
    await deleteImages(uploaded);
    if (isDuplicateKeyError(err)) throw duplicateSkuError(code);
    throw err;
  }
}

export async function deleteProduct(id: string): Promise<void> {
  if (!isValidObjectId(id)) throw new ServiceError("Không tìm thấy sản phẩm");
  await connectDb();
  const doc = await Product.findByIdAndDelete(id).lean<LeanProduct>();
  if (!doc) throw new ServiceError("Không tìm thấy sản phẩm");
  await deleteImages(doc.images);
}
