import { useEffect, useState } from "react";
import { clearShowcase, getShowcase } from "../api";
import { SHOWCASE_SLOTS } from "../constants";
import { useCards } from "../hooks";
import { useMoney } from "../money";
import CardArt from "./CardArt";
import CardDetail from "./CardDetail";
import CardPicker from "./CardPicker";
import ErrorMsg from "./ErrorMsg";
import StatGrid from "./StatGrid";

function Slot({ card, onOpen, onPick, onClear }) {
  if (!card) {
    return (
      <button className="slot-empty" onClick={onPick}>
        <span>+</span> Escolher carta
      </button>
    );
  }
  return (
    <>
      <div
        className="slot-art"
        role="button"
        tabIndex={0}
        aria-label={`Ver ${card.name}`}
        onClick={onOpen}
        onKeyDown={(e) => e.key === "Enter" && onOpen()}
      >
        <CardArt
          src={card.image_large || card.image_url}
          alt={card.name}
          foil={card.foil}
        />
      </div>
      <p className="set">{card.name}</p>
      <div className="slot-actions">
        <button className="link" onClick={onPick}>
          Trocar
        </button>
        <button className="link" onClick={onClear}>
          Remover
        </button>
      </div>
    </>
  );
}

export default function Home() {
  const { cards, error: cardsError, reload: reloadCards } = useCards();
  const [showcase, setShowcaseState] = useState({});
  const [showcaseError, setShowcaseError] = useState("");
  const [tick, setTick] = useState(0);
  const [openId, setOpenId] = useState(null);
  const [pickSlot, setPickSlot] = useState(null);
  const money = useMoney();

  useEffect(() => {
    getShowcase()
      .then((rows) =>
        setShowcaseState(Object.fromEntries(rows.map((r) => [r.slot, r]))),
      )
      .catch((e) => setShowcaseError(e.message));
  }, [tick]);

  const refresh = () => {
    reloadCards();
    setTick((n) => n + 1);
  };
  const clear = (slot) =>
    clearShowcase(slot)
      .then(refresh)
      .catch((e) => setShowcaseError(e.message));

  const stats = cards && [
    ["Cartas", cards.reduce((sum, c) => sum + c.quantity, 0)],
    ["Versões", cards.length],
    ["Sets", new Set(cards.map((c) => c.set_code)).size],
    [
      "Valor estimado",
      money(cards.reduce((sum, c) => sum + (c.unit ?? 0) * c.quantity, 0)),
    ],
  ];

  return (
    <section>
      <ErrorMsg error={cardsError || showcaseError} />
      {stats && <StatGrid items={stats} />}

      <h2>Vitrine</h2>
      <p className="muted">Escolha até 6 cartas para destacar.</p>
      <ul className="showcase">
        {SHOWCASE_SLOTS.map((slot) => (
          <li key={slot} className="slot">
            <Slot
              card={showcase[slot]}
              onOpen={() => setOpenId(showcase[slot].id)}
              onPick={() => setPickSlot(slot)}
              onClear={() => clear(slot)}
            />
          </li>
        ))}
      </ul>

      {openId && (
        <CardDetail
          id={openId}
          onClose={() => setOpenId(null)}
          onChanged={refresh}
        />
      )}
      {pickSlot !== null && (
        <CardPicker
          slot={pickSlot}
          onClose={() => setPickSlot(null)}
          onPicked={() => {
            setPickSlot(null);
            refresh();
          }}
        />
      )}
    </section>
  );
}
