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
  price: z.coerce.number({ error: "Nhập giá" }).int().min(0, "Giá không hợp lệ"),
  rarity: z.enum(RARITIES),
  condition: z.enum(CONDITIONS),
  // Set by the admin (decision 2026-12-09: no stock counts, orders never change it). For a pre-order
  // it means "still taking pre-orders".
  inStock: z.boolean().default(true),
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
export type ProductDTO = ProductInput & {
  id: string;
  code: string;
  createdAt: string;
  updatedAt: string;
};

// What the cart page needs per line. `available` is false for products hidden by the admin.
export type CartProductDTO = Pick<ProductDTO, "id" | "code" | "name" | "brand" | "price" | "inStock" | "isPreorder" | "preorderEta"> & {
  image: string | null;
  available: boolean;
};
