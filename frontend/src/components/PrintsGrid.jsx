import { useState } from "react";
import { addCard } from "../api";
import CardArt from "./CardArt";

function Version({ card }) {
  const [foil, setFoil] = useState(false);
  const [qty, setQty] = useState(1);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  async function add() {
    setError("");
    try {
      await addCard({
        scryfall_id: card.id,
        name: card.name,
        set_code: card.set,
        collector_number: card.collector_number,
        image_url: card.image,
        foil,
        lang: card.lang,
        quantity: qty,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <li className="sleeve">
      <CardArt
        src={card.image}
        alt={`${card.name}, ${card.set_name}, número ${card.collector_number}`}
        foil={foil}
      />{" "}
      <p className="set">{card.set_name}</p>
      <p className="muted">
        {card.set.toUpperCase()} {card.collector_number}, {card.lang}
      </p>
      <div className="controls">
        <label className="check">
          <input
            type="checkbox"
            checked={foil}
            disabled={!card.has_foil}
            onChange={(e) => setFoil(e.target.checked)}
          />
          Foil
        </label>
        <input
          type="number"
          min="1"
          max="99"
          value={qty}
          aria-label="Quantidade"
          onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
        />
      </div>
      <button className="primary" onClick={add}>
        {saved ? "Adicionada" : "Adicionar"}
      </button>
      {error && <p className="msg error">{error}</p>}
    </li>
  );
}

export default function PrintsGrid({ name, cards }) {
  const [all, setAll] = useState(false);
  if (!cards.length)
    return <p className="empty">Nenhuma versão encontrada para “{name}”.</p>;
  const shown = all ? cards : cards.slice(0, 24);
  return (
    <>
      <h2>{name}</h2>
      <p className="muted">{cards.length} versões</p>
      <ul className="grid">
        {shown.map((c) => (
          <Version key={c.id} card={c} />
        ))}
      </ul>
      {cards.length > 24 && !all && (
        <button className="secondary wide" onClick={() => setAll(true)}>
          Mostrar as {cards.length} versões
        </button>
      )}
    </>
  );
}
