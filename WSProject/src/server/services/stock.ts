import "server-only";
import type { Types } from "mongoose";
import { Product } from "../models/Product";

export type StockItem = { product: Types.ObjectId; quantity: number; code: string };

// There is no multi-document transaction on a standalone MongoDB, so stock moves item by item with
// a conditional update, and a shortage rolls back what was already taken.

// Takes every item out of stock, or none of them. Returns the code of the item that ran short.
export async function takeStock(items: StockItem[]): Promise<{ ok: true } | { ok: false; shortOf: string }> {
  const taken: StockItem[] = [];
  for (const item of items) {
    const res = await Product.updateOne(
      { _id: item.product, stock: { $gte: item.quantity } },
      { $inc: { stock: -item.quantity } },
    );
    if (res.modifiedCount === 0) {
      await returnStock(taken);
      return { ok: false, shortOf: item.code };
    }
    taken.push(item);
  }
  return { ok: true };
}

export async function returnStock(items: StockItem[]): Promise<void> {
  await Promise.all(items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.quantity } })));
}
