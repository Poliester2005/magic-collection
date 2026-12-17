import { useEffect, useState } from "react";
import { getDecks } from "../api";
import ErrorMsg from "./ErrorMsg";

const pct = (value) => `${Math.round(value * 100)}%`;

export default function Decks() {
  const [decks, setDecks] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getDecks().then(setDecks).catch((e) => setError(e.message));
  }, []);

  if (error) return <ErrorMsg error={error} />;
  if (!decks) return <p className="msg">Procurando decks no Archidekt…</p>;
  if (!decks.length)
    return <p className="empty">Nenhum deck com pelo menos 80% das cartas disponíveis.</p>;

  return (
    <section>
      <p className="muted">
        Os 10 decks mais populares do Archidekt para cada comandante da sua coleção.
        Terrenos básicos são considerados disponíveis.
      </p>
      <ul className="deck-list">
        {decks.map((deck) => (
          <li className="deck-result" key={deck.id}>
            <div>
              <p className="set">{deck.name}</p>
              <p className="muted">
                Comandante: {deck.commander} · {pct(deck.coverage)} disponível · {deck.views} visualizações
              </p>
            </div>
            <a className="secondary" href={deck.url} target="_blank" rel="noreferrer">
              Ver no Archidekt
            </a>
            {deck.missing.length > 0 && (
              <details>
                <summary>Faltam {deck.missing.reduce((n, c) => n + c.quantity, 0)} cartas</summary>
                <ul>
                  {deck.missing.map((card) => <li key={card.name}>{card.quantity}× {card.name}</li>)}
                </ul>
              </details>
            )}
            <details>
              <summary>Ver lista completa ({deck.cards.length} cartas diferentes)</summary>
              <ul className="deck-cards">
                {deck.cards.map((card) => (
                  <li key={card.name} className={card.missing ? "card-missing" : ""}>
                    {card.quantity}× {card.name}
                    {card.missing ? ` — faltam ${card.missing}` : " — disponível"}
                  </li>
                ))}
              </ul>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
