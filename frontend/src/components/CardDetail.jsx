import { useEffect, useState } from "react";
import { getCard, removeCard, setQuantity } from "../api";
import { MAX_QUANTITY, RARITY_LABEL } from "../constants";
import { plural } from "../format";
import CardArt from "./CardArt";
import ErrorMsg from "./ErrorMsg";
import Price from "./Price";
import Sheet from "./Sheet";

function QuantityControls({ quantity, busy, onChange, onRemove }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <div className="manage">
      <div className="stepper" role="group" aria-label="Quantidade">
        <button
          className="secondary"
          aria-label="Diminuir"
          disabled={busy || quantity <= 1}
          onClick={() => onChange(quantity - 1)}
        >
          −
        </button>
        <span>{quantity}</span>
        <button
          className="secondary"
          aria-label="Aumentar"
          disabled={busy || quantity >= MAX_QUANTITY}
          onClick={() => onChange(quantity + 1)}
        >
          +
        </button>
      </div>
      {confirming ? (
        <div className="confirm">
          <span>Remover todas as cópias?</span>
          <button className="danger" disabled={busy} onClick={onRemove}>
            Sim, remover
          </button>
          <button className="secondary" onClick={() => setConfirming(false)}>
            Cancelar
          </button>
        </div>
      ) : (
        <button className="danger-outline" onClick={() => setConfirming(true)}>
          Remover da coleção
        </button>
      )}
    </div>
  );
}

/** Janela com os detalhes de uma carta da coleção, com ajuste de quantidade e remoção. */
export default function CardDetail({ id, onClose, onChanged }) {
  const [card, setCard] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getCard(id)
      .then(setCard)
      .catch((e) => setError(e.message));
  }, [id]);

  async function changeQuantity(quantity) {
    setBusy(true);
    try {
      await setQuantity(id, quantity);
      setCard((c) => ({ ...c, quantity }));
      onChanged?.();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await removeCard(id);
      onChanged?.();
      onClose();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  const c = card;
  const code = c?.set_code.toUpperCase();
  return (
    <Sheet title={c?.name ?? "Carta"} onClose={onClose}>
      <ErrorMsg error={error} />
      {!c && !error && <p className="msg">Carregando…</p>}
      {c && (
        <div className="detail-body">
          <CardArt
            src={c.image_large || c.image_url}
            alt={c.name}
            foil={c.foil}
          />
          <div className="detail-info">
            <p className="muted">
              {c.set_name || code} ({code}) #{c.collector_number}, {c.lang}
            </p>
            {c.type_line && (
              <p>
                <strong>{c.type_line}</strong>
                {c.mana_cost ? `, ${c.mana_cost}` : ""}
              </p>
            )}
            {c.oracle_text && <p className="oracle">{c.oracle_text}</p>}
            <p>
              {RARITY_LABEL[c.rarity] ?? c.rarity ?? ""}
              {c.foil ? (c.rarity ? ", foil" : "Foil") : ""}
            </p>
            <p>{plural(c.quantity, "cópia", "cópias")} na coleção</p>
            <QuantityControls
              quantity={c.quantity}
              busy={busy}
              onChange={changeQuantity}
              onRemove={remove}
            />
            <Price card={c} />
          </div>
        </div>
      )}
    </Sheet>
  );
}
