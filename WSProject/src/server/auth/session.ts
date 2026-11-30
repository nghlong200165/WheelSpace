import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { sessionSecret } from "../env";
import { getAdminById, type AdminSessionInfo } from "../services/admins";
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, createAdminToken, verifyAdminToken } from "./token";
import type { AdminRole } from "@/lib/schemas/admin";

export async function startAdminSession(adminId: string, sessionVersion: number): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, createAdminToken(adminId, sessionVersion, sessionSecret()), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function endAdminSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

// The signed-in staff member, or null. Checked against the database on every request, so a
// deactivated account, a role change or a password change takes effect immediately.
// cache(): pages, the nav and actions in one request share a single lookup.
export const getCurrentAdmin = cache(async (): Promise<AdminSessionInfo | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  // Token expiry is checked against the current time, so this must run at request time only.
  await connection();
  const session = token ? verifyAdminToken(token, sessionSecret()) : null;
  if (!session) return null;
  const admin = await getAdminById(session.uid);
  if (!admin || !admin.isActive || admin.sessionVersion !== session.sv) return null;
  return admin;
});

// Authoritative check for every admin page and Server Action (the proxy check is only optimistic).
// `role: "owner"` limits it to owners; staff are sent back to the products page. Accounts that must
// replace a temporary password are sent to /admin/account first.
export async function requireAdmin(
  options: { role?: AdminRole; allowPasswordChange?: boolean } = {},
): Promise<AdminSessionInfo> {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  if (admin.mustChangePassword && !options.allowPasswordChange) redirect("/admin/account");
  if (options.role === "owner" && admin.role !== "owner") redirect("/admin/products?denied=1");
  return admin;
}
