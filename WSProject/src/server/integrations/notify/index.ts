import "server-only";
import { env } from "../../env";
import { consoleNotifier } from "./console";
import { telegramNotifier } from "./telegram";
import type { ShopNotifier } from "./types";

export type { ShopNotifier } from "./types";

// Picks the provider from NOTIFY_PROVIDER: "console" in development, "telegram" in production.
export function notifier(): ShopNotifier {
  switch (env().NOTIFY_PROVIDER) {
    case "console":
      return consoleNotifier;
    case "telegram":
      return telegramNotifier;
  }
}
