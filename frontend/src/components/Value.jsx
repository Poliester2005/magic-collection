import { useEffect, useState } from "react";
import { getFx, getValue } from "../api";

const usd = (n) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
const brl = (n) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const day = (d) => d.split("-").reverse().join("/");
const parseRate = (v) => {
  const n = Number(String(v).replace(",", "."));
  return n > 0 ? n : null;
};

function History({ points, rate }) {
  if (points.length < 2) {
    return (
      <p className="muted">
        O gráfico aparece a partir do segundo dia de registro. Cada dia em que você abre esta aba vira um ponto.
      </p>
    );
  }
  const values = points.map((p) => p.total_usd * (rate || 1));
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  const W = 600, H = 160, pad = 10;
  const x = (i) => pad + (i * (W - 2 * pad)) / (points.length - 1);
  const y = (v) => H - pad - ((v - min) / span) * (H - 2 * pad);
  const path = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const fmt = rate ? brl : usd;
  const last = values.length - 1;

  return (
    <>
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Evolução do valor da coleção">
        <path d={path} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" />
        {values.map((v, i) => (
          <circle key={i} cx={x(i)} cy={y(v)} r="3.5" fill="var(--accent)" />
        ))}
      </svg>
      <p className="muted">
        De {fmt(values[0])} em {day(points[0].day)} para {fmt(values[last])} em {day(points[last].day)}. O total muda
        com os preços e também quando você adiciona cartas.
      </p>
    </>
  );
}

export default function Value() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [rate, setRate] = useState(() => localStorage.getItem("fx") || "");

  useEffect(() => {
    getValue().then(setData).catch((e) => setError(e.message));
    if (!rate) getFx().then((r) => r.rate && setRate(String(r.rate))).catch(() => {});
  }, []);

  function editRate(v) {
    setRate(v);
    localStorage.setItem("fx", v);
  }

  async function dailyRate() {
    localStorage.removeItem("fx");
    try {
      const r = await getFx();
      setRate(r.rate ? String(r.rate) : "");
    } catch {
      setRate("");
    }
  }

  if (error) return <p className="msg error" role="alert">{error}</p>;
  if (!data) return <p className="msg">Calculando…</p>;
  if (!data.uniques) return <p className="empty">Adicione cartas à coleção para ver o valor.</p>;

  const r = parseRate(rate);
  const money = (n) => (r ? brl(n * r) : usd(n));

  return (
    <section>
      <p className="summary">Valor estimado da coleção</p>
      <p className="total">{money(data.total_usd)}</p>
      <p className="muted">
        {r ? `${usd(data.total_usd)} à cotação de R$ ${r.toFixed(2)}. ` : ""}
        {data.cards} cartas, {data.uniques} versões.
      </p>

      <div className="fx">
        <label htmlFor="fx">Cotação, em reais por dólar</label>
        <div className="finder-row">
          <input id="fx" inputMode="decimal" value={rate} onChange={(e) => editRate(e.target.value)} placeholder="5,50" />
          <button className="secondary" onClick={dailyRate}>Usar cotação do dia</button>
        </div>
        {!r && <p className="muted">Sem cotação automática. Digite o valor para ver em reais.</p>}
      </div>

      {data.unpriced > 0 && (
        <p className="msg">
          {data.unpriced} versões ficaram sem preço e não entram no total (fora do catálogo ou sem preço no Scryfall).
        </p>
      )}
      {data.estimated > 0 && (
        <p className="msg">
          {data.estimated} versões usam o preço do outro acabamento (foil ou normal) como estimativa.
        </p>
      )}

      <h2>Evolução</h2>
      <History points={data.history} rate={r} />

      <h2>Mais valiosas</h2>
      <ul className="rank">
        {data.top.map((i) => (
          <li key={i.id}>
            <img src={i.image_url} alt="" loading="lazy" />
            <div>
              <p className="set">{i.name}</p>
              <p className="muted">
                {i.set_code.toUpperCase()} {i.collector_number}
                {i.foil ? ", foil" : ""}
                {i.estimated ? ", preço estimado" : ""}
              </p>
            </div>
            <p className="sub">{i.quantity} × {money(i.unit)} = {money(i.subtotal)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}