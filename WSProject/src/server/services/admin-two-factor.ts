import "server-only";
import { isValidObjectId } from "mongoose";
import { connectDb } from "../db";
import { AdminUser } from "../models/AdminUser";
import { open, seal } from "../auth/secret-box";
import { assertNotLocked, assertNotSelf, failAttempt, type LeanAdmin } from "./admins";
import { ServiceError } from "./errors";
import { generateRecoveryCodes, generateTotpSecret, hashRecoveryCode, matchTotp, totpUri } from "./totp";

// Two-step login for admin accounts (required for everyone): password, then a 6-digit code from an
// authenticator app, or one of the one-time recovery codes.

const WRONG_CODE = "Mã không đúng hoặc đã hết hạn.";

async function loadAdmin(id: string): Promise<LeanAdmin> {
  if (!isValidObjectId(id)) throw new ServiceError("Không tìm thấy tài khoản");
  await connectDb();
  const doc = await AdminUser.findById(id).lean<LeanAdmin>();
  if (!doc || !doc.isActive) throw new ServiceError("Không tìm thấy tài khoản");
  return doc;
}

function secretOf(doc: LeanAdmin): string {
  const secret = doc.totpSecret ? open(doc.totpSecret) : null;
  // Sealed with another SESSION_SECRET: only a reset can fix it (owner or npm run admin:reset-2fa).
  if (!secret) throw new ServiceError("Không đọc được khóa bảo mật 2 lớp. Nhờ chủ shop đặt lại bảo mật 2 lớp cho bạn.");
  return secret;
}

// Accepts the code once: the step is stored atomically, so a replay (or a parallel request with the
// same code) finds totpLastStep already moved on.
async function consumeTotp(doc: LeanAdmin, secret: string, code: string, now: Date): Promise<boolean> {
  const step = matchTotp(secret, code, doc.totpLastStep ?? -1, now.getTime());
  if (step === null) return false;
  const res = await AdminUser.updateOne({ _id: doc._id, totpLastStep: { $lt: step } }, { $set: { totpLastStep: step } });
  return res.modifiedCount === 1;
}

async function newRecoveryCodes(id: LeanAdmin["_id"]): Promise<string[]> {
  const codes = generateRecoveryCodes();
  await AdminUser.updateOne({ _id: id }, { $set: { recoveryCodes: codes.map(hashRecoveryCode) } });
  return codes;
}

// --- Setup (first login, or after an owner reset)

// Reuses the key already shown, so reloading the page doesn't break a QR code the admin just scanned.
export async function startTwoFactorSetup(adminId: string): Promise<{ secret: string; uri: string }> {
  const doc = await loadAdmin(adminId);
  if (doc.totpSecret) throw new ServiceError("Bảo mật 2 lớp đã bật.");
  let secret = doc.totpPendingSecret ? open(doc.totpPendingSecret) : null;
  if (!secret) {
    secret = generateTotpSecret();
    await AdminUser.updateOne({ _id: doc._id }, { $set: { totpPendingSecret: seal(secret) } });
  }
  return { secret, uri: totpUri(secret, doc.email) };
}

// First code from the app turns 2FA on. Returns the recovery codes (shown once).
export async function confirmTwoFactorSetup(adminId: string, code: string, now = new Date()): Promise<string[]> {
  const doc = await loadAdmin(adminId);
  assertNotLocked(doc, now);
  if (doc.totpSecret) throw new ServiceError("Bảo mật 2 lớp đã bật.");
  const secret = doc.totpPendingSecret ? open(doc.totpPendingSecret) : null;
  if (!secret) throw new ServiceError("Mã QR đã hết hạn, hãy tải lại trang.");
  const step = matchTotp(secret, code, -1, now.getTime());
  if (step === null) return failAttempt(doc, now, WRONG_CODE, "code");
  const res = await AdminUser.updateOne(
    { _id: doc._id, totpSecret: null, totpPendingSecret: doc.totpPendingSecret },
    { $set: { totpSecret: doc.totpPendingSecret, totpPendingSecret: null, totpLastStep: step, failedLoginCount: 0 } },
  );
  if (res.modifiedCount !== 1) throw new ServiceError("Bảo mật 2 lớp đã bật.");
  return newRecoveryCodes(doc._id);
}

// --- Login

// App code or recovery code. `recoveryLeft` is set when a recovery code was used.
export async function verifyTwoFactorLogin(
  adminId: string,
  code: string,
  now = new Date(),
): Promise<{ recoveryLeft?: number }> {
  const doc = await loadAdmin(adminId);
  assertNotLocked(doc, now);
  if (!doc.totpSecret) throw new ServiceError("Bảo mật 2 lớp chưa bật.");

  if (/^\d{6}$/.test(code)) {
    if (await consumeTotp(doc, secretOf(doc), code, now)) return {};
  } else {
    const hash = hashRecoveryCode(code);
    const used = await AdminUser.findOneAndUpdate(
      { _id: doc._id, recoveryCodes: hash },
      { $pull: { recoveryCodes: hash } },
      { returnDocument: "after" },
    ).lean<LeanAdmin>();
    if (used) return { recoveryLeft: used.recoveryCodes.length };
  }
  return failAttempt(doc, now, WRONG_CODE, "code");
}

// --- Own account

export async function recoveryCodesLeft(adminId: string): Promise<number> {
  return (await loadAdmin(adminId)).recoveryCodes.length;
}

// Needs a current app code, so a borrowed signed-in browser can't print itself new codes.
export async function regenerateRecoveryCodes(adminId: string, code: string, now = new Date()): Promise<string[]> {
  const doc = await loadAdmin(adminId);
  assertNotLocked(doc, now);
  if (!(await consumeTotp(doc, secretOf(doc), code, now))) return failAttempt(doc, now, WRONG_CODE, "code");
  return newRecoveryCodes(doc._id);
}

// --- Owner reset (lost phone and recovery codes)

// Turns 2FA off and signs the account out; the next login sets it up again with a new QR code.
export async function resetTwoFactor(id: string, actorId: string): Promise<void> {
  assertNotSelf(id, actorId);
  if (!isValidObjectId(id)) throw new ServiceError("Không tìm thấy tài khoản");
  await connectDb();
  const res = await AdminUser.updateOne({ _id: id }, { $set: clearedTwoFactor(), $inc: { sessionVersion: 1 } });
  if (res.matchedCount === 0) throw new ServiceError("Không tìm thấy tài khoản");
}

export function clearedTwoFactor() {
  return { totpSecret: null, totpPendingSecret: null, totpLastStep: -1, recoveryCodes: [] as string[] };
}
