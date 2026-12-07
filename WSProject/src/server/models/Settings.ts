import "server-only";
import { Schema, deleteModel, model, models, type InferSchemaType, type Model } from "mongoose";

// Single document holding store-wide settings editable from the admin.
export const SETTINGS_KEY = "store";

const settingsSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: SETTINGS_KEY },
    // Fee per province, only for provinces the owner has set (others use the starting fee from
    // src/lib/shipping.ts). A list, not a map: "TP. Hồ Chí Minh" contains a dot, which MongoDB
    // doesn't allow in field names. The old flat "shippingFee" field is no longer read.
    shippingFees: {
      type: [{ province: { type: String, required: true }, fee: { type: Number, required: true, min: 0 }, _id: false }],
      default: [],
    },
    freeShippingThreshold: { type: Number, min: 0, default: null },
    messengerUrl: { type: String, default: "" },
    contactPhone: { type: String, default: "" },
    contactEmail: { type: String, default: "" },
    zaloPhone: { type: String, default: "" },
    instagramUsername: { type: String, default: "" },
    codEnabled: { type: Boolean, default: true },
    transferEnabled: { type: Boolean, default: false },
    bankName: { type: String, default: "" },
    bankAccountNumber: { type: String, default: "" },
    bankAccountName: { type: String, default: "" },
    bankQrImage: { type: String, default: "" },
    // "Giới thiệu shop" page (/about), edited in /admin/about.
    about: {
      intro: { type: String, default: "" },
      address: { type: String, default: "" },
      openingHours: { type: String, default: "" },
      mapUrl: { type: String, default: "" },
      businessName: { type: String, default: "" },
      ownerName: { type: String, default: "" },
      taxCode: { type: String, default: "" },
      images: { type: [String], default: [] },
    },
  },
  { timestamps: true },
);

export type SettingsDoc = InferSchemaType<typeof settingsSchema>;

// Rebuilt on dev hot reload, kept as is in production (see Product.ts).
if (process.env.NODE_ENV !== "production" && models.Settings) deleteModel("Settings");
export const Settings: Model<SettingsDoc> = (models.Settings as Model<SettingsDoc> | undefined) ?? model<SettingsDoc>("Settings", settingsSchema);
