// Pre-order release date (decision 2026-12-09): makers announce a month or a quarter, never a day.
// Stored as "YYYY-MM" (month) or "YYYY-Qn" (quarter); "" = not announced yet.

export const ETA_PATTERN = /^\d{4}-(0[1-9]|1[0-2]|Q[1-4])$/;

export function etaLabel(eta: string): string {
  const m = /^(\d{4})-(\d{2}|Q[1-4])$/.exec(eta);
  if (!m) return "Chưa có lịch";
  const [, year, part] = m;
  return part.startsWith("Q") ? `Quý ${part.slice(1)}/${year}` : `Tháng ${Number(part)}/${year}`;
}

// Short form for badges: "T3/2027", "Q2/2027".
export function etaShort(eta: string): string {
  const m = /^(\d{4})-(\d{2}|Q[1-4])$/.exec(eta);
  if (!m) return "";
  const [, year, part] = m;
  return part.startsWith("Q") ? `${part}/${year}` : `T${Number(part)}/${year}`;
}

// Orders releases by when they are due; a quarter sorts at its last month (it may land that late),
// and "not announced" goes last.
export function etaSortKey(eta: string): string {
  const m = /^(\d{4})-(\d{2}|Q[1-4])$/.exec(eta);
  if (!m) return "9999-99";
  const [, year, part] = m;
  const month = part.startsWith("Q") ? Number(part.slice(1)) * 3 : Number(part);
  return `${year}-${String(month).padStart(2, "0")}`;
}

// Admin form: the year and period picked separately, joined here ("" when either is missing).
export function joinEta(year: string, period: string): string {
  if (!/^\d{4}$/.test(year)) return "";
  if (/^M(0?[1-9]|1[0-2])$/.test(period)) return `${year}-${period.slice(1).padStart(2, "0")}`;
  if (/^Q[1-4]$/.test(period)) return `${year}-${period}`;
  return "";
}

export function splitEta(eta: string): { year: string; period: string } {
  const m = /^(\d{4})-(\d{2}|Q[1-4])$/.exec(eta);
  if (!m) return { year: "", period: "" };
  return { year: m[1], period: m[2].startsWith("Q") ? m[2] : `M${Number(m[2])}` };
}

// Line note for an ordered item: "Pre-order · dự kiến Quý 2/2027" ("" for an item that had arrived).
export function preorderNote(item: { preorder: boolean; preorderEta: string }): string {
  if (!item.preorder) return "";
  return item.preorderEta ? `Pre-order · dự kiến ${etaLabel(item.preorderEta)}` : "Pre-order · chưa có lịch về";
}

// "Box" / "Card" for an ordered item ("" on orders from before packaging versions).
export function packagingNote(item: { packaging: "box" | "card" | "" }): string {
  return item.packaging === "box" ? "Box" : item.packaging === "card" ? "Card" : "";
}
