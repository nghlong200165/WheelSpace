import "server-only";
import { notifier } from "../integrations/notify";
import { getOrderForAdmin } from "./orders";
import { formatVnd } from "@/lib/format";
import { PAYMENT_METHOD_LABELS } from "@/lib/schemas/order";
import { packagingNote, preorderNote } from "@/lib/preorder";
import { SITE_URL } from "@/lib/site-url";

// Telegram HTML: only <, > and & need escaping in text.
function esc(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Builds the "new order" alert for the shop. Exported for the preview in scripts/check-telegram.ts.
export function newOrderMessage(order: NonNullable<Awaited<ReturnType<typeof getOrderForAdmin>>>): string {
  const c = order.customer;
  const lines = [
    `🛒 <b>Đơn mới · ${esc(order.code)}</b>`,
    "",
    `👤 ${esc(c.name)} · <code>${esc(c.phone)}</code>`,
    `📍 ${esc([c.address, c.ward, c.province].filter(Boolean).join(", "))}`,
    "",
    ...order.items.map((i) => `• ${esc(i.name)} (${esc(i.code)}${packagingNote(i) ? `, ${packagingNote(i)}` : ""}) × ${i.quantity}: ${formatVnd(i.price * i.quantity)}${preorderNote(i) ? ` [${preorderNote(i)}]` : ""}`),
    "",
    `Tạm tính ${formatVnd(order.subtotal)} · Ship ${order.shippingFee === 0 ? "miễn phí" : formatVnd(order.shippingFee)}`,
    `💰 <b>Tổng: ${formatVnd(order.total)}</b>`,
    order.paymentMethod === "transfer"
      ? `💳 ${PAYMENT_METHOD_LABELS.transfer}: chờ tiền về, nội dung <code>${esc(order.code.replace(/-/g, ""))}</code>`
      : `💳 ${PAYMENT_METHOD_LABELS.cod}: thu tiền khi giao`,
  ];
  if (c.note) lines.push(`📝 ${esc(c.note)}`);
  lines.push("", `<a href="${SITE_URL}/admin/orders/${encodeURIComponent(order.code)}">Mở đơn trong admin →</a>`);
  return lines.join("\n");
}

// Never throws: a failed alert must not affect the order that was just placed.
export async function notifyNewOrder(code: string): Promise<void> {
  try {
    const order = await getOrderForAdmin(code);
    if (!order) return;
    await notifier().send(newOrderMessage(order));
  } catch (err) {
    console.error(`[notify] new order ${code}:`, err);
  }
}
