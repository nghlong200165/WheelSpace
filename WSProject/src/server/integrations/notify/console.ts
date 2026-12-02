import "server-only";
import type { ShopNotifier } from "./types";

// Free, dev only: prints the alert to the server log instead of sending it.
export const consoleNotifier: ShopNotifier = {
  name: "console",
  async send(html) {
    console.info(`[notify:console]\n${html.replace(/<[^>]+>/g, "")}`);
  },
};
