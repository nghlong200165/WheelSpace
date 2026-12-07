import { z } from "zod";

// "Giới thiệu shop" page (/about), edited by the owner in /admin/about. Empty fields are hidden.
export const MAX_ABOUT_IMAGES = 6;

export const aboutInputSchema = z.object({
  // Free text; a blank line or a line break starts a new paragraph.
  intro: z.string().trim().max(5000, "Tối đa 5000 ký tự"),
  address: z.string().trim().max(200),
  openingHours: z.string().trim().max(200),
  // http(s) only: rendered as a link href on the storefront.
  mapUrl: z.union([
    z.url({ protocol: /^https?$/, error: "Link phải bắt đầu bằng http:// hoặc https://" }),
    z.literal(""),
  ]),
  businessName: z.string().trim().max(160),
  // The person legally responsible for the shop (the seller when selling as an individual).
  ownerName: z.string().trim().max(120),
  taxCode: z.string().trim().max(20).regex(/^[0-9 -]*$/, "Mã số thuế chỉ gồm chữ số"),
  // Existing images to keep, in display order (first = cover). New files come separately.
  images: z.array(z.string()).max(MAX_ABOUT_IMAGES, `Tối đa ${MAX_ABOUT_IMAGES} ảnh`).default([]),
});

export type AboutInput = z.infer<typeof aboutInputSchema>;
export type AboutDTO = AboutInput;

export const EMPTY_ABOUT: AboutDTO = {
  intro: "",
  address: "",
  openingHours: "",
  mapUrl: "",
  businessName: "",
  ownerName: "",
  taxCode: "",
  images: [],
};
