import "server-only";
import { Schema, deleteModel, model, models, type InferSchemaType, type Model } from "mongoose";
import { ORDER_STATUSES, PAYMENT_METHODS, PAYMENT_STATUSES } from "@/lib/schemas/order";

const orderItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    // Snapshot at purchase time so later product edits do not change past orders.
    code: { type: String, required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    image: { type: String, default: null },
    // Packaging version (Box / Card); "" on orders from before versions.
    packaging: { type: String, default: "" },
    // Pre-order line (not arrived when ordered) and its announced release, "YYYY-MM" / "YYYY-Qn" / "".
    preorder: { type: Boolean, default: false },
    preorderEta: { type: String, default: "" },
  },
  { _id: false },
);

const orderSchema = new Schema(
  {
    code: { type: String, required: true, unique: true },
    // Set when a signed-in customer places the order (their /account lists it). Guests: null.
    user: { type: Schema.Types.ObjectId, ref: "User", default: null },
    customer: {
      name: { type: String, required: true },
      phone: { type: String, required: true },
      email: { type: String, default: "" },
      province: { type: String, required: true },
      ward: { type: String, required: true },
      address: { type: String, required: true },
      note: { type: String, default: "" },
    },
    items: { type: [orderItemSchema], required: true },
    subtotal: { type: Number, required: true, min: 0 },
    shippingFee: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, enum: PAYMENT_METHODS, required: true },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, required: true },
    status: { type: String, enum: ORDER_STATUSES, required: true, default: "pending" },
    // When each status was reached (the order lookup shows these dates). The admin appends on change.
    // Customer-facing: "Hoàn tác" removes the last entry, so the lookup track only shows steps
    // the order really reached.
    statusHistory: {
      type: [{ status: { type: String, enum: ORDER_STATUSES, required: true }, at: { type: Date, required: true }, _id: false }],
      default: [],
    },
    // Admin-only log of every change (never edited): who did what and when.
    activity: {
      type: [{ at: { type: Date, required: true }, by: { type: String, required: true }, text: { type: String, required: true }, _id: false }],
      default: [],
    },
    cancelReason: { type: String, default: "" },
    // Staff notes, never shown to the customer.
    internalNote: { type: String, default: "" },
    // Checkout sets this when it takes the items out of stock; cancelling puts them back only then.
    // False on sample orders and on those placed while stock was not counted (2026-12-09 → 2026-12-11).
    stockDeducted: { type: Boolean, default: false },
    // payOS requires a numeric order code; kept separate from our human-readable code.
    payosOrderCode: { type: Number, default: null },
    // Unpaid payOS orders are cancelled and their stock restored after this time.
    paymentExpiresAt: { type: Date, default: null },
  },
  { timestamps: true },
);

orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ user: 1, createdAt: -1 }, { partialFilterExpression: { user: { $type: "objectId" } } });
orderSchema.index({ payosOrderCode: 1 }, { sparse: true });
orderSchema.index({ paymentStatus: 1, paymentExpiresAt: 1 });

export type OrderDoc = InferSchemaType<typeof orderSchema>;

// Rebuilt on dev hot reload, kept as is in production (see Product.ts).
if (process.env.NODE_ENV !== "production" && models.Order) deleteModel("Order");
export const Order: Model<OrderDoc> = (models.Order as Model<OrderDoc> | undefined) ?? model<OrderDoc>("Order", orderSchema);
