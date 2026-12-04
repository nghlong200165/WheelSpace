// Sales statistics (/admin/stats): time ranges and the shapes the page shows.
// Days are Vietnam days (UTC+7, no daylight saving), whatever the server's time zone.

export const STATS_TIME_ZONE = "Asia/Ho_Chi_Minh";
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const STATS_RANGES = ["today", "7d", "30d", "month", "last-month"] as const;
export type StatsRange = (typeof STATS_RANGES)[number];

export const STATS_RANGE_LABELS: Record<StatsRange, string> = {
  today: "Hôm nay",
  "7d": "7 ngày",
  "30d": "30 ngày",
  month: "Tháng này",
  "last-month": "Tháng trước",
};

export function isStatsRange(value: unknown): value is StatsRange {
  return (STATS_RANGES as readonly unknown[]).includes(value);
}

// Midnight (Vietnam time) of the day containing `t`, as a real instant.
function vnMidnight(t: number): number {
  return Math.floor((t + VN_OFFSET_MS) / DAY_MS) * DAY_MS - VN_OFFSET_MS;
}

// [from, to) instants for a range, plus the same-length period just before it (for the comparison).
export function statsPeriod(range: StatsRange, now = Date.now()): { from: Date; to: Date; prevFrom: Date; prevTo: Date } {
  const today = vnMidnight(now);
  let from: number;
  let to = today + DAY_MS;
  if (range === "today") from = today;
  else if (range === "7d") from = today - 6 * DAY_MS;
  else if (range === "30d") from = today - 29 * DAY_MS;
  else {
    const vn = new Date(today + VN_OFFSET_MS); // calendar fields read as UTC = Vietnam date
    const monthStart = Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), 1) - VN_OFFSET_MS;
    if (range === "month") from = monthStart;
    else {
      to = monthStart;
      from = Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth() - 1, 1) - VN_OFFSET_MS;
    }
  }
  const length = to - from;
  return { from: new Date(from), to: new Date(to), prevFrom: new Date(from - length), prevTo: new Date(from) };
}

// "YYYY-MM-DD" (Vietnam date) for every day in [from, to).
export function daysBetween(from: Date, to: Date): string[] {
  const days: string[] = [];
  for (let t = from.getTime(); t < to.getTime(); t += DAY_MS) {
    days.push(new Date(t + VN_OFFSET_MS).toISOString().slice(0, 10));
  }
  return days;
}

// Revenue = goods only (subtotal, no shipping), owner's choice. Cancelled orders count nowhere
// except `cancelledOrders`. "Collected": transfer marked paid, or COD completed (the courier took
// the cash) — or any order marked paid. Everything else not cancelled is "to collect".
export type SalesStats = {
  revenue: number;
  collected: number;
  toCollect: number;
  shippingFees: number;
  orders: number;
  cancelledOrders: number;
  averageOrder: number;
  previous: { revenue: number; orders: number };
  daily: { date: string; revenue: number; orders: number }[];
  topProducts: { code: string; name: string; quantity: number; revenue: number }[];
  byPayment: { method: "cod" | "transfer"; orders: number; revenue: number }[];
  topProvinces: { province: string; orders: number; revenue: number }[];
};

// Right now, whatever the range: work waiting for the staff.
export type StatsBacklog = { toConfirm: number; awaitingTransfer: number; shipping: number };
