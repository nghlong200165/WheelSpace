"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, startAdminSession } from "../auth/session";
import {
  changeAdminPassword,
  createAdmin,
  renameAdmin,
  resetAdminPassword,
  setAdminActive,
  setAdminRole,
} from "../services/admins";
import { regenerateRecoveryCodes, resetTwoFactor } from "../services/admin-two-factor";
import { failedForm, invalidForm, text } from "./form-helpers";
import {
  ADMIN_ROLES,
  adminNameSchema,
  adminPasswordChangeSchema,
  staffInputSchema,
  twoFactorCodeSchema,
  type AdminRole,
} from "@/lib/schemas/admin";
import type { FormState } from "@/lib/form-state";

export type TempPasswordState = FormState & { tempPassword?: string; email?: string };

// --- Owner: staff accounts

export async function createStaffAction(_prev: TempPasswordState, formData: FormData): Promise<TempPasswordState> {
  await requireAdmin({ role: "owner" });
  const parsed = staffInputSchema.safeParse({
    name: text(formData, "name"),
    email: text(formData, "email"),
    role: text(formData, "role"),
  });
  if (!parsed.success) return invalidForm(parsed.error);
  try {
    const tempPassword = await createAdmin(parsed.data);
    revalidatePath("/admin/staff");
    return { ok: true, message: "Đã tạo tài khoản.", tempPassword, email: parsed.data.email };
  } catch (err) {
    return failedForm(err);
  }
}

export async function setStaffRoleAction(id: string, role: string): Promise<FormState> {
  const actor = await requireAdmin({ role: "owner" });
  if (!(ADMIN_ROLES as readonly string[]).includes(role)) return { message: "Cấp không hợp lệ." };
  try {
    await setAdminRole(id, role as AdminRole, actor.id);
    revalidatePath("/admin/staff");
    return { ok: true };
  } catch (err) {
    return failedForm(err);
  }
}

export async function setStaffActiveAction(id: string, isActive: boolean): Promise<FormState> {
  const actor = await requireAdmin({ role: "owner" });
  try {
    await setAdminActive(id, isActive, actor.id);
    revalidatePath("/admin/staff");
    return { ok: true };
  } catch (err) {
    return failedForm(err);
  }
}

export async function resetStaffPasswordAction(id: string): Promise<TempPasswordState> {
  const actor = await requireAdmin({ role: "owner" });
  try {
    const tempPassword = await resetAdminPassword(id, actor.id);
    revalidatePath("/admin/staff");
    return { ok: true, tempPassword };
  } catch (err) {
    return failedForm(err);
  }
}

// Lost phone and recovery codes: 2FA off, signed out; the next login sets it up again.
export async function resetStaffTwoFactorAction(id: string): Promise<FormState> {
  const actor = await requireAdmin({ role: "owner" });
  try {
    await resetTwoFactor(id, actor.id);
    revalidatePath("/admin/staff");
    return { ok: true };
  } catch (err) {
    return failedForm(err);
  }
}

// --- Every admin: own account

export type RecoveryCodesState = FormState & { recoveryCodes?: string[] };

export async function regenerateRecoveryCodesAction(_prev: RecoveryCodesState, formData: FormData): Promise<RecoveryCodesState> {
  const me = await requireAdmin({ allowPasswordChange: true });
  const parsed = twoFactorCodeSchema.safeParse({ code: text(formData, "code") });
  if (!parsed.success) return invalidForm(parsed.error);
  try {
    return { ok: true, recoveryCodes: await regenerateRecoveryCodes(me.id, parsed.data.code) };
  } catch (err) {
    return failedForm(err);
  }
}

export async function renameSelfAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireAdmin({ allowPasswordChange: true });
  const parsed = adminNameSchema.safeParse({ name: text(formData, "name") });
  if (!parsed.success) return invalidForm(parsed.error);
  await renameAdmin(me.id, parsed.data.name);
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Đã lưu tên." };
}

export async function changeOwnPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireAdmin({ allowPasswordChange: true });
  const parsed = adminPasswordChangeSchema.safeParse({
    currentPassword: text(formData, "currentPassword"),
    newPassword: text(formData, "newPassword"),
    confirmPassword: text(formData, "confirmPassword"),
  });
  if (!parsed.success) return invalidForm(parsed.error);
  let version: number;
  try {
    version = await changeAdminPassword(me.id, parsed.data.currentPassword, parsed.data.newPassword);
  } catch (err) {
    return failedForm(err);
  }
  // Other devices are signed out by the version bump; keep this one signed in.
  await startAdminSession(me.id, version);
  if (me.mustChangePassword) redirect("/admin/products?welcome=1");
  return { ok: true, message: "Đã đổi mật khẩu. Các thiết bị khác đã bị đăng xuất." };
}
