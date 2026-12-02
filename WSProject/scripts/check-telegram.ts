// Telegram setup helper for new-order alerts.
//
//   npm run check:telegram
//
// 1. With TELEGRAM_BOT_TOKEN only: checks the token and lists the chats that messaged the bot,
//    so you can copy the chat id into TELEGRAM_CHAT_ID.
// 2. With TELEGRAM_CHAT_ID too: sends a test message there.

const token = process.env.TELEGRAM_BOT_TOKEN;
const chatId = process.env.TELEGRAM_CHAT_ID;

async function api<T>(method: string, body?: object): Promise<T> {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  const json = (await res.json()) as { ok: boolean; result: T; description?: string };
  if (!json.ok) throw new Error(`${method}: ${json.description ?? res.status}`);
  return json.result;
}

type Chat = { id: number; type: string; title?: string; first_name?: string; username?: string };
type Update = { message?: { chat: Chat }; my_chat_member?: { chat: Chat } };

async function main() {
  if (!token) {
    console.log("TELEGRAM_BOT_TOKEN chưa có trong .env.local. Tạo bot với @BotFather rồi dán token vào.");
    process.exitCode = 1;
    return;
  }
  const bot = await api<{ username: string }>("getMe");
  console.log(`Bot OK: @${bot.username}`);

  const updates = await api<Update[]>("getUpdates");
  const chats = new Map<number, Chat>();
  for (const u of updates) {
    const chat = u.message?.chat ?? u.my_chat_member?.chat;
    if (chat) chats.set(chat.id, chat);
  }
  if (chats.size === 0) {
    console.log(`Chưa thấy chat nào. Mở Telegram, nhắn "hi" cho @${bot.username} (hoặc thêm bot vào nhóm rồi nhắn trong nhóm), rồi chạy lại lệnh này.`);
  } else {
    console.log("Các chat đã nhắn cho bot (copy số id vào TELEGRAM_CHAT_ID):");
    for (const c of chats.values()) {
      console.log(`  id=${c.id}  ${c.type}  ${c.title ?? c.first_name ?? ""}${c.username ? ` (@${c.username})` : ""}`);
    }
  }

  if (chatId) {
    await api("sendMessage", {
      chat_id: chatId,
      text: "✅ <b>WheelSpace</b> đã kết nối Telegram. Từ giờ đơn mới sẽ báo vào đây.",
      parse_mode: "HTML",
    });
    console.log(`Đã gửi tin thử tới chat ${chatId}.`);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
