import { z } from "zod";
import { BRANDS } from "../brands";
import { ETA_PATTERN } from "../preorder";
import { normalizeMgtNumber } from "../sku";

export const MAX_PRODUCT_IMAGES = 10;

export const RARITIES = ["normal", "chase", "limited"] as const;
export const CONDITIONS = ["new", "like_new", "used"] as const;

export type Rarity = (typeof RARITIES)[number];
export type Condition = (typeof CONDITIONS)[number];

export const RARITY_LABELS: Record<Rarity, string> = {
  normal: "Thường",
  chase: "Chase",
  limited: "Limited",
};

export const CONDITION_LABELS: Record<Condition, string> = {
  new: "New",
  like_new: "Lướt",
  used: "Used",
};

// Packaging versions of one model (decision 2026-12-09): each has its own price and stock count.
export const PACKAGINGS = ["box", "card"] as const;
export type Packaging = (typeof PACKAGINGS)[number];

export const PACKAGING_LABELS: Record<Packaging, string> = { box: "Box", card: "Card" };
export const PACKAGING_HINTS: Record<Packaging, string> = { box: "Hộp giấy", card: "Vỉ nhựa (blister)" };

export const variantSchema = z.object({
  kind: z.enum(PACKAGINGS),
  price: z.coerce.number({ error: "Nhập giá" }).int().min(0, "Giá không hợp lệ"),
  // Units on hand (for a pre-order: places left). Orders take from it, cancelling gives back.
  stock: z.coerce.number({ error: "Nhập số lượng" }).int().min(0, "Số lượng không hợp lệ"),
});
export type VariantInput = z.infer<typeof variantSchema>;
// As read back: `inStock` is stock > 0.
export type Variant = VariantInput & { inStock: boolean };

// Input accepted by the admin "create/update product" form.
export const productInputSchema = z.object({
  // Mini GT number on the box; the SKU (code) is built from it, see src/lib/sku.ts. Empty is only
  // accepted for products created before SKUs, which then keep their old code (checked in the service).
  mgtNumber: z
    .string()
    .trim()
    .refine((v) => v === "" || normalizeMgtNumber(v) !== null, "Số Mini GT không hợp lệ (VD: MGT00512, 512, MGT00512-L)")
    .transform((v) => (v === "" ? "" : normalizeMgtNumber(v)!)),
  name: z.string().trim().min(1, "Nhập tên sản phẩm").max(160),
  // Car maker from the fixed list in src/lib/brands.ts (storefront "Hãng xe" filter).
  brand: z.enum(BRANDS, { error: "Chọn hãng xe" }),
  rarity: z.enum(RARITIES),
  condition: z.enum(CONDITIONS),
  // Box and/or Card, each with its price and stock count.
  variants: z
    .array(variantSchema)
    .min(1, "Bật ít nhất một phiên bản (Box hoặc Card)")
    .refine((v) => new Set(v.map((x) => x.kind)).size === v.length, "Mỗi kiểu đóng gói chỉ một phiên bản"),
  conditionNote: z.string().trim().max(500).default(""),
  description: z.string().trim().max(5000).default(""),
  images: z.array(z.string()).max(MAX_PRODUCT_IMAGES, `Tối đa ${MAX_PRODUCT_IMAGES} ảnh`).default([]),
  isVisible: z.boolean().default(true),
  isNewArrival: z.boolean().default(false),
  // Shown in the home page hero slider (needs at least one image).
  isFeatured: z.boolean().default(false),
  // Pre-order (decision 2026-12-09): not arrived yet, ordered through the normal cart. The admin
  // unticks it when the cars arrive.
  isPreorder: z.boolean().default(false),
  // "YYYY-MM" or "YYYY-Qn" (src/lib/preorder.ts); "" = not announced.
  preorderEta: z.union([z.string().regex(ETA_PATTERN), z.literal("")]).default(""),
});

export type ProductInput = z.infer<typeof productInputSchema>;

// Plain object returned by services to the UI (never a Mongoose document).
// `code` is the SKU and ends the product's URL slug. `mgtNumber` is "" on products created before SKUs.
// `price` is the lowest version price (`maxPrice` the highest), `stock` the units of all versions
// together, `inStock` true when any version has some.
export type ProductDTO = Omit<ProductInput, "variants"> & {
  id: string;
  code: string;
  variants: Variant[];
  price: number;
  maxPrice: number;
  stock: number;
  inStock: boolean;
  createdAt: string;
  updatedAt: string;
};

// What the cart page needs per line. `available` is false for products hidden by the admin.
export type CartProductDTO = Pick<ProductDTO, "id" | "code" | "name" | "brand" | "variants" | "isPreorder" | "preorderEta"> & {
  image: string | null;
  available: boolean;
};

// The version a cart line / order line refers to, if the product still has it.
export function findVariant(product: { variants: Variant[] }, pack: Packaging): Variant | undefined {
  return product.variants.find((v) => v.kind === pack);
}
