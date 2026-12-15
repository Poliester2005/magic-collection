import { useMemo } from "react";
import { pct, plural } from "../format";
import { useCards } from "../hooks";
import { COLOR_CATS, computeStats, LAND_KINDS } from "../lib/stats";
import { Columns, Donut, HBars } from "./charts";
import ErrorMsg from "./ErrorMsg";
import StatGrid from "./StatGrid";

export default function Stats() {
  const { cards, error } = useCards();
  const data = useMemo(() => computeStats(cards ?? []), [cards]);

  if (error) return <ErrorMsg error={error} />;
  if (!cards) return <p className="msg">Calculando…</p>;
  if (!data.total) {
    return (
      <p className="empty">
        Adicione cartas à coleção para ver as estatísticas.
      </p>
    );
  }

  const { byColor, lands } = data;
  const parts = COLOR_CATS.map(([k, , color]) => ({
    k,
    color,
    n: byColor[k],
  })).filter((p) => p.n > 0);
  const landRows = LAND_KINDS.filter(([k]) => lands[k].n > 0).map(
    ([k, label, color]) => ({
      key: k,
      label,
      hint: plural(lands[k].v, "versão", "versões"),
      color,
      value: lands[k].n,
      share: pct(lands[k].n, byColor.L),
    }),
  );

  return (
    <section>
      <StatGrid
        items={[
          ["Cartas analisadas", data.total],
          ["Terrenos", pct(byColor.L, data.total)],
          ["Custo médio", data.avg.toFixed(2).replace(".", ",")],
          ["Multicoloridas", pct(byColor.M, data.total)],
        ]}
      />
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
              {COLOR_CATS.map(([k, label, color]) => (
                <li key={k} style={{ "--sw": color }}>
                  <i />
                  <span>{label}</span>
                  <span className="n">{byColor[k]}</span>
                  <b>{pct(byColor[k], data.total)}</b>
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
          <Columns values={data.curve} total={data.spells} />
        </div>
      </div>

      {byColor.L > 0 && (
        <div className="panel land-panel">
          <h2>Terrenos</h2>
          <p className="muted">
            Todas as edições de cada tipo somadas, inclusive foil e nevadas.
          </p>
          <HBars rows={landRows} />
        </div>
      )}
    </section>
  );
}
