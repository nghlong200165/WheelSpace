import { FORMER_ALIASES, HCM_WARDS } from "./hcm";

// Ward (phường / xã) lists per province, so the checkout can offer the post-2025 names (decision
// 2026-12-11). Only TP. Hồ Chí Minh so far; other provinces keep a free-text ward.
export const HCM = "TP. Hồ Chí Minh";

export type WardOption = { name: string; former: readonly string[] };

const LISTS: Record<string, readonly (readonly [string, readonly string[]])[]> = { [HCM]: HCM_WARDS };

export function hasWardList(province: string): boolean {
  return province in LISTS;
}

// "Phường Bến Thành" / "q.1" -> "phuong ben thanh" / "quan 1": no accents, lower case, district
// shorthands spelled out, so typing without Vietnamese accents or as "q1" still matches.
export function plainWard(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/\bq\.?\s*(\d+)\b/g, "quan $1")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// Words that only say what kind of unit it is: ignored in a search.
const KIND_WORDS = new Set(["phuong", "xa", "dac", "khu", "p"]);

type Indexed = WardOption & { plainName: string; words: string[] };

const indexCache = new Map<string, Indexed[]>();

function indexFor(province: string): Indexed[] {
  const cached = indexCache.get(province);
  if (cached) return cached;
  const list = (LISTS[province] ?? []).map(([name, former]) => {
    const aliases = former.flatMap((f) => FORMER_ALIASES[f] ?? []);
    return { name, former, plainName: plainWard(name), words: plainWard([name, ...former, ...aliases].join(" ")).split(" ") };
  });
  indexCache.set(province, list);
  return list;
}

// Suggestions for what the customer typed: every word must start a word of the ward's name or its
// former district (numbers must match whole, so "quận 1" is not "quận 10"). Name matches first.
export function searchWards(province: string, query: string, limit = 8): WardOption[] {
  const tokens = plainWard(query)
    .split(" ")
    .filter((t) => t && !KIND_WORDS.has(t));
  if (tokens.length === 0) return [];
  const matches = indexFor(province).filter((w) =>
    tokens.every((t) => w.words.some((word) => (/^\d+$/.test(t) ? word === t : word.startsWith(t)))),
  );
  const q = tokens.join(" ");
  const rank = (w: Indexed) => (w.plainName.replace(/^(phuong|xa|dac khu) /, "").startsWith(q) ? 0 : w.plainName.includes(q) ? 1 : 2);
  return matches.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, "vi")).slice(0, limit);
}

// The official name for what was typed or picked ("ben thanh" -> "Phường Bến Thành"), or null when
// the province has a list and the text is not on it. Provinces without a list accept any text.
export function canonicalWard(province: string, input: string): string | null {
  if (!hasWardList(province)) return input;
  const p = plainWard(input);
  const hit = indexFor(province).find((w) => w.plainName === p || w.plainName.replace(/^(phuong|xa|dac khu) /, "") === p);
  return hit?.name ?? null;
}

export const WARD_NOT_LISTED = "Chọn phường / xã trong danh sách (tên mới từ 01/7/2025)";

// For address schemas: in a province with a list, the ward must be on it and is stored under its
// official name. Use as .superRefine(checkWard).transform(withCanonicalWard).
export function checkWard(v: { province: string; ward: string }, ctx: { addIssue: (issue: { code: "custom"; path: string[]; message: string }) => void }) {
  if (v.ward && canonicalWard(v.province, v.ward) === null) ctx.addIssue({ code: "custom", path: ["ward"], message: WARD_NOT_LISTED });
}

export function withCanonicalWard<T extends { province: string; ward: string }>(v: T): T {
  return { ...v, ward: canonicalWard(v.province, v.ward) ?? v.ward };
}
