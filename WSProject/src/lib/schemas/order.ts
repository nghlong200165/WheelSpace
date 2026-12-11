import { z } from "zod";
import { PACKAGINGS, type Packaging } from "./product";
import { checkWard, withCanonicalWard } from "../wards";
import { PROVINCES } from "@/lib/provinces";

// transfer: bank transfer to the shop account shown as a QR code; staff confirm it by hand.
export const PAYMENT_METHODS = ["cod", "transfer"] as const;
export const PAYMENT_STATUSES = ["unpaid", "pending", "paid", "expired"] as const;
export const ORDER_STATUSES = ["pending", "confirmed", "shipping", "completed", "cancelled"] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cod: "COD",
  transfer: "Chuyển khoản",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  unpaid: "Chưa thanh toán",
  pending: "Chờ thanh toán",
  paid: "Đã thanh toán",
  expired: "Hết hạn thanh toán",
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  shipping: "Đang giao",
  completed: "Hoàn tất",
  cancelled: "Đã hủy",
};

// Vietnamese mobile numbers: 10 digits starting with 0, or +84 followed by 9 digits.
export const phoneSchema = z
  .string()
  .trim()
  .regex(/^(0|\+84)\d{9}$/, "Số điện thoại không hợp lệ");

// Input accepted from the checkout form.
export const checkoutInputSchema = z.object({
  customer: z.object({
    name: z.string().trim().min(1, "Nhập họ tên").max(120),
    phone: phoneSchema,
    // Required: the order confirmation (with the code needed to look the order up) goes there.
    email: z.string().trim().min(1, "Nhập email").pipe(z.email("Email không hợp lệ")),
    province: z.enum(PROVINCES, { error: "Chọn tỉnh / thành phố" }),
    ward: z.string().trim().min(1, "Nhập phường / xã").max(120),
    address: z.string().trim().min(1, "Nhập địa chỉ").max(300),
    note: z.string().trim().max(500).default(""),
  })
    // TP.HCM: ward from the post-2025 list, stored under its official name (src/lib/wards).
    .superRefine(checkWard)
    .transform(withCanonicalWard),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        // Packaging version (Box / Card); carts saved before versions send none and mean Box.
        pack: z.enum(PACKAGINGS).default("box"),
        quantity: z.number().int().min(1).max(99),
      }),
    )
    .min(1, "Giỏ hàng trống"),
  paymentMethod: z.enum(PAYMENT_METHODS),
});

export type CheckoutInput = z.infer<typeof checkoutInputSchema>;

export const orderLookupSchema = z.object({
  code: z.string().trim().toUpperCase().min(1, "Nhập mã đơn").max(40),
});

// The normal path of an order; "cancelled" can branch off any step before "completed".
export const ORDER_FLOW = ["pending", "confirmed", "shipping", "completed"] as const satisfies readonly OrderStatus[];

// Label of the button that moves an order from this status to the next one.
export const ORDER_NEXT_ACTION: Partial<Record<OrderStatus, string>> = {
  pending: "Xác nhận đơn",
  confirmed: "Bắt đầu giao",
  shipping: "Hoàn tất",
};

export const cancelOrderSchema = z.object({
  reason: z.string().trim().min(1, "Nhập lý do hủy").max(300),
});

// Full order for the admin (no masking).
export type AdminOrderDTO = OrderDTO & {
  statusHistory: { status: OrderStatus; at: string }[];
  activity: { at: string; by: string; text: string }[];
  cancelReason: string;
  internalNote: string;
  stockDeducted: boolean;
};

export type AdminOrderRow = Pick<
  OrderDTO,
  "code" | "total" | "paymentMethod" | "paymentStatus" | "status" | "createdAt"
> & { customerName: string; customerPhone: string; itemCount: number };

// "+84901234567" and "0901234567" are the same number.
export function normalizePhone(phone: string): string {
  return phone.trim().replace(/\s/g, "").replace(/^\+84/, "0");
}

// What the public order lookup shows: anyone with the code + phone can see it, so the recipient
// is masked (no street address, phone shortened).
export type OrderLookupDTO = {
  code: string;
  status: OrderStatus;
  statusHistory: { status: OrderStatus; at: string }[];
  recipient: { name: string; phone: string; area: string };
  items: Omit<OrderItemDTO, "productId">[];
  subtotal: number;
  shippingFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  createdAt: string;
};

export type OrderItemDTO = {
  productId: string;
  code: string;
  name: string;
  price: number;
  quantity: number;
  image: string | null;
  // Packaging version ordered; "" on orders from before versions.
  packaging: Packaging | "";
  // Ordered as a pre-order, with the release announced at the time ("YYYY-MM" / "YYYY-Qn" / "").
  preorder: boolean;
  preorderEta: string;
};

export type OrderDTO = {
  id: string;
  code: string;
  // Stored orders may hold any province text (older orders, samples), not just the checkout list.
  customer: Omit<CheckoutInput["customer"], "province"> & { province: string };
  items: OrderItemDTO[];
  subtotal: number;
  shippingFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  paymentExpiresAt: string | null;
  createdAt: string;
  updatedAt: string;
};
