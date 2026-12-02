import "server-only";
import { env } from "../../env";
import type { ShopNotifier } from "./types";

// Free: a Telegram bot posts to the shop's chat (a person or a group with staff in it).
// Setup: docs/THIRD_PARTY_SERVICES.md, then `npm run check:telegram` to find the chat id.
export const telegramNotifier: ShopNotifier = {
  name: "telegram",
  async send(html) {
    const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHAT_ID: chatId } = env();
    if (!token || !chatId) throw new Error("NOTIFY_PROVIDER=telegram needs TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID");
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: html, parse_mode: "HTML", link_preview_options: { is_disabled: true } }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { description?: string };
      throw new Error(`Telegram sendMessage failed (${res.status}): ${body.description ?? "unknown error"}`);
    }
  },
};
