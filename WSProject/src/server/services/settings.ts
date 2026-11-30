import "server-only";
import { connectDb } from "../db";
import { storage } from "../integrations/storage";
import { SETTINGS_KEY, Settings, type SettingsDoc } from "../models/Settings";
import { ServiceError } from "./errors";
import { DEFAULT_SETTINGS, type SettingsDTO, type SettingsInput } from "@/lib/schemas/settings";
import { withDefaultFees } from "@/lib/shipping";

export async function getSettings(): Promise<SettingsDTO> {
  await connectDb();
  const doc = await Settings.findOne({ key: SETTINGS_KEY }).lean<SettingsDoc>();
  if (!doc) return { ...DEFAULT_SETTINGS };
  return {
    shippingFees: withDefaultFees(doc.shippingFees ?? []),
    freeShippingThreshold: doc.freeShippingThreshold ?? null,
    messengerUrl: doc.messengerUrl ?? "",
    contactPhone: doc.contactPhone ?? "",
    contactEmail: doc.contactEmail ?? "",
    codEnabled: doc.codEnabled ?? true,
    transferEnabled: doc.transferEnabled ?? false,
    bankName: doc.bankName ?? "",
    bankAccountNumber: doc.bankAccountNumber ?? "",
    bankAccountName: doc.bankAccountName ?? "",
    bankQrImage: doc.bankQrImage ?? "",
  };
}

// qr: a new QR image to store, "remove" to clear it, or undefined to keep the current one.
export async function updateSettings(input: SettingsInput, qr?: File | "remove"): Promise<SettingsDTO> {
  await connectDb();
  const current = await getSettings();
  const bankQrImage = qr === "remove" ? "" : qr ? await storage().saveImage(qr, "settings") : current.bankQrImage;
  if (input.transferEnabled && !bankQrImage) {
    throw new ServiceError("Tải lên ảnh QR ngân hàng trước khi bật chuyển khoản", "bankQr");
  }
  await Settings.updateOne(
    { key: SETTINGS_KEY },
    { $set: { ...input, bankQrImage }, $setOnInsert: { key: SETTINGS_KEY } },
    { upsert: true, runValidators: true },
  );
  if (bankQrImage !== current.bankQrImage && current.bankQrImage) await storage().deleteImages([current.bankQrImage]);
  return getSettings();
}

// One province at a time (the admin picks a province, edits, confirms).
export async function setShippingFee(province: string, fee: number): Promise<void> {
  await connectDb();
  const doc = await Settings.findOne({ key: SETTINGS_KEY }).select("shippingFees").lean<SettingsDoc>();
  const fees = [...(doc?.shippingFees ?? []).filter((f) => f.province !== province), { province, fee }];
  await Settings.updateOne({ key: SETTINGS_KEY }, { $set: { shippingFees: fees }, $setOnInsert: { key: SETTINGS_KEY } }, { upsert: true });
}
