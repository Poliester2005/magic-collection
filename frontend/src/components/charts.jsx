import { day, pct } from "../format";
import { useReady } from "../hooks";
import { brl, usd } from "../money";

const RADIUS = 40;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Rosca. parts: [{ k, color, n }], total: soma de n. */
export function Donut({ parts, total }) {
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
        r={RADIUS}
        fill="none"
        stroke="var(--panel-2)"
        strokeWidth="14"
      />
      {parts.map((p) => {
        const length = (p.n / total) * CIRCUMFERENCE;
        const circle = (
          <circle
            key={p.k}
            cx="50"
            cy="50"
            r={RADIUS}
            fill="none"
            stroke={p.color}
            strokeWidth="14"
            transform="rotate(-90 50 50)"
            strokeDashoffset={-offset}
            style={{
              strokeDasharray: ready
                ? `${length} ${CIRCUMFERENCE - length}`
                : `0 ${CIRCUMFERENCE}`,
            }}
          />
        );
        offset += length;
        return circle;
      })}
    </svg>
  );
}

/** Barras verticais da curva de custo (0 a 6 e "7+"). */
export function Columns({ values, total }) {
  const ready = useReady();
  const max = Math.max(...values, 1);
  return (
    <ul className="bars">
      {values.map((n, i) => (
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
          <span className="bar-l">{i === values.length - 1 ? `${i}+` : i}</span>
          <span className="bar-p">{pct(n, total)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Barras horizontais. rows: [{ key, label, hint, color, value, share }] */
export function HBars({ rows }) {
  const ready = useReady();
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="hbars">
      {rows.map((r, i) => (
        <li key={r.key} style={{ "--sw": r.color }}>
          <span className="hb-label">
            {r.label}
            <small>{r.hint}</small>
          </span>
          <div className="hb-track">
            <div
              className="hb-fill"
              style={{
                width: ready ? `${(r.value / max) * 100}%` : "0%",
                transitionDelay: `${i * 70}ms`,
              }}
            />
          </div>
          <span className="hb-n">{r.value}</span>
          <b className="hb-p">{r.share}</b>
        </li>
      ))}
    </ul>
  );
}

/** Evolução do valor da coleção. points: [{ day, total_usd }]; rate: reais por dólar ou null. */
export function LineChart({ points, rate }) {
  if (points.length < 2) {
    return (
      <p className="muted">
        O gráfico aparece a partir do segundo dia de registro. Cada dia em que
        você abre esta aba vira um ponto.
      </p>
    );
  }
  const values = points.map((p) => p.total_usd * (rate || 1));
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  const W = 600;
  const H = 160;
  const pad = 10;
  const x = (i) => pad + (i * (W - 2 * pad)) / (points.length - 1);
  const y = (v) => H - pad - ((v - min) / span) * (H - 2 * pad);
  const path = values
    .map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`)
    .join(" ");
  const format = rate ? brl : usd;
  const last = values.length - 1;

  return (
    <>
      <svg
        className="chart"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Evolução do valor da coleção"
      >
        <path
          d={path}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {values.map((v, i) => (
          <circle key={i} cx={x(i)} cy={y(v)} r="3.5" fill="var(--accent)" />
        ))}
      </svg>
      <p className="muted">
        De {format(values[0])} em {day(points[0].day)} para{" "}
        {format(values[last])} em {day(points[last].day)}. O total muda com os
        preços e também quando você adiciona cartas.
      </p>
    </>
  );
}
