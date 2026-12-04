"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { endAdminSession, endTwoFactorStep, getTwoFactorAdmin, startAdminSession, startTwoFactorStep } from "../auth/session";
import { confirmTwoFactorSetup, verifyTwoFactorLogin } from "../services/admin-two-factor";
import { loginAdmin, markAdminLoggedIn } from "../services/admins";
import { hitRateLimit } from "../services/rate-limit";
import { failedForm, invalidForm, text } from "./form-helpers";
import { loginInputSchema } from "@/lib/schemas/auth";
import { twoFactorCodeSchema } from "@/lib/schemas/admin";
import type { FormState } from "@/lib/form-state";

// Only redirect back inside the admin area (prevents open redirects via ?next=).
function safeNext(next: string): string {
  return next.startsWith("/admin/") && !next.startsWith("/admin/login") ? next : "/admin/products";
}

// Per-IP cap on top of the per-account lockout, against guessing across many emails or codes.
async function tooManyAttempts(): Promise<boolean> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";
  return hitRateLimit(`admin-login:${ip}`, 20, 15 * 60 * 1000);
}
const TOO_MANY = "Bạn thử đăng nhập quá nhiều lần, vui lòng thử lại sau 15 phút.";

// Step 1: password. A right password only opens the 2FA step (code, or first-time setup).
export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginInputSchema.safeParse({
    email: text(formData, "email"),
    password: text(formData, "password"),
  });
  if (!parsed.success) return invalidForm(parsed.error);
  if (await tooManyAttempts()) return { message: TOO_MANY };

  let admin;
  try {
    admin = await loginAdmin(parsed.data.email, parsed.data.password);
  } catch (err) {
    return failedForm(err);
  }

  await startTwoFactorStep(admin.id, admin.sessionVersion);
  const next = encodeURIComponent(safeNext(text(formData, "next")));
  redirect(`/admin/login/${admin.twoFactorEnabled ? "verify" : "setup"}?next=${next}`);
}

async function finishLogin(adminId: string, sessionVersion: number) {
  await markAdminLoggedIn(adminId);
  await endTwoFactorStep();
  await startAdminSession(adminId, sessionVersion);
}

const EXPIRED = "Hết thời gian nhập mã. Vui lòng đăng nhập lại.";

// Step 2: code from the app, or a recovery code.
export async function verifyTwoFactorAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await getTwoFactorAdmin();
  if (!admin) return { message: EXPIRED };
  const parsed = twoFactorCodeSchema.safeParse({ code: text(formData, "code") });
  if (!parsed.success) return invalidForm(parsed.error);
  if (await tooManyAttempts()) return { message: TOO_MANY };

  let result;
  try {
    result = await verifyTwoFactorLogin(admin.id, parsed.data.code);
  } catch (err) {
    return failedForm(err);
  }

  await finishLogin(admin.id, admin.sessionVersion);
  if (admin.mustChangePassword) redirect("/admin/account");
  // A recovery code was used: the account page says how many are left and offers new ones.
  if (result.recoveryLeft !== undefined) redirect("/admin/account?recovery=used");
  redirect(safeNext(text(formData, "next")));
}

export type TwoFactorSetupState = FormState & { recoveryCodes?: string[]; next?: string };

// Step 2 on the first login: the first app code turns 2FA on. The recovery codes are returned to be
// shown once; the page then links on to `next`.
export async function confirmTwoFactorSetupAction(_prev: TwoFactorSetupState, formData: FormData): Promise<TwoFactorSetupState> {
  const admin = await getTwoFactorAdmin();
  if (!admin) return { message: EXPIRED };
  const parsed = twoFactorCodeSchema.safeParse({ code: text(formData, "code") });
  if (!parsed.success) return invalidForm(parsed.error);
  if (await tooManyAttempts()) return { message: TOO_MANY };

  let recoveryCodes: string[];
  try {
    recoveryCodes = await confirmTwoFactorSetup(admin.id, parsed.data.code);
  } catch (err) {
    return failedForm(err);
  }

  await finishLogin(admin.id, admin.sessionVersion);
  return {
    ok: true,
    recoveryCodes,
    next: admin.mustChangePassword ? "/admin/account" : safeNext(text(formData, "next")),
  };
}

export async function logoutAction(): Promise<void> {
  await endAdminSession();
  redirect("/admin/login");
}
