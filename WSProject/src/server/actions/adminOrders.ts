"use server";

import { revalidatePath, updateTag } from "next/cache";
import { after } from "next/server";
import { requireAdmin } from "../auth/session";
import { CACHE_TAGS } from "../cache-tags";
import { emailOrderStatus } from "../services/customer-emails";
import {
  advanceOrder,
  cancelOrder,
  saveOrderNote,
  setOrderPaid,
  undoOrderStatus,
} from "../services/orders";
import { failedForm, invalidForm, text } from "./form-helpers";
import { ORDER_STATUSES, cancelOrderSchema, type OrderStatus } from "@/lib/schemas/order";
import type { FormState } from "@/lib/form-state";

// Owners and staff alike may handle orders (decision 2026-11-30).

function parseStatus(value: string): OrderStatus | null {
  return (ORDER_STATUSES as readonly string[]).includes(value) ? (value as OrderStatus) : null;
}

function refresh(code: string) {
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${code}`);
}

export async function advanceOrderAction(code: string, from: string): Promise<FormState> {
  const me = await requireAdmin();
  const status = parseStatus(from);
  if (!status) return { message: "Trạng thái không hợp lệ." };
  try {
    await advanceOrder(code, status, me.name);
  } catch (err) {
    return failedForm(err);
  }
  after(() => emailOrderStatus(code));
  refresh(code);
  return { ok: true };
}

export async function undoOrderAction(code: string, from: string): Promise<FormState> {
  const me = await requireAdmin();
  const status = parseStatus(from);
  if (!status) return { message: "Trạng thái không hợp lệ." };
  try {
    await undoOrderStatus(code, status, me.name);
  } catch (err) {
    return failedForm(err);
  }
  // Undoing a cancel may take items out of stock again.
  if (status === "cancelled") updateTag(CACHE_TAGS.products);
  refresh(code);
  return { ok: true };
}

export async function cancelOrderAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireAdmin();
  const code = text(formData, "code");
  const status = parseStatus(text(formData, "from"));
  if (!status) return { message: "Trạng thái không hợp lệ." };
  const parsed = cancelOrderSchema.safeParse({ reason: text(formData, "reason") });
  if (!parsed.success) return invalidForm(parsed.error);
  let restocked = false;
  try {
    ({ restocked } = await cancelOrder(code, status, parsed.data.reason, me.name));
  } catch (err) {
    return failedForm(err);
  }
  if (restocked) updateTag(CACHE_TAGS.products);
  after(() => emailOrderStatus(code));
  refresh(code);
  return { ok: true, message: restocked ? "Đã hủy đơn và hoàn lại tồn kho." : "Đã hủy đơn." };
}

export async function setOrderPaidAction(code: string, paid: boolean): Promise<FormState> {
  const me = await requireAdmin();
  try {
    await setOrderPaid(code, paid, me.name);
  } catch (err) {
    return failedForm(err);
  }
  refresh(code);
  return { ok: true };
}

export async function saveOrderNoteAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireAdmin();
  const code = text(formData, "code");
  const note = text(formData, "note").trim().slice(0, 2000);
  try {
    await saveOrderNote(code, note, me.name);
  } catch (err) {
    return failedForm(err);
  }
  refresh(code);
  return { ok: true, message: "Đã lưu ghi chú." };
}
