import "server-only";
import { Schema, deleteModel, model, models, type InferSchemaType, type Model } from "mongoose";
import { CONDITIONS, PACKAGINGS, RARITIES } from "@/lib/schemas/product";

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
    // Units of all packaging versions together (see variants). Orders take stock, cancelling gives it back.
    stock: { type: Number, required: true, min: 0, default: 0 },
    conditionNote: { type: String, default: "" },
    description: { type: String, default: "" },
    images: { type: [String], default: [] },
    isVisible: { type: Boolean, default: true },
    isNewArrival: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
    // Pre-order: stock counts the places left; preorderEta is "YYYY-MM" / "YYYY-Qn" / "".
    isPreorder: { type: Boolean, default: false },
    // Packaging versions (Box / Card), each with its price and stock. `price` and `stock` above mirror
    // them (lowest price, units of all versions) for sorting and filtering. Documents from before
    // versions have none and read as one Box version with `price` / `stock`.
    variants: {
      type: [{ kind: { type: String, enum: PACKAGINGS, required: true }, price: { type: Number, required: true, min: 0 }, stock: { type: Number, default: 0, min: 0 }, _id: false }],
      default: undefined,
    },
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
