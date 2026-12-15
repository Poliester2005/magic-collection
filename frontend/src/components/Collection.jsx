import { useEffect, useMemo, useState } from "react";
import { listCards } from "../api";
import { useMoney } from "../money";
import CardDetail from "./CardDetail";
import CardArt from "./CardArt";

const COLORS = [
  ["W", "Branco"],
  ["U", "Azul"],
  ["B", "Preto"],
  ["R", "Vermelho"],
  ["G", "Verde"],
  ["C", "Incolor"],
];
const TYPES = [
  ["Land", "Terreno"],
  ["Creature", "Criatura"],
  ["Planeswalker", "Planeswalker"],
  ["Instant", "Mágica instantânea"],
  ["Sorcery", "Feitiço"],
  ["Artifact", "Artefato"],
  ["Enchantment", "Encantamento"],
  ["Battle", "Batalha"],
];
const RARITIES = [
  ["common", "Comum"],
  ["uncommon", "Incomum"],
  ["rare", "Rara"],
  ["mythic", "Mítica"],
];
const SORTS = [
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
const EMPTY = {
  text: "",
  set: "",
  type: "",
  rarity: "",
  colors: [],
  foil: false,
};
const mainType = (c) =>
  TYPES.find(([t]) => (c.type_line || "").includes(t))?.[0] || "";

export default function Collection({ refresh = 0 }) {
  const [cards, setCards] = useState(null);
  const [error, setError] = useState("");
  const [f, setF] = useState(EMPTY);
  const [sort, setSort] = useState("nome");
  const [openId, setOpenId] = useState(null);
  const [tick, setTick] = useState(0);
  const money = useMoney();

  useEffect(() => {
    listCards()
      .then(setCards)
      .catch((e) => setError(e.message));
  }, [refresh, tick]);

  const sets = useMemo(() => {
    const m = new Map();
    (cards || []).forEach((c) =>
      m.set(c.set_code, c.set_name || c.set_code.toUpperCase()),
    );
    return [...m].sort((a, b) => a[1].localeCompare(b[1]));
  }, [cards]);

  const shown = useMemo(() => {
    const q = f.text.trim().toLowerCase();
    const cmp = SORTS.find((s) => s[0] === sort)[2];
    return (cards || [])
      .filter(
        (c) =>
          (!q || c.name.toLowerCase().includes(q)) &&
          (!f.set || c.set_code === f.set) &&
          (!f.type || mainType(c) === f.type) &&
          (!f.rarity || c.rarity === f.rarity) &&
          (!f.foil || c.foil) &&
          (!f.colors.length ||
            f.colors.some((k) =>
              k === "C" ? !c.colors?.length : c.colors?.includes(k),
            )),
      )
      .sort(cmp);
  }, [cards, f, sort]);

  const upd = (patch) => setF((p) => ({ ...p, ...patch }));
  const toggleColor = (k) =>
    upd({
      colors: f.colors.includes(k)
        ? f.colors.filter((x) => x !== k)
        : [...f.colors, k],
    });
  const active = JSON.stringify(f) !== JSON.stringify(EMPTY);

  if (error)
    return (
      <p className="msg error" role="alert">
        {error}
      </p>
    );
  if (!cards) return <p className="msg">Carregando coleção…</p>;
  if (!cards.length)
    return (
      <p className="empty">
        Sua coleção está vazia. Importe o CSV do ManaBox ou use o botão
        Adicionar.
      </p>
    );

  const total = cards.reduce((s, c) => s + c.quantity, 0);
  const shownValue = shown.reduce((s, c) => s + (c.unit ?? 0) * c.quantity, 0);

  return (
    <section>
      <div className="toolbar">
        <input
          className="filter"
          value={f.text}
          onChange={(e) => upd({ text: e.target.value })}
          placeholder="Buscar por nome"
          aria-label="Buscar por nome"
        />
        <div className="selects">
          <select
            value={f.set}
            onChange={(e) => upd({ set: e.target.value })}
            aria-label="Set"
          >
            <option value="">Todos os sets</option>
            {sets.map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
          <select
            value={f.type}
            onChange={(e) => upd({ type: e.target.value })}
            aria-label="Tipo"
          >
            <option value="">Todos os tipos</option>
            {TYPES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
          <select
            value={f.rarity}
            onChange={(e) => upd({ rarity: e.target.value })}
            aria-label="Raridade"
          >
            <option value="">Todas as raridades</option>
            {RARITIES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Ordenar"
          >
            {SORTS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </div>
        <div className="chips">
          {COLORS.map(([k, label]) => (
            <button
              key={k}
              className={`chip mana-${k}`}
              aria-pressed={f.colors.includes(k)}
              onClick={() => toggleColor(k)}
            >
              {label}
            </button>
          ))}
          <button
            className="chip foil-chip"
            aria-pressed={f.foil}
            onClick={() => upd({ foil: !f.foil })}
          >
            Só foil
          </button>
          {active && (
            <button className="chip plain" onClick={() => setF(EMPTY)}>
              Limpar filtros
            </button>
          )}
        </div>
      </div>
      <p className="summary">
        {total} cartas, {cards.length} versões diferentes.
        {active
          ? ` Filtro: ${shown.length} versões, ${money(shownValue)}.`
          : ""}
      </p>
      {!shown.length && (
        <p className="empty">Nenhuma carta com esses filtros.</p>
      )}
      <ul className="grid">
        {shown.map((c) => (
          <li
            className="sleeve clickable"
            key={c.id}
            onClick={() => setOpenId(c.id)}
          >
            <CardArt src={c.image_url} alt={c.name} foil={c.foil} />
            <p className="set">
              <button type="button" className="name-btn">
                {c.name}
              </button>
            </p>
            <p className="muted">
              {c.set_code.toUpperCase()} {c.collector_number}, {c.lang}
            </p>
            <p className="qty">
              {c.quantity} {c.quantity === 1 ? "cópia" : "cópias"}
              {c.foil && <span className="foil">Foil</span>}
            </p>
            <p className="price">
              {c.unit == null ? (
                <span className="muted">Sem preço</span>
              ) : (
                <>
                  {money(c.unit)}
                  {c.estimated && <span className="muted"> estimado</span>}
                </>
              )}
            </p>
            {c.unit != null && c.quantity > 1 && (
              <p className="muted">{money(c.unit * c.quantity)} no total</p>
            )}
          </li>
        ))}
      </ul>
      {openId && (
        <CardDetail
          id={openId}
          onClose={() => setOpenId(null)}
          onChanged={() => setTick((n) => n + 1)}
        />
      )}{" "}
    </section>
  );
}
