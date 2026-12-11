import "server-only";
import { isValidObjectId, type Types } from "mongoose";
import { connectDb } from "../db";
import { Order, type OrderDoc } from "../models/Order";
import { ServiceError } from "./errors";
import { returnStock, takeStock, type StockItem } from "./stock";
import { PACKAGINGS, type Packaging } from "@/lib/schemas/product";
import {
  ORDER_FLOW,
  ORDER_STATUS_LABELS,
  normalizePhone,
  type AdminOrderDTO,
  type AdminOrderRow,
  type OrderLookupDTO,
  type OrderStatus,
  type PaymentMethod,
  type PaymentStatus,
} from "@/lib/schemas/order";

const packagingOf = (v: string | null | undefined): Packaging | "" => (PACKAGINGS.includes(v as Packaging) ? (v as Packaging) : "");

type LeanOrder = OrderDoc & { createdAt: Date };

// "0901234567" -> "090****567"
function maskPhone(phone: string): string {
  const p = normalizePhone(phone);
  return p.length > 6 ? `${p.slice(0, 3)}${"*".repeat(p.length - 6)}${p.slice(-3)}` : "***";
}

// Public order lookup by code alone (decision 2026-12-04): the code is the customer's key, so the
// result stays masked and the action is rate limited per IP.
export async function lookupOrder(code: string): Promise<OrderLookupDTO | null> {
  await connectDb();
  const doc = await Order.findOne({ code }).lean<LeanOrder>();
  return doc?.customer ? toLookupDTO(doc) : null;
}

// The same masked view, for callers that already proved access (the checkout success page,
// which only shows orders this browser just placed).
export async function getOrderSummary(code: string): Promise<OrderLookupDTO | null> {
  await connectDb();
  const doc = await Order.findOne({ code }).lean<LeanOrder>();
  return doc?.customer ? toLookupDTO(doc) : null;
}

// A signed-in customer's own orders, newest first (/account).
export async function listOrdersForUser(userId: string): Promise<AdminOrderRow[]> {
  if (!isValidObjectId(userId)) return [];
  await connectDb();
  const docs = await Order.find({ user: userId }).sort({ createdAt: -1 }).limit(50).lean<LeanOrder[]>();
  return docs.map(toRow);
}

function toLookupDTO(doc: LeanOrder): OrderLookupDTO {
  const customer = doc.customer!;
  return {
    code: doc.code,
    status: doc.status as OrderStatus,
    statusHistory: (doc.statusHistory ?? []).map((h) => ({ status: h.status as OrderStatus, at: h.at.toISOString() })),
    recipient: {
      name: customer.name,
      phone: maskPhone(customer.phone),
      area: [customer.ward, customer.province].filter(Boolean).join(", "),
    },
    items: doc.items.map((i) => ({
      code: i.code,
      name: i.name,
      price: i.price,
      quantity: i.quantity,
      image: i.image ?? null,
      packaging: packagingOf(i.packaging),
      preorder: i.preorder ?? false,
      preorderEta: i.preorderEta ?? "",
    })),
    subtotal: doc.subtotal,
    shippingFee: doc.shippingFee,
    total: doc.total,
    paymentMethod: doc.paymentMethod as PaymentMethod,
    paymentStatus: doc.paymentStatus as PaymentStatus,
    createdAt: doc.createdAt.toISOString(),
  };
}

// --- Admin

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function listOrdersForAdmin(filter: { status?: OrderStatus; q?: string }): Promise<{
  orders: AdminOrderRow[];
  counts: Record<OrderStatus | "all", number>;
}> {
  await connectDb();
  const search: Record<string, unknown> = {};
  if (filter.q) {
    const rx = new RegExp(escapeRegex(filter.q), "i");
    // "WS261130K7QM" (as written in a bank transfer note) also finds "WS261130-K7QM".
    const compact = filter.q.replace(/[^a-z0-9]/gi, "");
    const codeRx = new RegExp(compact.split("").map(escapeRegex).join("-?"), "i");
    search.$or = [
      { code: rx },
      ...(compact ? [{ code: codeRx }] : []),
      { "customer.name": rx },
      { "customer.phone": rx },
      { "customer.phone": normalizePhone(filter.q) },
    ];
  }
  const [docs, grouped] = await Promise.all([
    Order.find(filter.status ? { ...search, status: filter.status } : search)
      .sort({ createdAt: -1 })
      .limit(200)
      .lean<LeanOrder[]>(),
    Order.aggregate<{ _id: OrderStatus; n: number }>([{ $match: search }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
  ]);
  const counts = { all: 0, pending: 0, confirmed: 0, shipping: 0, completed: 0, cancelled: 0 };
  for (const g of grouped) {
    counts[g._id] = g.n;
    counts.all += g.n;
  }
  return {
    counts,
    orders: docs.map(toRow),
  };
}

function toRow(d: LeanOrder): AdminOrderRow {
  return {
    code: d.code,
    customerName: d.customer?.name ?? "",
    customerPhone: d.customer?.phone ?? "",
    itemCount: d.items.reduce((sum, i) => sum + i.quantity, 0),
    total: d.total,
    paymentMethod: d.paymentMethod as PaymentMethod,
    paymentStatus: d.paymentStatus as PaymentStatus,
    status: d.status as OrderStatus,
    createdAt: d.createdAt.toISOString(),
  };
}

export async function getOrderForAdmin(code: string): Promise<AdminOrderDTO | null> {
  await connectDb();
  const d = await Order.findOne({ code }).lean<LeanOrder & { _id: Types.ObjectId; updatedAt: Date }>();
  if (!d || !d.customer) return null;
  return {
    id: d._id.toString(),
    code: d.code,
    customer: {
      name: d.customer.name,
      phone: d.customer.phone,
      email: d.customer.email ?? "",
      province: d.customer.province,
      ward: d.customer.ward,
      address: d.customer.address,
      note: d.customer.note ?? "",
    },
    items: d.items.map((i) => ({
      productId: i.product.toString(),
      code: i.code,
      name: i.name,
      price: i.price,
      quantity: i.quantity,
      image: i.image ?? null,
      packaging: packagingOf(i.packaging),
      preorder: i.preorder ?? false,
      preorderEta: i.preorderEta ?? "",
    })),
    subtotal: d.subtotal,
    shippingFee: d.shippingFee,
    total: d.total,
    paymentMethod: d.paymentMethod as PaymentMethod,
    paymentStatus: d.paymentStatus as PaymentStatus,
    status: d.status as OrderStatus,
    paymentExpiresAt: d.paymentExpiresAt ? d.paymentExpiresAt.toISOString() : null,
    createdAt: d.createdAt.toISOString(),
    updatedAt: d.updatedAt.toISOString(),
    statusHistory: (d.statusHistory ?? []).map((h) => ({ status: h.status as OrderStatus, at: h.at.toISOString() })),
    activity: (d.activity ?? []).map((a) => ({ at: a.at.toISOString(), by: a.by, text: a.text })),
    cancelReason: d.cancelReason ?? "",
    internalNote: d.internalNote ?? "",
    stockDeducted: d.stockDeducted ?? false,
  };
}

const CHANGED_ELSEWHERE = "Đơn vừa được người khác cập nhật. Tải lại trang để xem trạng thái mới.";

// Every change is conditional on the status the admin was looking at, so two people clicking at
// once can't both apply a step.
async function updateFromStatus(code: string, from: OrderStatus, update: Record<string, unknown>) {
  const res = await Order.updateOne({ code, status: from }, update);
  if (res.matchedCount === 0) throw new ServiceError(CHANGED_ELSEWHERE);
}

const log = (by: string, text: string, at = new Date()) => ({ at, by, text });
const label = ORDER_STATUS_LABELS;

export async function advanceOrder(code: string, from: OrderStatus, by: string): Promise<OrderStatus> {
  const i = (ORDER_FLOW as readonly OrderStatus[]).indexOf(from);
  if (i < 0 || i === ORDER_FLOW.length - 1) throw new ServiceError("Đơn này không thể chuyển tiếp.");
  const to = ORDER_FLOW[i + 1];
  await connectDb();
  const at = new Date();
  await updateFromStatus(code, from, {
    $set: { status: to },
    $push: { statusHistory: { status: to, at }, activity: log(by, `${label[from]} → ${label[to]}`, at) },
  });
  return to;
}

// Stock lines of an order: each item with the packaging version it took stock from.
function stockItems(doc: LeanOrder): StockItem[] {
  return doc.items.map((i) => ({ product: i.product, quantity: i.quantity, code: i.code, packaging: packagingOf(i.packaging) }));
}

export async function cancelOrder(code: string, from: OrderStatus, reason: string, by: string): Promise<{ restocked: boolean }> {
  if (from === "completed" || from === "cancelled") throw new ServiceError("Đơn đã hoàn tất hoặc đã hủy, không thể hủy.");
  await connectDb();
  const doc = await Order.findOne({ code, status: from }).lean<LeanOrder>();
  if (!doc) throw new ServiceError(CHANGED_ELSEWHERE);
  // Orders placed while stock was not counted (stockDeducted false) took nothing, so give nothing back.
  const restock = doc.stockDeducted ?? false;
  const at = new Date();
  await updateFromStatus(code, from, {
    $set: { status: "cancelled", cancelReason: reason },
    $push: {
      statusHistory: { status: "cancelled", at },
      activity: log(by, `Hủy đơn ở bước "${label[from]}". Lý do: ${reason}${restock ? ". Đã hoàn kho." : ""}`, at),
    },
  });
  if (restock) await returnStock(stockItems(doc));
  return { restocked: restock };
}

// "Hoàn tác": back to the previous step, for a click made by mistake.
export async function undoOrderStatus(code: string, from: OrderStatus, by: string): Promise<OrderStatus> {
  await connectDb();
  const doc = await Order.findOne({ code, status: from }).lean<LeanOrder>();
  if (!doc) throw new ServiceError(CHANGED_ELSEWHERE);
  const previous = (doc.statusHistory ?? []).at(-2)?.status as OrderStatus | undefined;
  if (from === "pending" || !previous) throw new ServiceError("Không có bước trước để quay lại.");

  // Undoing a cancel takes the items out of stock again first, so a shortage changes nothing.
  const restock = from === "cancelled" && (doc.stockDeducted ?? false);
  if (restock) {
    const taken = await takeStock(stockItems(doc));
    if (!taken.ok) throw new ServiceError(`Không đủ hàng để khôi phục đơn: ${taken.shortOf} không còn đủ tồn kho.`);
  }
  try {
    await updateFromStatus(code, from, {
      $set: { status: previous, ...(from === "cancelled" ? { cancelReason: "" } : {}) },
      $pop: { statusHistory: 1 },
      $push: { activity: log(by, `Hoàn tác: ${label[from]} → ${label[previous]}`) },
    });
  } catch (err) {
    if (restock) await returnStock(stockItems(doc));
    throw err;
  }
  return previous;
}

export async function setOrderPaid(code: string, paid: boolean, by: string): Promise<void> {
  await connectDb();
  const doc = await Order.findOne({ code }).select("paymentMethod").lean<LeanOrder>();
  if (!doc) throw new ServiceError("Không tìm thấy đơn hàng");
  // Unmarking puts a transfer back to "waiting for the transfer", a COD order to "not paid yet".
  const unpaid: PaymentStatus = doc.paymentMethod === "transfer" ? "pending" : "unpaid";
  const res = await Order.updateOne(
    { code, paymentStatus: paid ? { $ne: "paid" } : "paid" },
    {
      $set: { paymentStatus: paid ? "paid" : unpaid },
      $push: { activity: log(by, paid ? "Đánh dấu đã thu tiền" : "Bỏ đánh dấu đã thu tiền") },
    },
  );
  if (res.matchedCount === 0) throw new ServiceError(CHANGED_ELSEWHERE);
}

export async function saveOrderNote(code: string, note: string, by: string): Promise<void> {
  await connectDb();
  const res = await Order.updateOne(
    { code },
    { $set: { internalNote: note }, $push: { activity: log(by, note ? "Cập nhật ghi chú nội bộ" : "Xóa ghi chú nội bộ") } },
  );
  if (res.matchedCount === 0) throw new ServiceError("Không tìm thấy đơn hàng");
}
