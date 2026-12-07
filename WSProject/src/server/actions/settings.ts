"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requireAdmin } from "../auth/session";
import { CACHE_TAGS } from "../cache-tags";
import { setShippingFee, updateAbout, updateSettings } from "../services/settings";
import { checkbox, digits, failedForm, invalidForm, text } from "./form-helpers";
import { aboutInputSchema } from "@/lib/schemas/about";
import { settingsInputSchema, shippingFeeInputSchema } from "@/lib/schemas/settings";
import type { FormState } from "@/lib/form-state";

export async function saveSettingsAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin({ role: "owner" });

  const parsed = settingsInputSchema.safeParse({
    freeShippingThreshold: digits(formData, "freeShippingThreshold") ?? null,
    messengerUrl: text(formData, "messengerUrl").trim(),
    contactPhone: text(formData, "contactPhone"),
    contactEmail: text(formData, "contactEmail").trim(),
    zaloPhone: text(formData, "zaloPhone"),
    instagramUsername: text(formData, "instagramUsername"),
    codEnabled: checkbox(formData, "codEnabled"),
    transferEnabled: checkbox(formData, "transferEnabled"),
    bankName: text(formData, "bankName"),
    bankAccountNumber: text(formData, "bankAccountNumber"),
    bankAccountName: text(formData, "bankAccountName"),
  });
  if (!parsed.success) return invalidForm(parsed.error);

  try {
    const file = formData.get("bankQr");
    const qr = file instanceof File && file.size > 0 ? file : checkbox(formData, "removeBankQr") ? "remove" : undefined;
    await updateSettings(parsed.data, qr);
  } catch (err) {
    const state = failedForm(err);
    // Storage errors are tagged "images" (shared with product photos); here they belong to the QR field.
    if (state.fieldErrors?.images) {
      state.fieldErrors = { ...state.fieldErrors, bankQr: state.fieldErrors.images };
    }
    return state;
  }

  updateTag(CACHE_TAGS.settings);
  revalidatePath("/admin/settings");
  return { ok: true, message: "Đã lưu cài đặt." };
}

export async function saveAboutAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin({ role: "owner" });

  let images: unknown;
  try {
    images = JSON.parse(text(formData, "keepImages") || "[]");
  } catch {
    images = [];
  }
  const parsed = aboutInputSchema.safeParse({
    intro: text(formData, "intro"),
    address: text(formData, "address"),
    openingHours: text(formData, "openingHours"),
    mapUrl: text(formData, "mapUrl").trim(),
    businessName: text(formData, "businessName"),
    ownerName: text(formData, "ownerName"),
    taxCode: text(formData, "taxCode"),
    images,
  });
  if (!parsed.success) return invalidForm(parsed.error);

  const newImages = formData.getAll("newImages").filter((file): file is File => file instanceof File && file.size > 0);
  try {
    await updateAbout(parsed.data, newImages);
  } catch (err) {
    return failedForm(err);
  }

  updateTag(CACHE_TAGS.settings);
  revalidatePath("/admin/about");
  return { ok: true, message: "Đã lưu trang giới thiệu." };
}

// Saves the shipping fee of one province (the confirm button of the per-province editor).
export async function setShippingFeeAction(province: string, fee: string): Promise<FormState> {
  await requireAdmin({ role: "owner" });
  const parsed = shippingFeeInputSchema.safeParse({ province, fee: fee.replace(/\D/g, "") || undefined });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Phí ship không hợp lệ" };
  await setShippingFee(parsed.data.province, parsed.data.fee);
  updateTag(CACHE_TAGS.settings);
  revalidatePath("/admin/settings");
  return { ok: true, message: "Đã lưu phí ship." };
}
