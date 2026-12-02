import type { Condition, Rarity } from "./schemas/product";

// Product codes (SKU) = Mini GT number on the box + shop suffixes, e.g. MGT00512-CH-N.
// Mini GT itself uses -L / -R for left / right hand drive (MGT00512-L), so no suffix is a bare "L".

const RARITY_SUFFIX: Record<Rarity, string> = { normal: "", chase: "CH", limited: "LTD" };
const CONDITION_SUFFIX: Record<Condition, string> = { new: "N", like_new: "LT", used: "U" };

// "512", "00512", "mgt 512", "MGT00512L" -> "MGT00512" / "MGT00512-L". Other lines keep their prefix
// ("khmg 001" -> "KHMG001"). Returns null when the text is not a model number.
export function normalizeMgtNumber(raw: string): string | null {
  const text = raw.toUpperCase().replace(/\s+/g, "");
  const mgt = /^(?:MGT)?-?(\d{1,5})(?:-?([LR]))?$/.exec(text);
  if (mgt) {
    if (Number(mgt[1]) === 0) return null;
    return `MGT${mgt[1].padStart(5, "0")}${mgt[2] ? `-${mgt[2]}` : ""}`;
  }
  const other = /^([A-Z]{2,6})-?(\d{3,6})(?:-?([LR]))?$/.exec(text);
  return other ? `${other[1]}${other[2]}${other[3] ? `-${other[3]}` : ""}` : null;
}

export function productSku(mgtNumber: string, rarity: Rarity, condition: Condition): string {
  return [mgtNumber, RARITY_SUFFIX[rarity], CONDITION_SUFFIX[condition]].filter(Boolean).join("-");
}

// Products created before SKUs: best guess of the Mini GT number from the old free-text code.
export function guessMgtNumber(code: string): string {
  const match = /MGT\s*-?\s*\d{1,5}(?:\s*-?\s*[LR](?![A-Z]))?/i.exec(code);
  return match ? (normalizeMgtNumber(match[0]) ?? "") : "";
}
