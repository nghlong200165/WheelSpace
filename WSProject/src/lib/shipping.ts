import { PROVINCES } from "./provinces";

// Shipping fee per province, all set by the owner in the admin settings. Until a province has been
// set, it uses a starting fee: TP. Hồ Chí Minh (where the shop ships from) 30.000₫, others 100.000₫.
// The free-shipping threshold, when set, applies everywhere.
export function defaultShippingFee(province: string): number {
  return province === "TP. Hồ Chí Minh" ? 30000 : 100000;
}

// Every province with its current fee.
export type ShippingFees = Record<string, number>;

export function withDefaultFees(saved: { province: string; fee: number }[]): ShippingFees {
  const set = new Map(saved.map((s) => [s.province, s.fee]));
  return Object.fromEntries(PROVINCES.map((p) => [p, set.get(p) ?? defaultShippingFee(p)]));
}

export type ShippingRates = { shippingFees: ShippingFees; freeShippingThreshold: number | null };

export function shippingFeeFor(province: string, subtotal: number, rates: ShippingRates): number {
  if (rates.freeShippingThreshold !== null && subtotal >= rates.freeShippingThreshold) return 0;
  return rates.shippingFees[province] ?? defaultShippingFee(province);
}
