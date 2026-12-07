"use server";

import { updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { getCustomerId } from "../auth/customer-session";
import { rememberOrder } from "../auth/order-access";
import { CACHE_TAGS } from "../cache-tags";
import { placeOrder } from "../services/checkout";
import { emailOrderPlaced } from "../services/customer-emails";
import { notifyNewOrder } from "../services/notifications";
import { hitRateLimit } from "../services/rate-limit";
import { failedForm, invalidForm, text } from "./form-helpers";
import { checkoutInputSchema } from "@/lib/schemas/order";
import type { FormState } from "@/lib/form-state";

export async function placeOrderAction(_prev: FormState, formData: FormData): Promise<FormState> {
  let items: unknown;
  try {
    items = JSON.parse(text(formData, "items") || "[]");
  } catch {
    items = [];
  }
  const parsed = checkoutInputSchema.safeParse({
    customer: {
      name: text(formData, "name"),
      phone: text(formData, "phone"),
      email: text(formData, "email").trim(),
      province: text(formData, "province"),
      ward: text(formData, "ward"),
      address: text(formData, "address"),
      note: text(formData, "note"),
    },
    items,
    paymentMethod: text(formData, "paymentMethod"),
  });
  if (!parsed.success) {
    const state = invalidForm(parsed.error);
    // Field errors come back as "customer.phone"; the form fields are named "phone".
    state.fieldErrors = Object.fromEntries(
      Object.entries(state.fieldErrors ?? {}).map(([k, v]) => [k.replace(/^customer\./, ""), v]),
    );
    if (state.fieldErrors.items) state.message = "Giỏ hàng trống.";
    return state;
  }

  // Off in local development so ordering can be tested freely.
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";
  if (process.env.NODE_ENV === "production" && hitRateLimit(`checkout:${ip}`, 10, 10 * 60 * 1000)) {
    return { message: "Bạn đặt hàng quá nhiều lần, vui lòng thử lại sau ít phút hoặc nhắn tin cho shop." };
  }

  let code: string;
  try {
    code = await placeOrder(parsed.data, await getCustomerId());
  } catch (err) {
    return failedForm(err);
  }

  // Stock changed: product pages and lists must show it.
  updateTag(CACHE_TAGS.products);
  await rememberOrder(code);
  // Alert the shop and email the customer once they already have their response (a slow or
  // failing alert or mail never holds up or breaks the order).
  after(() => Promise.all([notifyNewOrder(code), emailOrderPlaced(code)]));
  redirect(`/checkout/success/${code}`);
}
