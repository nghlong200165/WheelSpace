import "server-only";
import { randomInt } from "node:crypto";
import { isValidObjectId, mongo, type Types } from "mongoose";
import { connectDb } from "../db";
import { Order } from "../models/Order";
import { Product, type ProductDoc } from "../models/Product";
import { ServiceError } from "./errors";
import { getSettings } from "./settings";
import { PAYMENT_METHOD_LABELS, type CheckoutInput } from "@/lib/schemas/order";
import { variantsOf } from "./products";
import { returnStock, takeStock, type StockItem } from "./stock";
import { PACKAGING_LABELS, type Packaging } from "@/lib/schemas/product";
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
// items are taken out of stock all-or-nothing (from the packaging version bought), then the order is saved.
export async function placeOrder(input: CheckoutInput, userId: string | null): Promise<string> {
  await connectDb();

  // One line per model and version; duplicates merged (the browser cart shouldn't have any, but the
  // input is untrusted).
  const lines = new Map<string, { productId: string; pack: Packaging; quantity: number }>();
  for (const line of input.items) {
    if (!isValidObjectId(line.productId)) throw new ServiceError("Giỏ hàng có sản phẩm không hợp lệ.");
    const key = `${line.productId}:${line.pack}`;
    lines.set(key, { ...line, quantity: (lines.get(key)?.quantity ?? 0) + line.quantity });
  }

  const ids = [...new Set([...lines.values()].map((l) => l.productId))];
  const products = await Product.find({ _id: { $in: ids }, isVisible: true }).lean<LeanProduct[]>();
  if (products.length !== ids.length) {
    throw new ServiceError("Một số mẫu trong giỏ không còn bán. Vui lòng kiểm tra lại giỏ hàng.");
  }
  const byId = new Map(products.map((p) => [p._id.toString(), p]));
  // The version each line asked for, with its current price; it must exist and have enough stock.
  const resolved = [...lines.values()].map((l) => {
    const p = byId.get(l.productId)!;
    return { line: l, product: p, variant: variantsOf(p).find((v) => v.kind === l.pack) };
  });
  const problems = resolved.flatMap(({ line, product, variant }) => {
    const label = `${product.name} (${PACKAGING_LABELS[line.pack]})`;
    if (!variant) return [`${product.name} không còn bản ${PACKAGING_LABELS[line.pack]}`];
    if (line.quantity <= variant.stock) return [];
    if (variant.stock === 0) return [`${label} ${product.isPreorder ? "đã hết suất pre-order" : "đã hết"}`];
    return [`${label} chỉ còn ${variant.stock} ${product.isPreorder ? "suất" : "chiếc"}`];
  });
  if (problems.length) throw new ServiceError(`Không đủ hàng: ${problems.join("; ")}. Vui lòng cập nhật giỏ hàng.`);

  const settings = await getSettings();
  const methodOn =
    input.paymentMethod === "cod" ? settings.codEnabled : settings.transferEnabled && !!settings.bankQrImage;
  if (!methodOn) throw new ServiceError("Cách thanh toán này đang tạm ngưng. Vui lòng chọn cách khác.", "paymentMethod");

  const items = resolved.map(({ line, product: p, variant }) => ({
    product: p._id,
    code: p.code,
    name: p.name,
    price: variant!.price,
    quantity: line.quantity,
    image: p.images?.[0] ?? null,
    packaging: line.pack,
    preorder: p.isPreorder ?? false,
    preorderEta: p.isPreorder ? (p.preorderEta ?? "") : "",
  }));
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const shippingFee = shippingFeeFor(input.customer.province, subtotal, settings);

  const stockItems: StockItem[] = items.map((i) => ({ product: i.product, quantity: i.quantity, code: i.code, packaging: i.packaging }));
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
