import { MANA_COLORS, manaVar } from "../constants";

// Fatias do gráfico de cores. As cinco primeiras cores de MANA_COLORS são as mono.
export const COLOR_CATS = [
  ...MANA_COLORS.slice(0, 5).map(([key, label]) => [key, label, manaVar(key)]),
  ["M", "Multicolor", "var(--accent)"],
  ["C", "Incolor", manaVar("C")],
  ["L", "Terreno", "var(--land)"],
];

export const LAND_KINDS = [
  ["Plains", "Planície", manaVar("W")],
  ["Island", "Ilha", manaVar("U")],
  ["Swamp", "Pântano", manaVar("B")],
  ["Mountain", "Montanha", manaVar("R")],
  ["Forest", "Floresta", manaVar("G")],
  ["Wastes", "Wastes", manaVar("C")],
  ["Nonbasic", "Não básicos", "var(--land)"],
];

const colorCategory = (card) => {
  if ((card.type_line || "").includes("Land")) return "L";
  const colors = card.colors ?? [];
  if (colors.length > 1) return "M";
  return colors[0] || "C";
};

const landKind = (card) => {
  const typeLine = card.type_line || "";
  if (!typeLine.includes("Basic")) return "Nonbasic";
  return (
    LAND_KINDS.find(
      ([key]) => key !== "Nonbasic" && typeLine.includes(key),
    )?.[0] ?? "Nonbasic"
  );
};

/** Contagens por cor, tipo de terreno e custo de mana (por cópias; cartas fora do catálogo ficam de fora). */
export function computeStats(cards) {
  const known = cards.filter((c) => c.type_line);
  const byColor = Object.fromEntries(COLOR_CATS.map(([key]) => [key, 0]));
  const lands = Object.fromEntries(
    LAND_KINDS.map(([key]) => [key, { n: 0, v: 0 }]),
  );
  const curve = Array(8).fill(0); // custos 0 a 6 e "7 ou mais"
  let total = 0;
  let spells = 0;
  let cmcSum = 0;

  for (const c of known) {
    const category = colorCategory(c);
    total += c.quantity;
    byColor[category] += c.quantity;
    if (category === "L") {
      const kind = landKind(c);
      lands[kind].n += c.quantity;
      lands[kind].v += 1;
    } else {
      curve[Math.min(Math.floor(c.cmc ?? 0), 7)] += c.quantity;
      spells += c.quantity;
      cmcSum += (c.cmc ?? 0) * c.quantity;
    }
  }

  return {
    total,
    unknown: cards.reduce((sum, c) => sum + (c.type_line ? 0 : c.quantity), 0),
    byColor,
    lands,
    curve,
    spells,
    avg: spells ? cmcSum / spells : 0,
  };
}
