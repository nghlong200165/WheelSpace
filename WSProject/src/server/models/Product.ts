import "server-only";
import { Schema, deleteModel, model, models, type InferSchemaType, type Model } from "mongoose";
import { CONDITIONS, RARITIES } from "@/lib/schemas/product";

const productSchema = new Schema(
  {
    // SKU, built from mgtNumber + rarity + condition (src/lib/sku.ts). Older products keep a free-text code.
    code: { type: String, required: true, trim: true, unique: true },
    mgtNumber: { type: String, trim: true, default: "" },
    name: { type: String, required: true, trim: true },
    brand: { type: String, trim: true, default: "" },
    price: { type: Number, required: true, min: 0 },
    rarity: { type: String, enum: RARITIES, required: true, default: "normal" },
    condition: { type: String, enum: CONDITIONS, required: true, default: "new" },
    // Availability only: > 0 = còn hàng, 0 = hết hàng (decision 2026-12-09). The admin writes 1 or 0;
    // older documents may hold real counts, which still read as "còn hàng". Orders never change it.
    stock: { type: Number, required: true, min: 0, default: 0 },
    conditionNote: { type: String, default: "" },
    description: { type: String, default: "" },
    images: { type: [String], default: [] },
    isVisible: { type: Boolean, default: true },
    isNewArrival: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
    // Pre-order: stock > 0 = still taking pre-orders; preorderEta is "YYYY-MM" / "YYYY-Qn" / "".
    isPreorder: { type: Boolean, default: false },
    preorderEta: { type: String, default: "" },
  },
  { timestamps: true },
);

productSchema.index({ isVisible: 1, createdAt: -1 });
productSchema.index({ isVisible: 1, brand: 1 });
productSchema.index({ isVisible: 1, isPreorder: 1 });
productSchema.index({ name: "text", code: "text" });

export type ProductDoc = InferSchemaType<typeof productSchema>;

// Dev hot reload re-runs this file, possibly with a changed schema. Reusing the cached model would
// keep the old schema (new fields silently dropped on save), so dev replaces it. Production keeps
// the first one: the build can load this module twice, and dropping the model the first copy
// handed out leaves its queries buffering forever (they never see the connection open).
if (process.env.NODE_ENV !== "production" && models.Product) deleteModel("Product");
export const Product: Model<ProductDoc> = (models.Product as Model<ProductDoc> | undefined) ?? model<ProductDoc>("Product", productSchema);
