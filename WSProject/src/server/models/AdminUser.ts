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
  },
  { timestamps: true },
);

export type AdminUserDoc = InferSchemaType<typeof adminUserSchema>;

// Replace the cached model on dev hot reload (see Product.ts).
if (models.AdminUser) deleteModel("AdminUser");
export const AdminUser: Model<AdminUserDoc> = model<AdminUserDoc>("AdminUser", adminUserSchema);
