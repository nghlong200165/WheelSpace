import "server-only";
import { randomInt } from "node:crypto";
import { isValidObjectId, mongo, type Types } from "mongoose";
import { connectDb } from "../db";
import { Order } from "../models/Order";
import { Product, type ProductDoc } from "../models/Product";
import { ServiceError } from "./errors";
import { getSettings } from "./settings";
import { returnStock, takeStock, type StockItem } from "./stock";
import { PAYMENT_METHOD_LABELS, type CheckoutInput } from "@/lib/schemas/order";
import { shippingFeeFor } from "@/lib/shipping";

type LeanProduct = ProductDoc & { _id: Types.ObjectId };

// No 0/O/1/I: codes are read out over the phone and typed into bank transfer notes.
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const datePart = new Intl.DateTimeFormat("en-GB", {
  year: "2-digit",
  month: "2-digit",
  day: "2-digit",
  timeZone: "Asia/Ho_Chi_Minh",
});

// "WS261130-K7QM": order date (Vietnam time) + 4 random characters, so codes can't be guessed.
export function newOrderCode(now = new Date()): string {
  const p = Object.fromEntries(datePart.formatToParts(now).map((x) => [x.type, x.value]));
  const suffix = Array.from({ length: 4 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
  return `WS${p.year}${p.month}${p.day}-${suffix}`;
}

// Places an order: prices and shipping are recomputed here (never trusted from the browser), the
// items are taken out of stock all-or-nothing, then the order is saved.
export async function placeOrder(input: CheckoutInput, userId: string | null): Promise<string> {
  await connectDb();

  // Merge duplicate lines (the browser cart shouldn't have any, but the input is untrusted).
  const quantities = new Map<string, number>();
  for (const line of input.items) {
    if (!isValidObjectId(line.productId)) throw new ServiceError("Giỏ hàng có sản phẩm không hợp lệ.");
    quantities.set(line.productId, (quantities.get(line.productId) ?? 0) + line.quantity);
  }

  const products = await Product.find({ _id: { $in: [...quantities.keys()] }, isVisible: true }).lean<LeanProduct[]>();
  if (products.length !== quantities.size) {
    throw new ServiceError("Một số mẫu trong giỏ không còn bán. Vui lòng kiểm tra lại giỏ hàng.");
  }
  const short = products.filter((p) => quantities.get(p._id.toString())! > p.stock);
  if (short.length) {
    throw new ServiceError(
      `Không đủ hàng: ${short.map((p) => (p.stock === 0 ? `${p.name} đã hết` : `${p.name} chỉ còn ${p.stock} chiếc`)).join("; ")}. Vui lòng cập nhật giỏ hàng.`,
    );
  }

  const settings = await getSettings();
  const methodOn =
    input.paymentMethod === "cod" ? settings.codEnabled : settings.transferEnabled && !!settings.bankQrImage;
  if (!methodOn) throw new ServiceError("Cách thanh toán này đang tạm ngưng. Vui lòng chọn cách khác.", "paymentMethod");

  const items = products.map((p) => ({
    product: p._id,
    code: p.code,
    name: p.name,
    price: p.price,
    quantity: quantities.get(p._id.toString())!,
    image: p.images?.[0] ?? null,
  }));
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const shippingFee = shippingFeeFor(input.customer.province, subtotal, settings);

  const stockItems: StockItem[] = items.map((i) => ({ product: i.product, quantity: i.quantity, code: i.code }));
  const taken = await takeStock(stockItems);
  if (!taken.ok) {
    // Someone bought it between the check above and now.
    const name = items.find((i) => i.code === taken.shortOf)?.name ?? taken.shortOf;
    throw new ServiceError(`Không đủ hàng: ${name} vừa được người khác mua. Vui lòng cập nhật giỏ hàng.`);
  }

  const now = new Date();
  try {
    for (let attempt = 0; ; attempt++) {
      const code = newOrderCode(now);
      try {
        await Order.create({
          code,
          user: userId && isValidObjectId(userId) ? userId : null,
          customer: { ...input.customer, phone: input.customer.phone.replace(/^\+84/, "0") },
          items,
          subtotal,
          shippingFee,
          total: subtotal + shippingFee,
          paymentMethod: input.paymentMethod,
          // A transfer waits for staff to see the money arrive; COD is paid on delivery.
          paymentStatus: input.paymentMethod === "transfer" ? "pending" : "unpaid",
          status: "pending",
          statusHistory: [{ status: "pending", at: now }],
          activity: [{ at: now, by: "Khách hàng", text: `Đặt hàng (${PAYMENT_METHOD_LABELS[input.paymentMethod]})` }],
          stockDeducted: true,
        });
        return code;
      } catch (err) {
        const duplicateCode = err instanceof mongo.MongoServerError && err.code === 11000;
        if (!duplicateCode || attempt >= 4) throw err;
      }
    }
  } catch (err) {
    await returnStock(stockItems);
    throw err;
  }
}
