import { TYPES } from "../constants";

export const EMPTY_FILTERS = {
  text: "",
  set: "",
  type: "",
  rarity: "",
  colors: [],
  foil: false,
};

export const SORTS = [
  ["nome", "Ordem: nome", (a, b) => a.name.localeCompare(b.name)],
  [
    "preco",
    "Ordem: preço, maior primeiro",
    (a, b) => (b.unit ?? -1) - (a.unit ?? -1),
  ],
  [
    "custo",
    "Ordem: custo de mana",
    (a, b) => (a.cmc ?? 0) - (b.cmc ?? 0) || a.name.localeCompare(b.name),
  ],
  ["qtd", "Ordem: quantidade", (a, b) => b.quantity - a.quantity],
];

export const isFiltering = (filters) =>
  JSON.stringify(filters) !== JSON.stringify(EMPTY_FILTERS);

const mainType = (card) =>
  TYPES.find(([t]) => (card.type_line || "").includes(t))?.[0] || "";

const hasColor = (card, color) =>
  color === "C" ? !card.colors?.length : card.colors?.includes(color);

export function applyFilters(cards, f, sortKey) {
  const text = f.text.trim().toLowerCase();
  const compare = SORTS.find(([key]) => key === sortKey)[2];
  return cards
    .filter(
      (c) =>
        (!text || c.name.toLowerCase().includes(text)) &&
        (!f.set || c.set_code === f.set) &&
        (!f.type || mainType(c) === f.type) &&
        (!f.rarity || c.rarity === f.rarity) &&
        (!f.foil || c.foil) &&
        (!f.colors.length || f.colors.some((color) => hasColor(c, color))),
    )
    .sort(compare);
}

/** Sets presentes na coleção, como opções [código, nome] em ordem alfabética. */
export function setsOf(cards) {
  const names = new Map(
    cards.map((c) => [c.set_code, c.set_name || c.set_code.toUpperCase()]),
  );
  return [...names].sort((a, b) => a[1].localeCompare(b[1]));
}
