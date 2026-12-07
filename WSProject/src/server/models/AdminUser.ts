import "server-only";
import { Schema, deleteModel, model, models, type InferSchemaType, type Model } from "mongoose";
import { ADMIN_ROLES } from "@/lib/schemas/admin";

// Shop staff accounts. Kept apart from customer accounts (User) on purpose: a leaked customer
// login or a Google sign-in can never become a way into the admin area.
const adminUserSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ADMIN_ROLES, required: true, default: "staff" },
    isActive: { type: Boolean, default: true },
    // Set for new accounts and owner resets: the next login must pick a new password first.
    mustChangePassword: { type: Boolean, default: false },
    // Bumped on password change, role change or deactivation: older session cookies stop working.
    sessionVersion: { type: Number, default: 0 },
    failedLoginCount: { type: Number, default: 0 },
    lockedUntil: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
    // Two-step login (required for every account). Keys are encrypted (auth/secret-box.ts).
    // totpSecret set = 2FA on. totpPendingSecret = QR shown, waiting for the first code.
    totpSecret: { type: String, default: null },
    totpPendingSecret: { type: String, default: null },
    // Last 30-second step accepted, so the same code can't be used twice.
    totpLastStep: { type: Number, default: -1 },
    // SHA-256 of the unused one-time recovery codes.
    recoveryCodes: { type: [String], default: [] },
  },
  { timestamps: true },
);

export type AdminUserDoc = InferSchemaType<typeof adminUserSchema>;

// Rebuilt on dev hot reload, kept as is in production (see Product.ts).
if (process.env.NODE_ENV !== "production" && models.AdminUser) deleteModel("AdminUser");
export const AdminUser: Model<AdminUserDoc> = (models.AdminUser as Model<AdminUserDoc> | undefined) ?? model<AdminUserDoc>("AdminUser", adminUserSchema);
