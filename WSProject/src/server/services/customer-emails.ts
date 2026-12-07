import "server-only";
import { email } from "../integrations/email";
import { getOrderForAdmin } from "./orders";
import { getSettings } from "./settings";
import { formatVnd } from "@/lib/format";
import { PAYMENT_METHOD_LABELS, type OrderStatus } from "@/lib/schemas/order";
import { SITE_URL } from "@/lib/site-url";

// Emails to the customer about their order (decision 2026-12-04): one when it is placed, one each
// time the shop moves it on or cancels it. Undoing a step sends nothing (it fixes a mis-click).

type Order = NonNullable<Awaited<ReturnType<typeof getOrderForAdmin>>>;
type Mail = { subject: string; text: string; html: string };

function esc(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

const lookupUrl = (code: string) => `${SITE_URL}/order-lookup?code=${encodeURIComponent(code)}`;

// What the customer hears for each step the shop can move the order to.
const STATUS_NEWS: Partial<Record<OrderStatus, { subject: string; line: string }>> = {
  confirmed: { subject: "đã được xác nhận", line: "Shop đã xác nhận đơn và đang chuẩn bị đóng gói." },
  shipping: { subject: "đang được giao", line: "Đơn đã giao cho đơn vị vận chuyển và đang trên đường tới bạn." },
  completed: { subject: "đã hoàn tất", line: "Đơn đã giao thành công. Cảm ơn bạn đã mua hàng ở WheelSpace!" },
  cancelled: { subject: "đã bị hủy", line: "Đơn hàng của bạn đã bị hủy." },
};

// Shared frame: plain, light layout with inline styles (mail apps ignore stylesheets).
function layout(title: string, body: string, code: string): string {
  return `<!doctype html><html lang="vi"><body style="margin:0;background:#f6f5f2;font-family:Arial,Helvetica,sans-serif;color:#121212">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f5f2;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;padding:32px 28px">
<tr><td style="font-size:13px;letter-spacing:4px;font-weight:bold;padding-bottom:28px">WHEELSPACE</td></tr>
<tr><td style="font-size:24px;line-height:1.3;padding-bottom:20px">${title}</td></tr>
${body}
<tr><td style="padding:28px 0 8px"><a href="${lookupUrl(code)}" style="display:inline-block;background:#121212;color:#ffffff;text-decoration:none;font-size:13px;letter-spacing:2px;padding:14px 24px">TRA CỨU ĐƠN ${esc(code)}</a></td></tr>
<tr><td style="font-size:12px;line-height:1.6;color:#6b6b6b;padding-top:24px;border-top:1px solid #e6e4de">Bạn nhận email này vì đã đặt hàng tại <a href="${SITE_URL}" style="color:#6b6b6b">WheelSpace</a>. Cần hỗ trợ, chỉ cần trả lời email này.</td></tr>
</table></td></tr></table></body></html>`;
}

const para = (html: string) => `<tr><td style="font-size:15px;line-height:1.6;padding-bottom:16px">${html}</td></tr>`;

function itemsTable(order: Order): string {
  const rows = order.items
    .map(
      (i) => `<tr><td style="padding:10px 0;border-bottom:1px solid #eeece6;font-size:14px">${esc(i.name)}<br><span style="font-size:12px;color:#6b6b6b">${esc(i.code)} × ${i.quantity}</span></td>
<td align="right" style="padding:10px 0;border-bottom:1px solid #eeece6;font-size:14px;white-space:nowrap">${formatVnd(i.price * i.quantity)}</td></tr>`,
    )
    .join("");
  const sum = (label: string, value: string, bold = false) =>
    `<tr><td style="padding:6px 0;font-size:14px;${bold ? "font-weight:bold" : "color:#6b6b6b"}">${label}</td><td align="right" style="padding:6px 0;font-size:14px;${bold ? "font-weight:bold" : ""}">${value}</td></tr>`;
  return `<tr><td><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}
${sum("Tạm tính", formatVnd(order.subtotal))}
${sum("Phí giao hàng", order.shippingFee === 0 ? "Miễn phí" : formatVnd(order.shippingFee))}
${sum("Tổng cộng", formatVnd(order.total), true)}</table></td></tr>`;
}

function itemsText(order: Order): string {
  return [
    ...order.items.map((i) => `- ${i.name} (${i.code}) x ${i.quantity}: ${formatVnd(i.price * i.quantity)}`),
    `Tạm tính: ${formatVnd(order.subtotal)}`,
    `Phí giao hàng: ${order.shippingFee === 0 ? "Miễn phí" : formatVnd(order.shippingFee)}`,
    `Tổng cộng: ${formatVnd(order.total)}`,
  ].join("\n");
}

export function orderPlacedMail(order: Order, bank: { bankName: string; bankAccountNumber: string; bankAccountName: string }): Mail {
  const c = order.customer;
  const address = [c.address, c.ward, c.province].filter(Boolean).join(", ");
  const transfer = order.paymentMethod === "transfer" && order.paymentStatus !== "paid" && bank.bankAccountNumber;
  const note = order.code.replace(/-/g, "");
  const transferRows: [string, string][] = transfer
    ? [
        ["Ngân hàng", bank.bankName],
        ["Số tài khoản", bank.bankAccountNumber],
        ["Chủ tài khoản", bank.bankAccountName],
        ["Số tiền", formatVnd(order.total)],
        ["Nội dung", note],
      ]
    : [];

  const html = layout(
    `Cảm ơn bạn đã đặt hàng!`,
    [
      para(`Chào ${esc(c.name)}, WheelSpace đã nhận đơn <b>${esc(order.code)}</b>. Shop sẽ kiểm tra và xác nhận sớm. Bạn sẽ nhận email mỗi khi đơn đổi trạng thái.`),
      itemsTable(order),
      para(`<br><b>Giao đến:</b> ${esc(c.name)} · ${esc(c.phone)}<br>${esc(address)}<br><b>Thanh toán:</b> ${PAYMENT_METHOD_LABELS[order.paymentMethod]}${order.paymentMethod === "cod" ? " (trả tiền khi nhận hàng)" : ""}`),
      transfer
        ? `<tr><td style="background:#f6f5f2;padding:16px 18px;font-size:14px;line-height:1.8"><b>Chuyển khoản để shop xử lý đơn:</b><br>${transferRows
            .map(([k, v]) => `${k}: <b>${esc(v)}</b>`)
            .join("<br>")}<br><span style="color:#6b6b6b;font-size:12px">Ghi đúng nội dung để shop đối chiếu nhanh.</span></td></tr>`
        : "",
    ].join(""),
    order.code,
  );

  const text = [
    `Chào ${c.name}, WheelSpace đã nhận đơn ${order.code}. Shop sẽ kiểm tra và xác nhận sớm.`,
    "",
    itemsText(order),
    "",
    `Giao đến: ${c.name} · ${c.phone}, ${address}`,
    `Thanh toán: ${PAYMENT_METHOD_LABELS[order.paymentMethod]}`,
    ...(transfer ? ["", "Chuyển khoản:", ...transferRows.map(([k, v]) => `${k}: ${v}`)] : []),
    "",
    `Tra cứu đơn: ${lookupUrl(order.code)}`,
  ].join("\n");

  return { subject: `Đã nhận đơn ${order.code} · WheelSpace`, text, html };
}

export function orderStatusMail(order: Order): Mail | null {
  const news = STATUS_NEWS[order.status];
  if (!news) return null;
  const reason = order.status === "cancelled" && order.cancelReason ? `Lý do: ${order.cancelReason}` : "";
  const html = layout(
    `Đơn ${esc(order.code)} ${news.subject}`,
    [
      para(`Chào ${esc(order.customer.name)},<br>${news.line}`),
      reason ? para(esc(reason)) : "",
      order.status === "cancelled" ? para("Nếu đây là nhầm lẫn hoặc bạn cần hỗ trợ, hãy trả lời email này.") : "",
      itemsTable(order),
    ].join(""),
    order.code,
  );
  const text = [
    `Chào ${order.customer.name},`,
    news.line,
    ...(reason ? [reason] : []),
    "",
    itemsText(order),
    "",
    `Tra cứu đơn: ${lookupUrl(order.code)}`,
  ].join("\n");
  return { subject: `Đơn ${order.code} ${news.subject} · WheelSpace`, text, html };
}

// Never throw: a mail that fails must not affect the order or the admin's action.
export async function emailOrderPlaced(code: string): Promise<void> {
  try {
    const [order, settings] = await Promise.all([getOrderForAdmin(code), getSettings()]);
    if (!order?.customer.email) return;
    await email().send({ to: order.customer.email, ...orderPlacedMail(order, settings) });
  } catch (err) {
    console.error(`[email] order placed ${code}:`, err);
  }
}

export async function emailOrderStatus(code: string): Promise<void> {
  try {
    const order = await getOrderForAdmin(code);
    const mail = order?.customer.email ? orderStatusMail(order) : null;
    if (!order || !mail) return;
    await email().send({ to: order.customer.email, ...mail });
  } catch (err) {
    console.error(`[email] order status ${code}:`, err);
  }
}
