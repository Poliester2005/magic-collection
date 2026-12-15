import { useEffect, useState } from "react";
import { getValue } from "../api";
import { setRef } from "../format";
import { usd, useMoney, useRate } from "../money";
import { LineChart } from "./charts";
import ErrorMsg from "./ErrorMsg";

export default function Value() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const { text, rate, edit, refreshRate } = useRate();
  const money = useMoney();

  useEffect(() => {
    getValue()
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <ErrorMsg error={error} />;
  if (!data) return <p className="msg">Calculando…</p>;
  if (!data.uniques)
    return <p className="empty">Adicione cartas à coleção para ver o valor.</p>;

  return (
    <section>
      <p className="summary">Valor estimado da coleção</p>
      <p className="total">{money(data.total_usd)}</p>
      <p className="muted">
        {rate
          ? `${usd(data.total_usd)} à cotação de R$ ${rate.toFixed(2)}. `
          : ""}
        {data.cards} cartas, {data.uniques} versões.
      </p>

      <div className="fx">
        <label htmlFor="fx">Cotação, em reais por dólar</label>
        <div className="finder-row">
          <input
            id="fx"
            inputMode="decimal"
            value={text}
            onChange={(e) => edit(e.target.value)}
            placeholder="5,50"
          />
          <button className="secondary" onClick={refreshRate}>
            Usar cotação do dia
          </button>
        </div>
        {!rate && (
          <p className="muted">
            Sem cotação automática. Digite o valor para ver em reais.
          </p>
        )}
      </div>

      {data.unpriced > 0 && (
        <p className="msg">
          {data.unpriced} versões ficaram sem preço e não entram no total (fora
          do catálogo ou sem preço no Scryfall).
        </p>
      )}
      {data.estimated > 0 && (
        <p className="msg">
          {data.estimated} versões usam o preço do outro acabamento (foil ou
          normal) como estimativa.
        </p>
      )}

      <h2>Evolução</h2>
      <LineChart points={data.history} rate={rate} />

      <h2>Mais valiosas</h2>
      <ul className="rank">
        {data.top.map((i) => (
          <li key={i.id}>
            <img src={i.image_url} alt="" loading="lazy" />
            <div>
              <p className="set">{i.name}</p>
              <p className="muted">
                {setRef(i.set_code, i.collector_number)}
                {i.foil ? ", foil" : ""}
                {i.estimated ? ", preço estimado" : ""}
              </p>
            </div>
            <p className="sub">
              {i.quantity} × {money(i.unit)} = {money(i.subtotal)}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
