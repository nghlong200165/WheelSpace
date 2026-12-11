"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "../auth/session";
import { CACHE_TAGS } from "../cache-tags";
import { createProduct, deleteProduct, updateProduct } from "../services/products";
import { checkbox, digits, failedForm, invalidForm, text } from "./form-helpers";
import { productInputSchema, PACKAGINGS } from "@/lib/schemas/product";
import { joinEta } from "@/lib/preorder";
import type { FormState } from "@/lib/form-state";

function keptImages(formData: FormData): string[] {
  try {
    const value: unknown = JSON.parse(text(formData, "keepImages") || "[]");
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

export async function saveProductAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const parsed = productInputSchema.safeParse({
    mgtNumber: text(formData, "mgtNumber"),
    name: text(formData, "name"),
    brand: text(formData, "brand"),
    rarity: text(formData, "rarity"),
    condition: text(formData, "condition"),
    // Box / Card ticked in the form, each with its price and stock count.
    variants: PACKAGINGS.filter((kind) => checkbox(formData, `${kind}Enabled`)).map((kind) => ({
      kind,
      price: digits(formData, `${kind}Price`),
      stock: digits(formData, `${kind}Stock`),
    })),
    conditionNote: text(formData, "conditionNote"),
    description: text(formData, "description"),
    images: keptImages(formData),
    isVisible: checkbox(formData, "isVisible"),
    isNewArrival: checkbox(formData, "isNewArrival"),
    isFeatured: checkbox(formData, "isFeatured"),
    isPreorder: checkbox(formData, "isPreorder"),
    // Release date only kept while the product is a pre-order.
    preorderEta: checkbox(formData, "isPreorder") ? joinEta(text(formData, "etaYear"), text(formData, "etaPeriod")) : "",
  });
  if (!parsed.success) return invalidForm(parsed.error);

  const newImages = formData
    .getAll("newImages")
    .filter((file): file is File => file instanceof File && file.size > 0);

  const id = text(formData, "id");
  try {
    if (id) await updateProduct(id, parsed.data, newImages);
    else await createProduct(parsed.data, newImages);
  } catch (err) {
    return failedForm(err);
  }

  updateTag(CACHE_TAGS.products);
  redirect(`/admin/products?saved=${id ? "updated" : "created"}`);
}

export async function deleteProductAction(formData: FormData): Promise<void> {
  await requireAdmin();
  await deleteProduct(text(formData, "id"));
  updateTag(CACHE_TAGS.products);
  redirect("/admin/products?saved=deleted");
}
