import { useEffect, useMemo, useState } from "react";
import { listCards } from "../api";

const CIRC = 2 * Math.PI * 40;
const CATS = [
  ["W", "Branco", "var(--w)"],
  ["U", "Azul", "var(--u)"],
  ["B", "Preto", "var(--b)"],
  ["R", "Vermelho", "var(--r)"],
  ["G", "Verde", "var(--g)"],
  ["M", "Multicolor", "var(--accent)"],
  ["C", "Incolor", "var(--c)"],
  ["L", "Terreno", "#7d9a91"],
];

const LAND_KINDS = [
  ["Plains", "Planície", "var(--w)"],
  ["Island", "Ilha", "var(--u)"],
  ["Swamp", "Pântano", "var(--b)"],
  ["Mountain", "Montanha", "var(--r)"],
  ["Forest", "Floresta", "var(--g)"],
  ["Wastes", "Wastes", "var(--c)"],
  ["Nonbasic", "Não básicos", "#7d9a91"],
];

function landKind(c) {
  const tl = c.type_line || "";
  if (!tl.includes("Basic")) return "Nonbasic";
  return (
    LAND_KINDS.find(([k]) => k !== "Nonbasic" && tl.includes(k))?.[0] ??
    "Nonbasic"
  );
}

const pct = (n, d) =>
  d ? `${((n / d) * 100).toFixed(1).replace(".", ",")}%` : "0%";

function category(c) {
  if ((c.type_line || "").includes("Land")) return "L";
  const colors = c.colors ?? [];
  if (colors.length > 1) return "M";
  return colors[0] || "C";
}

function useReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 40);
    return () => clearTimeout(t);
  }, []);
  return ready;
}

function Donut({ parts, total }) {
  const ready = useReady();
  let offset = 0;
  return (
    <svg
      className="donut"
      viewBox="0 0 100 100"
      role="img"
      aria-label="Distribuição das cartas por cor"
    >
      <circle
        cx="50"
        cy="50"
        r="40"
        fill="none"
        stroke="var(--panel-2)"
        strokeWidth="14"
      />
      {parts.map((p) => {
        const len = (p.n / total) * CIRC;
        const circle = (
          <circle
            key={p.k}
            cx="50"
            cy="50"
            r="40"
            fill="none"
            stroke={p.color}
            strokeWidth="14"
            transform="rotate(-90 50 50)"
            strokeDashoffset={-offset}
            style={{
              strokeDasharray: ready ? `${len} ${CIRC - len}` : `0 ${CIRC}`,
            }}
          />
        );
        offset += len;
        return circle;
      })}
    </svg>
  );
}

function Curve({ curve, spells }) {
  const ready = useReady();
  const max = Math.max(...curve, 1);
  return (
    <ul className="bars">
      {curve.map((n, i) => (
        <li key={i} title={`${n} cartas`}>
          <span className="bar-n">{n}</span>
          <div className="bar-track">
            <div
              className="bar"
              style={{
                height: ready ? `${(n / max) * 100}%` : "0%",
                transitionDelay: `${i * 70}ms`,
              }}
            />
          </div>
          <span className="bar-l">{i === 7 ? "7+" : i}</span>
          <span className="bar-p">{pct(n, spells)}</span>
        </li>
      ))}
    </ul>
  );
}

function LandBars({ lands, total }) {
  const ready = useReady();
  const rows = LAND_KINDS.filter(([k]) => lands[k].n > 0);
  const max = Math.max(...rows.map(([k]) => lands[k].n), 1);
  return (
    <ul className="hbars">
      {rows.map(([k, label, color], i) => (
        <li key={k} style={{ "--sw": color }}>
          <span className="hb-label">
            {label}
            <small>
              {lands[k].v} {lands[k].v === 1 ? "versão" : "versões"}
            </small>
          </span>
          <div className="hb-track">
            <div
              className="hb-fill"
              style={{
                width: ready ? `${(lands[k].n / max) * 100}%` : "0%",
                transitionDelay: `${i * 70}ms`,
              }}
            />
          </div>
          <span className="hb-n">{lands[k].n}</span>
          <b className="hb-p">{pct(lands[k].n, total)}</b>
        </li>
      ))}
    </ul>
  );
}

export default function Stats({ refresh = 0 }) {
  const [cards, setCards] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    listCards()
      .then(setCards)
      .catch((e) => setError(e.message));
  }, [refresh]);

  const data = useMemo(() => {
    const all = cards || [];
    const known = all.filter((c) => c.type_line);
    const unknown = all.reduce((s, c) => s + (c.type_line ? 0 : c.quantity), 0);
    const byColor = Object.fromEntries(CATS.map(([k]) => [k, 0]));
    const lands = Object.fromEntries(
      LAND_KINDS.map(([k]) => [k, { n: 0, v: 0 }]),
    );
    const curve = Array(8).fill(0);
    let total = 0,
      spells = 0,
      cmcSum = 0;
    for (const c of known) {
      const cat = category(c);
      total += c.quantity;
      byColor[cat] += c.quantity;
      if (cat === "L") {
        const kind = landKind(c);
        lands[kind].n += c.quantity;
        lands[kind].v += 1;
      } else {
        curve[Math.min(Math.floor(c.cmc ?? 0), 7)] += c.quantity;
        spells += c.quantity;
        cmcSum += (c.cmc ?? 0) * c.quantity;
      }
    }
    return {
      total,
      unknown,
      byColor,
      lands,
      curve,
      spells,
      avg: spells ? cmcSum / spells : 0,
    };
  }, [cards]);

  if (error)
    return (
      <p className="msg error" role="alert">
        {error}
      </p>
    );
  if (!cards) return <p className="msg">Calculando…</p>;
  if (!data.total)
    return (
      <p className="empty">
        Adicione cartas à coleção para ver as estatísticas.
      </p>
    );

  const parts = CATS.map(([k, , color]) => ({
    k,
    color,
    n: data.byColor[k],
  })).filter((p) => p.n > 0);

  return (
    <section>
      <dl className="stats">
        <div>
          <dt>Cartas analisadas</dt>
          <dd>{data.total}</dd>
        </div>
        <div>
          <dt>Terrenos</dt>
          <dd>{pct(data.byColor.L, data.total)}</dd>
        </div>
        <div>
          <dt>Custo médio</dt>
          <dd>{data.avg.toFixed(2).replace(".", ",")}</dd>
        </div>
        <div>
          <dt>Multicoloridas</dt>
          <dd>{pct(data.byColor.M, data.total)}</dd>
        </div>
      </dl>
      {data.unknown > 0 && (
        <p className="msg">
          {data.unknown} cartas estão fora do catálogo e não entram nas
          estatísticas.
        </p>
      )}

      <div className="panels">
        <div className="panel">
          <h2>Cores</h2>
          <div className="color-panel">
            <Donut parts={parts} total={data.total} />
            <ul className="legend">
              {CATS.map(([k, label, color]) => (
                <li key={k} style={{ "--sw": color }}>
                  <i />
                  <span>{label}</span>
                  <span className="n">{data.byColor[k]}</span>
                  <b>{pct(data.byColor[k], data.total)}</b>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="panel">
          <h2>Custo de mana</h2>
          <p className="muted">
            Sem contar os terrenos. Cada barra mostra quantas cópias existem
            naquele custo.
          </p>
          <Curve curve={data.curve} spells={data.spells} />
        </div>
      </div>
      {data.byColor.L > 0 && (
        <div className="panel land-panel">
          <h2>Terrenos</h2>
          <p className="muted">
            Todas as edições de cada tipo somadas, inclusive foil e nevadas.
          </p>
          <LandBars lands={data.lands} total={data.byColor.L} />
        </div>
      )}
    </section>
  );
}
