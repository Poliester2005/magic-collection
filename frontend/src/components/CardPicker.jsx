import { useState } from "react";
import { setShowcase } from "../api";
import { setRef } from "../format";
import { useCards } from "../hooks";
import CardArt from "./CardArt";
import ErrorMsg from "./ErrorMsg";
import Sheet from "./Sheet";

const LIMIT = 60;

/** Escolhe uma carta da coleção para uma posição da vitrine. */
export default function CardPicker({ slot, onClose, onPicked }) {
  const { cards, error: loadError } = useCards();
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  const query = text.trim().toLowerCase();
  const matches = (cards ?? []).filter((c) =>
    c.name.toLowerCase().includes(query),
  );

  async function pick(card) {
    try {
      await setShowcase(slot, card.id);
      onPicked();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <Sheet title="Escolher carta da vitrine" onClose={onClose}>
      <input
        className="filter"
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Buscar por nome"
        aria-label="Buscar por nome"
      />
      <ErrorMsg error={error || loadError} />
      {matches.length > LIMIT && (
        <p className="muted">
          Mostrando {LIMIT} de {matches.length}. Digite para filtrar.
        </p>
      )}
      {!matches.length && <p className="empty">Nenhuma carta encontrada.</p>}
      <ul className="grid">
        {matches.slice(0, LIMIT).map((c) => (
          <li
            key={c.id}
            className="sleeve clickable"
            role="button"
            tabIndex={0}
            onClick={() => pick(c)}
            onKeyDown={(e) => e.key === "Enter" && pick(c)}
          >
            <CardArt src={c.image_url} alt={c.name} foil={c.foil} />
            <p className="set">{c.name}</p>
            <p className="muted">
              {setRef(c.set_code, c.collector_number)}
              {c.foil ? ", foil" : ""}
            </p>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
