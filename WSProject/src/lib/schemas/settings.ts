import { z } from "zod";
import { PROVINCES } from "@/lib/provinces";
import { withDefaultFees, type ShippingFees } from "@/lib/shipping";

export const settingsInputSchema = z.object({
  // null = no free-shipping threshold.
  freeShippingThreshold: z.coerce
    .number({ error: "Ngưỡng không hợp lệ" })
    .int()
    .min(0, "Ngưỡng không hợp lệ")
    .nullable(),
  // http(s) only: this value is rendered as a link href on the storefront.
  messengerUrl: z.union([
    z.url({ protocol: /^https?$/, error: "Link phải bắt đầu bằng http:// hoặc https://" }),
    z.literal(""),
  ]),
  contactPhone: z.string().trim().max(20),
  contactEmail: z.union([z.email("Email không hợp lệ"), z.literal("")]),
  // Footer "Nhắn shop": chat on Zalo (zalo.me/<number>) and Instagram DM (ig.me/m/<username>).
  zaloPhone: z
    .string()
    .transform((v) => v.replace(/[\s.()-]/g, "").replace(/^\+84/, "0"))
    .pipe(z.union([z.string().regex(/^0\d{9}$/, "Số Zalo gồm 10 chữ số, ví dụ 0981 313 142"), z.literal("")])),
  instagramUsername: z
    .string()
    .trim()
    // Accepts "@name" or a pasted profile link.
    .transform((v) => v.replace(/^(https?:\/\/)?(www\.)?(instagram\.com|ig\.me\/m)\//i, "").replace(/^@/, "").replace(/[/?#].*$/, ""))
    .pipe(z.union([z.string().regex(/^[A-Za-z0-9._]{1,30}$/, "Tên Instagram chỉ gồm chữ, số, dấu chấm và gạch dưới"), z.literal("")])),
  codEnabled: z.boolean(),
  transferEnabled: z.boolean(),
  // Shown next to the QR code at checkout so the customer can also type the transfer by hand.
  bankName: z.string().trim().max(80),
  bankAccountNumber: z.string().trim().max(30).regex(/^[0-9 ]*$/, "Số tài khoản chỉ gồm chữ số"),
  bankAccountName: z.string().trim().max(80),
});

export type SettingsInput = z.infer<typeof settingsInputSchema>;
// bankQrImage is uploaded separately (a file, not a form text field); shipping fees are edited one
// province at a time (shippingFeeInputSchema).
export type SettingsDTO = SettingsInput & { bankQrImage: string; shippingFees: ShippingFees };

export const shippingFeeInputSchema = z.object({
  province: z.enum(PROVINCES, { error: "Chọn tỉnh / thành phố" }),
  fee: z.coerce.number({ error: "Nhập phí ship" }).int("Phí ship phải là số nguyên").min(0, "Phí ship không hợp lệ").max(10_000_000, "Phí ship quá lớn"),
});

// What the storefront needs to show transfer instructions.
export type BankTransferInfo = Pick<SettingsDTO, "bankName" | "bankAccountNumber" | "bankAccountName" | "bankQrImage">;

export const DEFAULT_SETTINGS: SettingsDTO = {
  shippingFees: withDefaultFees([]),
  freeShippingThreshold: null,
  messengerUrl: "",
  contactPhone: "",
  contactEmail: "",
  zaloPhone: "",
  instagramUsername: "",
  codEnabled: true,
  // Off until the owner uploads the bank QR code.
  transferEnabled: false,
  bankName: "",
  bankAccountNumber: "",
  bankAccountName: "",
  bankQrImage: "",
};
