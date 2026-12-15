import { useEffect, useRef, useState } from "react";
import { getCard, removeCard, setQuantity } from "../api";
import { useMoney } from "../money";
import CardArt from "./CardArt";

const RARITY = {
  common: "Comum",
  uncommon: "Incomum",
  rare: "Rara",
  mythic: "Mítica",
};

export default function CardDetail({ id, onClose, onChanged }) {
  const ref = useRef(null);
  const [c, setC] = useState(null);
  const [error, setError] = useState("");
  const money = useMoney();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function changeQty(q) {
    setBusy(true);
    try {
      await setQuantity(id, q);
      setC((p) => ({ ...p, quantity: q }));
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
      ref.current?.close();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  useEffect(() => {
    getCard(id)
      .then(setC)
      .catch((e) => setError(e.message));
  }, [id]);

  return (
    <dialog
      ref={ref}
      className="sheet"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
    >
      <div className="sheet-head">
        <h2>{c?.name ?? "Carta"}</h2>
        <button className="secondary" onClick={() => ref.current?.close()}>
          Fechar
        </button>
      </div>
      <div className="sheet-body">
        {error && (
          <p className="msg error" role="alert">
            {error}
          </p>
        )}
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
                {c.set_name || c.set_code.toUpperCase()} (
                {c.set_code.toUpperCase()}) #{c.collector_number}, {c.lang}
              </p>
              {c.type_line && (
                <p>
                  <strong>{c.type_line}</strong>
                  {c.mana_cost ? `, ${c.mana_cost}` : ""}
                </p>
              )}
              {c.oracle_text && <p className="oracle">{c.oracle_text}</p>}
              <p>
                {RARITY[c.rarity] ?? c.rarity ?? ""}
                {c.foil ? (c.rarity ? ", foil" : "Foil") : ""}
              </p>
              <p>
                {c.quantity} {c.quantity === 1 ? "cópia" : "cópias"} na coleção
              </p>
              <div className="manage">
                <div className="stepper" role="group" aria-label="Quantidade">
                  <button
                    className="secondary"
                    aria-label="Diminuir"
                    disabled={busy || c.quantity <= 1}
                    onClick={() => changeQty(c.quantity - 1)}
                  >
                    −
                  </button>
                  <span>{c.quantity}</span>
                  <button
                    className="secondary"
                    aria-label="Aumentar"
                    disabled={busy || c.quantity >= 999}
                    onClick={() => changeQty(c.quantity + 1)}
                  >
                    +
                  </button>
                </div>
                {confirming ? (
                  <div className="confirm">
                    <span>Remover todas as cópias?</span>
                    <button className="danger" disabled={busy} onClick={remove}>
                      Sim, remover
                    </button>
                    <button
                      className="secondary"
                      onClick={() => setConfirming(false)}
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    className="danger-outline"
                    onClick={() => setConfirming(true)}
                  >
                    Remover da coleção
                  </button>
                )}
              </div>
              <p className="price">
                {c.unit == null
                  ? "Sem preço no catálogo"
                  : `${money(c.unit)} cada${c.estimated ? " (estimado)" : ""}`}
              </p>
              {c.unit != null && c.quantity > 1 && (
                <p className="muted">{money(c.unit * c.quantity)} no total</p>
              )}
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
