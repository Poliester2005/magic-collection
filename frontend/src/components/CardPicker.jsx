import { useEffect, useRef, useState } from "react";
import { listCards, setShowcase } from "../api";
import CardArt from "./CardArt";

export default function CardPicker({ slot, onClose, onPicked }) {
  const ref = useRef(null);
  const [cards, setCards] = useState([]);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    ref.current?.showModal();
    listCards().then(setCards).catch((e) => setError(e.message));
  }, []);

  const matches = cards.filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase()));
  const shown = matches.slice(0, 60);

  async function pick(c) {
    try {
      await setShowcase(slot, c.id);
      onPicked();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <dialog
      ref={ref}
      className="sheet"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
    >
      <div className="sheet-head">
        <h2>Escolher carta da vitrine</h2>
        <button className="secondary" onClick={() => ref.current?.close()}>Fechar</button>
      </div>
      <div className="sheet-body">
        <input
          className="filter" autoFocus value={q} onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por nome" aria-label="Buscar por nome"
        />
        {error && <p className="msg error" role="alert">{error}</p>}
        {matches.length > 60 && <p className="muted">Mostrando 60 de {matches.length}. Digite para filtrar.</p>}
        {!matches.length && <p className="empty">Nenhuma carta encontrada.</p>}
        <ul className="grid">
          {shown.map((c) => (
            <li
              key={c.id} className="sleeve clickable" role="button" tabIndex={0}
              onClick={() => pick(c)} onKeyDown={(e) => e.key === "Enter" && pick(c)}
            >
              <CardArt src={c.image_url} alt={c.name} foil={c.foil} />
              <p className="set">{c.name}</p>
              <p className="muted">{c.set_code.toUpperCase()} {c.collector_number}{c.foil ? ", foil" : ""}</p>
            </li>
          ))}
        </ul>
      </div>
    </dialog>
  );
}