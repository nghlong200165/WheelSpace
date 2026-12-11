import { z } from "zod";
import { passwordProblem } from "@/lib/password-strength";
import { PROVINCES } from "@/lib/provinces";
import { checkWard, withCanonicalWard } from "@/lib/wards";
import { phoneSchema } from "./order";

export const MIN_PASSWORD_LENGTH = 8;

// "0901 234 567" / "+84901234567" -> "0901234567"
export function normalizePhone(input: string): string {
  const compact = input.replace(/[\s.()-]/g, "");
  return compact.startsWith("+84") ? `0${compact.slice(3)}` : compact;
}

export type Identifier = { kind: "phone"; value: string } | { kind: "email"; value: string };

// Login step 1 accepts either a Vietnamese phone number or an email address.
export function parseIdentifier(input: string): Identifier | null {
  const trimmed = input.trim();
  if (trimmed.includes("@")) {
    const email = trimmed.toLowerCase();
    return z.email().safeParse(email).success ? { kind: "email", value: email } : null;
  }
  const phone = normalizePhone(trimmed);
  return /^0\d{9}$/.test(phone) ? { kind: "phone", value: phone } : null;
}

export const emailSchema = z.string().trim().toLowerCase().min(1, "Nhập email").pipe(z.email("Email không hợp lệ"));

// Common passwords and runs are refused here; the account's own name/phone/email are checked where
// they are known (register below, services for change and reset).
const passwordSchema = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `Mật khẩu tối thiểu ${MIN_PASSWORD_LENGTH} ký tự`)
  .max(128, "Mật khẩu quá dài")
  .refine((pw) => !passwordProblem(pw), { error: (issue) => passwordProblem(issue.input as string) ?? "" });

export const registerInputSchema = z
  .object({
    name: z.string().trim().min(1, "Nhập họ tên").max(120),
    phone: z.string().transform(normalizePhone).pipe(z.string().regex(/^0\d{9}$/, "Số điện thoại không hợp lệ")),
    // Required since 2026-12-07: it is where the forgot-password link goes.
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, { path: ["confirmPassword"], message: "Mật khẩu nhập lại không khớp" })
  .superRefine((v, ctx) => {
    const problem = passwordProblem(v.password, [v.name, v.phone, v.email]);
    if (problem) ctx.addIssue({ code: "custom", path: ["password"], message: problem });
  });

export type RegisterInput = z.infer<typeof registerInputSchema>;

export const passwordResetSchema = z
  .object({
    token: z.string().min(1),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { path: ["confirmPassword"], message: "Mật khẩu nhập lại không khớp" });

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string(),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { path: ["confirmPassword"], message: "Mật khẩu nhập lại không khớp" });

// Default shipping address saved on the customer's account (pre-fills checkout).
export const addressInputSchema = z
  .object({
    name: z.string().trim().min(1, "Nhập họ tên").max(120),
    phone: phoneSchema,
    province: z.enum(PROVINCES, { error: "Chọn tỉnh / thành phố" }),
    ward: z.string().trim().min(1, "Nhập phường / xã").max(120),
    address: z.string().trim().min(1, "Nhập địa chỉ").max(300),
  })
  // TP.HCM: ward from the post-2025 list, stored under its official name (src/lib/wards).
  .superRefine(checkWard)
  .transform(withCanonicalWard);

export type AddressInput = z.infer<typeof addressInputSchema>;
// A saved address as read back: older ones may hold free-text provinces from before the list.
export type SavedAddress = Omit<AddressInput, "province"> & { province: string };

export type UserDTO = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  avatarUrl: string | null;
  hasPassword: boolean;
  hasGoogle: boolean;
  blocked: boolean;
  sessionVersion: number;
  address: SavedAddress | null;
  wishlist: string[];
  createdAt: string;
};
