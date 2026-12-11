import "server-only";
import type { Types } from "mongoose";
import { Product } from "../models/Product";
import type { Packaging } from "@/lib/schemas/product";

// `packaging` "" is an order line from before packaging versions: the product's Box (or its only stock).
export type StockItem = { product: Types.ObjectId; quantity: number; code: string; packaging: Packaging | "" };

// There is no multi-document transaction on a standalone MongoDB, so stock moves item by item with
// a conditional update, and a shortage rolls back what was already taken. Each version (Box / Card)
// has its own count; the product-level `stock` is their sum and moves with them. A product saved
// before versions has only the product-level count, used for its Box.

async function moveStock(item: StockItem, delta: number): Promise<boolean> {
  const kind = item.packaging || "box";
  const enough = delta < 0 ? { $gte: -delta } : { $gte: 0 };
  const versioned = await Product.updateOne(
    { _id: item.product, variants: { $elemMatch: { kind, stock: enough } } },
    { $inc: { "variants.$.stock": delta, stock: delta } },
  );
  if (versioned.modifiedCount > 0) return true;
  if (kind !== "box") return false;
  const legacy = await Product.updateOne(
    { _id: item.product, "variants.0": { $exists: false }, stock: enough },
    { $inc: { stock: delta } },
  );
  return legacy.modifiedCount > 0;
}

// Takes every item out of stock, or none of them. Returns the code of the item that ran short.
export async function takeStock(items: StockItem[]): Promise<{ ok: true } | { ok: false; shortOf: string }> {
  const taken: StockItem[] = [];
  for (const item of items) {
    if (!(await moveStock(item, -item.quantity))) {
      await returnStock(taken);
      return { ok: false, shortOf: item.code };
    }
    taken.push(item);
  }
  return { ok: true };
}

export async function returnStock(items: StockItem[]): Promise<void> {
  await Promise.all(items.map((i) => moveStock(i, i.quantity)));
}
