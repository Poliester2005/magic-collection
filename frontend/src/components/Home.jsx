import { useEffect, useState } from "react";
import { clearShowcase, getShowcase, listCards } from "../api";
import { useMoney } from "../money";
import CardArt from "./CardArt";
import CardDetail from "./CardDetail";
import CardPicker from "./CardPicker";

const SLOTS = [0, 1, 2, 3, 4, 5];

export default function Home({ refresh = 0 }) {
  const [show, setShow] = useState({});
  const [stats, setStats] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [pickSlot, setPickSlot] = useState(null);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);
  const money = useMoney();

  useEffect(() => {
    getShowcase()
      .then((rows) => setShow(Object.fromEntries(rows.map((r) => [r.slot, r]))))
      .catch((e) => setError(e.message));
    listCards()
      .then((cards) =>
        setStats({
          total: cards.reduce((s, c) => s + c.quantity, 0),
          versions: cards.length,
          sets: new Set(cards.map((c) => c.set_code)).size,
          value: cards.reduce((s, c) => s + (c.unit ?? 0) * c.quantity, 0),
        }),
      )
      .catch((e) => setError(e.message));
  }, [refresh, tick]);

  const reload = () => setTick((n) => n + 1);
  const remove = (slot) =>
    clearShowcase(slot)
      .then(reload)
      .catch((e) => setError(e.message));

  return (
    <section>
      {error && (
        <p className="msg error" role="alert">
          {error}
        </p>
      )}
      {stats && (
        <dl className="stats">
          <div>
            <dt>Cartas</dt>
            <dd>{stats.total}</dd>
          </div>
          <div>
            <dt>Versões</dt>
            <dd>{stats.versions}</dd>
          </div>
          <div>
            <dt>Sets</dt>
            <dd>{stats.sets}</dd>
          </div>
          <div>
            <dt>Valor estimado</dt>
            <dd>{money(stats.value)}</dd>
          </div>
        </dl>
      )}
      <h2>Vitrine</h2>
      <p className="muted">Escolha até 6 cartas para destacar.</p>
      <ul className="showcase">
        {SLOTS.map((s) => {
          const c = show[s];
          return (
            <li key={s} className="slot">
              {c ? (
                <>
                  <div
                    className="slot-art"
                    role="button"
                    tabIndex={0}
                    aria-label={`Ver ${c.name}`}
                    onClick={() => setOpenId(c.id)}
                    onKeyDown={(e) => e.key === "Enter" && setOpenId(c.id)}
                  >
                    <CardArt
                      src={c.image_large || c.image_url}
                      alt={c.name}
                      foil={c.foil}
                    />
                  </div>
                  <p className="set">{c.name}</p>
                  <div className="slot-actions">
                    <button className="link" onClick={() => setPickSlot(s)}>
                      Trocar
                    </button>
                    <button className="link" onClick={() => remove(s)}>
                      Remover
                    </button>
                  </div>
                </>
              ) : (
                <button className="slot-empty" onClick={() => setPickSlot(s)}>
                  <span>+</span> Escolher carta
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {openId && (
        <CardDetail
          id={openId}
          onClose={() => setOpenId(null)}
          onChanged={reload}
        />
      )}{" "}
      {pickSlot !== null && (
        <CardPicker
          slot={pickSlot}
          onClose={() => setPickSlot(null)}
          onPicked={() => {
            setPickSlot(null);
            reload();
          }}
        />
      )}
    </section>
  );
}
