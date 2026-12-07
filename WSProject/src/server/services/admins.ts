import "server-only";
import { Types, isValidObjectId, mongo } from "mongoose";
import { connectDb } from "../db";
import { AdminUser, type AdminUserDoc } from "../models/AdminUser";
import { generateTempPassword, hashPassword, verifyPassword } from "./password";
import { ServiceError } from "./errors";
import { passwordProblem } from "@/lib/password-strength";
import type { AdminDTO, AdminRole, StaffInput } from "@/lib/schemas/admin";

// 10 tries for admins (decision 2026-12-07), shared by passwords and 2FA codes.
const MAX_FAILED_LOGINS = 10;
const LOCK_MINUTES = 15;

export type LeanAdmin = AdminUserDoc & { _id: Types.ObjectId; createdAt: Date };

// The session layer also needs the version to compare with the cookie.
export type AdminSessionInfo = AdminDTO & { sessionVersion: number };

function toDTO(doc: LeanAdmin, now = new Date()): AdminSessionInfo {
  return {
    id: doc._id.toString(),
    email: doc.email,
    name: doc.name,
    role: doc.role as AdminRole,
    isActive: doc.isActive ?? true,
    mustChangePassword: doc.mustChangePassword ?? false,
    locked: !!doc.lockedUntil && doc.lockedUntil > now,
    twoFactorEnabled: !!doc.totpSecret,
    lastLoginAt: doc.lastLoginAt ? doc.lastLoginAt.toISOString() : null,
    createdAt: doc.createdAt.toISOString(),
    sessionVersion: doc.sessionVersion ?? 0,
  };
}

export async function getAdminById(id: string): Promise<AdminSessionInfo | null> {
  if (!isValidObjectId(id)) return null;
  await connectDb();
  const doc = await AdminUser.findById(id).lean<LeanAdmin>();
  return doc ? toDTO(doc) : null;
}

// Same message for an unknown email and a wrong password, so emails can't be probed.
const WRONG = "Email hoặc mật khẩu không đúng.";

export function assertNotLocked(doc: LeanAdmin, now: Date) {
  if (doc.lockedUntil && doc.lockedUntil > now) {
    const minutes = Math.ceil((doc.lockedUntil.getTime() - now.getTime()) / 60000);
    throw new ServiceError(`Tài khoản tạm khóa do nhập sai nhiều lần. Thử lại sau ${minutes} phút.`);
  }
}

// Wrong passwords and wrong 2FA codes share one counter: 10 misses lock the account for 15 minutes.
// Throws `wrongMessage` (or the lock message on the 10th miss).
export async function failAttempt(doc: LeanAdmin, now: Date, wrongMessage: string, field?: string): Promise<never> {
  const failed = (doc.failedLoginCount ?? 0) + 1;
  const locked = failed >= MAX_FAILED_LOGINS;
  await AdminUser.updateOne(
    { _id: doc._id },
    locked
      ? { $set: { failedLoginCount: 0, lockedUntil: new Date(now.getTime() + LOCK_MINUTES * 60000) } }
      : { $set: { failedLoginCount: failed } },
  );
  if (locked) throw new ServiceError(`Nhập sai ${MAX_FAILED_LOGINS} lần, tài khoản tạm khóa ${LOCK_MINUTES} phút.`);
  throw new ServiceError(wrongMessage, field);
}

// Checks the password only. The caller still has to pass 2FA before starting a session.
export async function loginAdmin(email: string, password: string, now = new Date()): Promise<AdminSessionInfo> {
  await connectDb();
  const doc = await AdminUser.findOne({ email: email.trim().toLowerCase() }).lean<LeanAdmin>();
  if (!doc) {
    // Spend the same time as a real check.
    await verifyPassword(password, "scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA$AAAA");
    throw new ServiceError(WRONG);
  }
  assertNotLocked(doc, now);
  if (!(await verifyPassword(password, doc.passwordHash))) return failAttempt(doc, now, WRONG);
  if (!doc.isActive) throw new ServiceError("Tài khoản này đã bị khóa. Liên hệ chủ shop.");
  return toDTO(doc, now);
}

// After the 2FA step succeeded.
export async function markAdminLoggedIn(id: string, now = new Date()): Promise<void> {
  await AdminUser.updateOne({ _id: id }, { $set: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: now } });
}

export async function listAdmins(): Promise<AdminDTO[]> {
  await connectDb();
  const docs = await AdminUser.find().sort({ role: 1, createdAt: 1 }).lean<LeanAdmin[]>();
  const now = new Date();
  return docs.map((d) => toDTO(d, now));
}

// Returns the temporary password to hand to the new staff member.
export async function createAdmin(input: StaffInput): Promise<string> {
  await connectDb();
  const temp = generateTempPassword();
  try {
    await AdminUser.create({ ...input, passwordHash: await hashPassword(temp), mustChangePassword: true });
  } catch (err) {
    if (err instanceof mongo.MongoServerError && err.code === 11000) {
      throw new ServiceError("Email này đã có tài khoản quản trị", "email");
    }
    throw err;
  }
  return temp;
}

// The shop must always keep at least one active owner.
async function assertNotLastOwner(id: string) {
  const target = await AdminUser.findById(id).lean<LeanAdmin>();
  if (!target) throw new ServiceError("Không tìm thấy tài khoản");
  if (target.role === "owner" && target.isActive) {
    const owners = await AdminUser.countDocuments({ role: "owner", isActive: true });
    if (owners <= 1) throw new ServiceError("Không thể thay đổi chủ shop cuối cùng. Hãy thêm một chủ shop khác trước.");
  }
}

export function assertNotSelf(id: string, actorId: string) {
  if (id === actorId) throw new ServiceError("Không thể tự đổi cấp hoặc tự khóa tài khoản của mình.");
}

export async function setAdminRole(id: string, role: AdminRole, actorId: string): Promise<void> {
  assertNotSelf(id, actorId);
  await connectDb();
  if (role === "staff") await assertNotLastOwner(id);
  const res = await AdminUser.updateOne({ _id: id, role: { $ne: role } }, { $set: { role }, $inc: { sessionVersion: 1 } });
  if (res.matchedCount === 0 && !(await AdminUser.exists({ _id: id }))) throw new ServiceError("Không tìm thấy tài khoản");
}

export async function setAdminActive(id: string, isActive: boolean, actorId: string): Promise<void> {
  assertNotSelf(id, actorId);
  await connectDb();
  if (!isActive) await assertNotLastOwner(id);
  const res = await AdminUser.updateOne(
    { _id: id },
    isActive ? { $set: { isActive, failedLoginCount: 0, lockedUntil: null } } : { $set: { isActive }, $inc: { sessionVersion: 1 } },
  );
  if (res.matchedCount === 0) throw new ServiceError("Không tìm thấy tài khoản");
}

// Owner reset for a forgotten password: new temporary password, old sessions end.
export async function resetAdminPassword(id: string, actorId: string): Promise<string> {
  assertNotSelf(id, actorId);
  await connectDb();
  const temp = generateTempPassword();
  const res = await AdminUser.updateOne(
    { _id: id },
    {
      $set: { passwordHash: await hashPassword(temp), mustChangePassword: true, failedLoginCount: 0, lockedUntil: null },
      $inc: { sessionVersion: 1 },
    },
  );
  if (res.matchedCount === 0) throw new ServiceError("Không tìm thấy tài khoản");
  return temp;
}

// Returns the new session version so the caller can reissue its own cookie.
export async function changeAdminPassword(id: string, current: string, next: string): Promise<number> {
  await connectDb();
  const doc = await AdminUser.findById(id).lean<LeanAdmin>();
  if (!doc) throw new ServiceError("Không tìm thấy tài khoản");
  if (!(await verifyPassword(current, doc.passwordHash))) {
    throw new ServiceError("Mật khẩu hiện tại không đúng", "currentPassword");
  }
  // Common passwords are refused by the schema; the admin's own name/email only here.
  const problem = passwordProblem(next, [doc.name, doc.email]);
  if (problem) throw new ServiceError(problem, "newPassword");
  const updated = await AdminUser.findByIdAndUpdate(
    id,
    { $set: { passwordHash: await hashPassword(next), mustChangePassword: false }, $inc: { sessionVersion: 1 } },
    { returnDocument: "after" },
  ).lean<LeanAdmin>();
  return updated!.sessionVersion ?? 0;
}

export async function renameAdmin(id: string, name: string): Promise<void> {
  await connectDb();
  await AdminUser.updateOne({ _id: id }, { $set: { name } });
}

// Seed: create the first owner from ADMIN_EMAIL / ADMIN_PASSWORD when no owner exists yet.
export async function ensureOwner(email: string, password: string): Promise<"created" | "exists"> {
  await connectDb();
  if (await AdminUser.exists({ role: "owner" })) return "exists";
  await AdminUser.create({
    email,
    name: "Chủ shop",
    role: "owner",
    passwordHash: await hashPassword(password),
  });
  return "created";
}
