import "server-only";
import { connectDb } from "../db";
import { Order } from "../models/Order";
import { STATS_TIME_ZONE, daysBetween, statsPeriod, type SalesStats, type StatsBacklog, type StatsRange } from "@/lib/stats";

const TOP = 5;

// See SalesStats in src/lib/stats.ts for what counts as revenue and as collected.
const collectedExpr = {
  $or: [
    { $eq: ["$paymentStatus", "paid"] },
    { $and: [{ $eq: ["$paymentMethod", "cod"] }, { $eq: ["$status", "completed"] }] },
  ],
};

export async function getSalesStats(range: StatsRange, now = Date.now()): Promise<SalesStats> {
  await connectDb();
  const { from, to, prevFrom, prevTo } = statsPeriod(range, now);
  const inRange = { createdAt: { $gte: from, $lt: to } };
  const live = { ...inRange, status: { $ne: "cancelled" } };

  const [totals, previous, cancelledOrders, daily, topProducts, byPayment, topProvinces] = await Promise.all([
    Order.aggregate<{ revenue: number; collected: number; shippingFees: number; orders: number }>([
      { $match: live },
      {
        $group: {
          _id: null,
          revenue: { $sum: "$subtotal" },
          collected: { $sum: { $cond: [collectedExpr, "$subtotal", 0] } },
          shippingFees: { $sum: "$shippingFee" },
          orders: { $sum: 1 },
        },
      },
    ]),
    Order.aggregate<{ revenue: number; orders: number }>([
      { $match: { createdAt: { $gte: prevFrom, $lt: prevTo }, status: { $ne: "cancelled" } } },
      { $group: { _id: null, revenue: { $sum: "$subtotal" }, orders: { $sum: 1 } } },
    ]),
    Order.countDocuments({ ...inRange, status: "cancelled" }),
    Order.aggregate<{ _id: string; revenue: number; orders: number }>([
      { $match: live },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: STATS_TIME_ZONE } },
          revenue: { $sum: "$subtotal" },
          orders: { $sum: 1 },
        },
      },
    ]),
    Order.aggregate<{ _id: string; name: string; quantity: number; revenue: number }>([
      { $match: live },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.code",
          name: { $last: "$items.name" },
          quantity: { $sum: "$items.quantity" },
          revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } },
        },
      },
      { $sort: { quantity: -1, revenue: -1 } },
      { $limit: TOP },
    ]),
    Order.aggregate<{ _id: "cod" | "transfer"; orders: number; revenue: number }>([
      { $match: live },
      { $group: { _id: "$paymentMethod", orders: { $sum: 1 }, revenue: { $sum: "$subtotal" } } },
    ]),
    Order.aggregate<{ _id: string; orders: number; revenue: number }>([
      { $match: live },
      { $group: { _id: "$customer.province", orders: { $sum: 1 }, revenue: { $sum: "$subtotal" } } },
      { $sort: { revenue: -1 } },
      { $limit: TOP },
    ]),
  ]);

  const t = totals[0] ?? { revenue: 0, collected: 0, shippingFees: 0, orders: 0 };
  const byDay = new Map(daily.map((d) => [d._id, d]));
  return {
    revenue: t.revenue,
    collected: t.collected,
    toCollect: t.revenue - t.collected,
    shippingFees: t.shippingFees,
    orders: t.orders,
    cancelledOrders,
    averageOrder: t.orders ? Math.round(t.revenue / t.orders) : 0,
    previous: { revenue: previous[0]?.revenue ?? 0, orders: previous[0]?.orders ?? 0 },
    daily: daysBetween(from, to).map((date) => ({ date, revenue: byDay.get(date)?.revenue ?? 0, orders: byDay.get(date)?.orders ?? 0 })),
    topProducts: topProducts.map((p) => ({ code: p._id, name: p.name, quantity: p.quantity, revenue: p.revenue })),
    byPayment: (["cod", "transfer"] as const).map((method) => {
      const row = byPayment.find((r) => r._id === method);
      return { method, orders: row?.orders ?? 0, revenue: row?.revenue ?? 0 };
    }),
    topProvinces: topProvinces.map((p) => ({ province: p._id, orders: p.orders, revenue: p.revenue })),
  };
}

export async function getStatsBacklog(): Promise<StatsBacklog> {
  await connectDb();
  const [toConfirm, awaitingTransfer, shipping] = await Promise.all([
    Order.countDocuments({ status: "pending" }),
    Order.countDocuments({ paymentMethod: "transfer", paymentStatus: "pending", status: { $ne: "cancelled" } }),
    Order.countDocuments({ status: "shipping" }),
  ]);
  return { toConfirm, awaitingTransfer, shipping };
}
