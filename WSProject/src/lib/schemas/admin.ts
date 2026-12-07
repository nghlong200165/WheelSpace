import { z } from "zod";
import { passwordProblem } from "@/lib/password-strength";

// owner: everything, including store settings, customers and staff accounts.
// staff: day-to-day work only (products, orders).
export const ADMIN_ROLES = ["owner", "staff"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export const ADMIN_ROLE_LABELS: Record<AdminRole, string> = {
  owner: "Chủ shop",
  staff: "Nhân viên",
};

export const adminEmailSchema = z.email("Email không hợp lệ").trim().toLowerCase();
// Name and email of the admin are checked in the service (changeAdminPassword).
export const adminPasswordSchema = z
  .string()
  .min(8, "Mật khẩu tối thiểu 8 ký tự")
  .max(200)
  .refine((pw) => !passwordProblem(pw), { error: (issue) => passwordProblem(issue.input as string) ?? "" });

export const staffInputSchema = z.object({
  name: z.string().trim().min(1, "Nhập họ tên").max(80),
  email: adminEmailSchema,
  role: z.enum(ADMIN_ROLES, { error: "Chọn cấp" }),
});
export type StaffInput = z.infer<typeof staffInputSchema>;

export const adminNameSchema = z.object({ name: z.string().trim().min(1, "Nhập họ tên").max(80) });

export const adminPasswordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, "Nhập mật khẩu hiện tại"),
    newPassword: adminPasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { path: ["confirmPassword"], message: "Mật khẩu nhập lại không khớp" })
  .refine((v) => v.newPassword !== v.currentPassword, { path: ["newPassword"], message: "Mật khẩu mới phải khác mật khẩu hiện tại" });

// 6-digit app code, or a recovery code ("abcd-efgh") at login.
export const twoFactorCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .transform((v) => v.replace(/\s/g, ""))
    .pipe(z.string().min(1, "Nhập mã").max(20, "Mã không hợp lệ")),
});

export type AdminDTO = {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  isActive: boolean;
  mustChangePassword: boolean;
  locked: boolean;
  twoFactorEnabled: boolean;
  lastLoginAt: string | null;
  createdAt: string;
};
