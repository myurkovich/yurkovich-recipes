import { AISLES } from "./types";

const UNIT_ALIASES: Record<string, string> = {
  cups: "cup",
  c: "cup",
  tablespoon: "tbsp",
  tablespoons: "tbsp",
  tbs: "tbsp",
  tbsp: "tbsp",
  teaspoon: "tsp",
  teaspoons: "tsp",
  tsp: "tsp",
  pound: "lb",
  pounds: "lb",
  lbs: "lb",
  lb: "lb",
  ounce: "oz",
  ounces: "oz",
  oz: "oz",
  cloves: "clove",
  clove: "clove",
  cans: "can",
  can: "can",
  packets: "packet",
  packet: "packet",
  slices: "slice",
  slice: "slice",
  bunches: "bunch",
  bunch: "bunch",
  bags: "bag",
  bag: "bag",
  boxes: "box",
  box: "box",
  jars: "jar",
  jar: "jar",
  pinches: "pinch",
  pinch: "pinch",
  whole: "whole",
  piece: "whole",
  pieces: "whole",
};

export function normalizeUnit(unit: string | null | undefined): string {
  const cleaned = (unit || "").trim().toLowerCase().replace(/\.$/, "");
  return UNIT_ALIASES[cleaned] ?? cleaned;
}

export function normalizeName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

export function formatQuantity(qty: number | null | undefined): string {
  if (qty === null || qty === undefined || Number.isNaN(qty) || qty <= 0) {
    return "";
  }
  const whole = Math.floor(qty);
  const frac = qty - whole;
  const fractions: Array<[number, string]> = [
    [0.125, "⅛"],
    [0.25, "¼"],
    [0.333, "⅓"],
    [0.5, "½"],
    [0.667, "⅔"],
    [0.75, "¾"],
  ];

  for (const [val, symbol] of fractions) {
    if (Math.abs(frac - val) < 0.04) {
      return whole > 0 ? `${whole} ${symbol}` : symbol;
    }
  }
  if (frac < 0.02) return String(whole);
  if (frac > 0.98) return String(whole + 1);
  return Number(qty.toFixed(2)).toString();
}

export function formatAmount(quantity: number | null | undefined, unit: string | null | undefined): string {
  const q = formatQuantity(quantity);
  const u = (unit || "").trim();
  if (!q && !u) return "";
  if (!q) return u;
  if (!u || u === "whole") return q;
  return `${q} ${u}`;
}

export function sortAisleOrder(a: string, b: string): number {
  const idxA = AISLES.indexOf(a as (typeof AISLES)[number]);
  const idxB = AISLES.indexOf(b as (typeof AISLES)[number]);
  const rankA = idxA === -1 ? 999 : idxA;
  const rankB = idxB === -1 ? 999 : idxB;
  if (rankA !== rankB) return rankA - rankB;
  return a.localeCompare(b);
}
