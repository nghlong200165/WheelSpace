// Signed session tokens: "<base64url JSON payload>.<base64url HMAC-SHA256>".
// No "server-only" import: src/proxy.ts also uses this file, and the secret is always passed in.
import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "ws_admin_session";
export const CUSTOMER_COOKIE = "ws_session";
export const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;
export const CUSTOMER_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

type BasePayload = { exp: number };

function sign(data: string, secret: string): string {
  return createHmac("sha256", secret).update(data).digest("base64url");
}

export function signToken<T extends object>(payload: T, maxAgeSeconds: number, secret: string, now = Date.now()): string {
  const full = { ...payload, exp: Math.floor(now / 1000) + maxAgeSeconds };
  const encoded = Buffer.from(JSON.stringify(full)).toString("base64url");
  return `${encoded}.${sign(encoded, secret)}`;
}

// Returns the payload when the signature is valid and the token has not expired.
export function verifyToken<T extends object>(token: string, secret: string, now = Date.now()): (T & BasePayload) | null {
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;

  const expected = Buffer.from(sign(encoded, secret));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString()) as T & BasePayload;
    return typeof payload.exp === "number" && payload.exp * 1000 > now ? payload : null;
  } catch {
    return null;
  }
}

// Admin session. Same idea as the customer one: uid + the account's sessionVersion, so a
// password/role change or deactivation invalidates older cookies.
type AdminPayload = { kind: "admin"; uid: string; sv: number };

export function createAdminToken(adminId: string, sessionVersion: number, secret: string, now = Date.now()): string {
  return signToken<AdminPayload>({ kind: "admin", uid: adminId, sv: sessionVersion }, SESSION_MAX_AGE_SECONDS, secret, now);
}

export function verifyAdminToken(token: string, secret: string, now = Date.now()): { uid: string; sv: number } | null {
  const payload = verifyToken<AdminPayload>(token, secret, now);
  return payload?.kind === "admin" && typeof payload.uid === "string" && typeof payload.sv === "number"
    ? { uid: payload.uid, sv: payload.sv }
    : null;
}

// Between the password and the 2FA code: proves the password was right, for a few minutes only.
// Not a session: nothing in the admin area accepts it.
export const TWO_FACTOR_COOKIE = "ws_admin_2fa";
export const TWO_FACTOR_MAX_AGE_SECONDS = 10 * 60;
type TwoFactorPayload = { kind: "admin-2fa"; uid: string; sv: number };

export function createTwoFactorToken(adminId: string, sessionVersion: number, secret: string, now = Date.now()): string {
  return signToken<TwoFactorPayload>({ kind: "admin-2fa", uid: adminId, sv: sessionVersion }, TWO_FACTOR_MAX_AGE_SECONDS, secret, now);
}

export function verifyTwoFactorToken(token: string, secret: string, now = Date.now()): { uid: string; sv: number } | null {
  const payload = verifyToken<TwoFactorPayload>(token, secret, now);
  return payload?.kind === "admin-2fa" && typeof payload.uid === "string" && typeof payload.sv === "number"
    ? { uid: payload.uid, sv: payload.sv }
    : null;
}

// Customer session. sv =the user's sessionVersion when the token was issued; bumping it
// in the database (password change/reset) invalidates every older token.
type CustomerPayload = { kind: "customer"; uid: string; sv: number };

export function createCustomerToken(userId: string, sessionVersion: number, secret: string, now = Date.now()): string {
  return signToken<CustomerPayload>({ kind: "customer", uid: userId, sv: sessionVersion }, CUSTOMER_MAX_AGE_SECONDS, secret, now);
}

export function verifyCustomerToken(token: string, secret: string, now = Date.now()): { uid: string; sv: number } | null {
  const payload = verifyToken<CustomerPayload>(token, secret, now);
  return payload?.kind === "customer" && typeof payload.uid === "string" && typeof payload.sv === "number"
    ? { uid: payload.uid, sv: payload.sv }
    : null;
}

// Forgot-password link sent by email. Setting the new password bumps sessionVersion, so the link
// works once, and any other password change kills links sent before it.
export const PASSWORD_RESET_MAX_AGE_SECONDS = 30 * 60;
type PasswordResetPayload = { kind: "password-reset"; uid: string; sv: number };

export function createPasswordResetToken(userId: string, sessionVersion: number, secret: string, now = Date.now()): string {
  return signToken<PasswordResetPayload>({ kind: "password-reset", uid: userId, sv: sessionVersion }, PASSWORD_RESET_MAX_AGE_SECONDS, secret, now);
}

export function verifyPasswordResetToken(token: string, secret: string, now = Date.now()): { uid: string; sv: number } | null {
  const payload = verifyToken<PasswordResetPayload>(token, secret, now);
  return payload?.kind === "password-reset" && typeof payload.uid === "string" && typeof payload.sv === "number"
    ? { uid: payload.uid, sv: payload.sv }
    : null;
}
