"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "../auth/session";
import { adminResetPassword, deleteCustomer, setCustomerBlocked } from "../services/users";
import { failedForm, text } from "./form-helpers";
import type { FormState } from "@/lib/form-state";

export type ResetPasswordState = FormState & { tempPassword?: string };

export async function resetCustomerPasswordAction(_prev: ResetPasswordState, formData: FormData): Promise<ResetPasswordState> {
  await requireAdmin({ role: "owner" });
  try {
    const tempPassword = await adminResetPassword(text(formData, "id"));
    return { ok: true, tempPassword };
  } catch (err) {
    return failedForm(err);
  }
}

export async function setCustomerBlockedAction(id: string, blocked: boolean): Promise<FormState> {
  await requireAdmin({ role: "owner" });
  try {
    await setCustomerBlocked(id, blocked);
  } catch (err) {
    return failedForm(err);
  }
  revalidatePath("/admin/customers");
  return { ok: true };
}

export async function deleteCustomerAction(id: string): Promise<FormState> {
  await requireAdmin({ role: "owner" });
  try {
    await deleteCustomer(id);
  } catch (err) {
    return failedForm(err);
  }
  revalidatePath("/admin/customers");
  return { ok: true };
}
