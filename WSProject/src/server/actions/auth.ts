"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { endAdminSession, startAdminSession } from "../auth/session";
import { loginAdmin } from "../services/admins";
import { hitRateLimit } from "../services/rate-limit";
import { failedForm, invalidForm, text } from "./form-helpers";
import { loginInputSchema } from "@/lib/schemas/auth";
import type { FormState } from "@/lib/form-state";

// Only redirect back inside the admin area (prevents open redirects via ?next=).
function safeNext(next: string): string {
  return next.startsWith("/admin/") && !next.startsWith("/admin/login") ? next : "/admin/products";
}

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginInputSchema.safeParse({
    email: text(formData, "email"),
    password: text(formData, "password"),
  });
  if (!parsed.success) return invalidForm(parsed.error);

  // Per-IP cap on top of the per-account lockout, against guessing across many emails.
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";
  if (hitRateLimit(`admin-login:${ip}`, 20, 15 * 60 * 1000)) {
    return { message: "Bạn thử đăng nhập quá nhiều lần, vui lòng thử lại sau 15 phút." };
  }

  let admin;
  try {
    admin = await loginAdmin(parsed.data.email, parsed.data.password);
  } catch (err) {
    return failedForm(err);
  }

  await startAdminSession(admin.id, admin.sessionVersion);
  redirect(admin.mustChangePassword ? "/admin/account" : safeNext(text(formData, "next")));
}

export async function logoutAction(): Promise<void> {
  await endAdminSession();
  redirect("/admin/login");
}
