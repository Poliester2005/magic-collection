// Valores compartilhados entre as telas (filtros, estatísticas, detalhes).

// Cores de mana. A cor visual de cada uma está em App.css como --w, --u, --b, --r, --g e --c.
export const MANA_COLORS = [
  ["W", "Branco"],
  ["U", "Azul"],
  ["B", "Preto"],
  ["R", "Vermelho"],
  ["G", "Verde"],
  ["C", "Incolor"],
];
export const manaVar = (key) => `var(--${key.toLowerCase()})`;

export const TYPES = [
  ["Land", "Terreno"],
  ["Creature", "Criatura"],
  ["Planeswalker", "Planeswalker"],
  ["Instant", "Mágica instantânea"],
  ["Sorcery", "Feitiço"],
  ["Artifact", "Artefato"],
  ["Enchantment", "Encantamento"],
  ["Battle", "Batalha"],
];

export const RARITIES = [
  ["common", "Comum"],
  ["uncommon", "Incomum"],
  ["rare", "Rara"],
  ["mythic", "Mítica"],
];
export const RARITY_LABEL = Object.fromEntries(RARITIES);

export const SHOWCASE_SLOTS = [0, 1, 2, 3, 4, 5];
export const MAX_QUANTITY = 999;
