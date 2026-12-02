import "server-only";

// Contract for alerting the shop itself (new orders…), as opposed to messaging customers (email/,
// sms/). `html` may use the small HTML subset Telegram accepts: <b>, <i>, <a href>, <code>.
export interface ShopNotifier {
  readonly name: string;
  send(html: string): Promise<void>;
}
