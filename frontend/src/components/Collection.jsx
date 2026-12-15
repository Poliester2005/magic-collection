import { useMemo, useState } from "react";
import { plural, setRef } from "../format";
import { useCards } from "../hooks";
import {
  applyFilters,
  EMPTY_FILTERS,
  isFiltering,
  setsOf,
} from "../lib/filters";
import { useMoney } from "../money";
import AddCards from "./AddCards";
import CardArt from "./CardArt";
import CardDetail from "./CardDetail";
import CollectionFilters from "./CollectionFilters";
import ErrorMsg from "./ErrorMsg";
import Icon from "./Icon";
import ImportManabox from "./ImportManabox";
import Price from "./Price";
import Sheet from "./Sheet";

export default function Collection() {
  const { cards, error, reload } = useCards();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [sort, setSort] = useState("nome");
  const [openId, setOpenId] = useState(null);
  const [adding, setAdding] = useState(false);
  const money = useMoney();

  const sets = useMemo(() => setsOf(cards ?? []), [cards]);
  const shown = useMemo(
    () => applyFilters(cards ?? [], filters, sort),
    [cards, filters, sort],
  );
  const active = isFiltering(filters);

  let content;
  if (error) {
    content = <ErrorMsg error={error} />;
  } else if (!cards) {
    content = <p className="msg">Carregando coleção…</p>;
  } else if (!cards.length) {
    content = (
      <p className="empty">
        Sua coleção está vazia. Importe o CSV do ManaBox ou use o botão
        Adicionar.
      </p>
    );
  } else {
    const total = cards.reduce((sum, c) => sum + c.quantity, 0);
    const shownValue = shown.reduce(
      (sum, c) => sum + (c.unit ?? 0) * c.quantity,
      0,
    );
    content = (
      <>
        <CollectionFilters
          filters={filters}
          onChange={(patch) => setFilters((f) => ({ ...f, ...patch }))}
          sort={sort}
          onSort={setSort}
          sets={sets}
          onClear={active ? () => setFilters(EMPTY_FILTERS) : undefined}
        />
        <p className="summary">
          {total} cartas, {cards.length} versões diferentes.
          {active
            ? ` Filtro: ${shown.length} versões, ${money(shownValue)}.`
            : ""}
        </p>
        {!shown.length && (
          <p className="empty">Nenhuma carta com esses filtros.</p>
        )}
        <ul className="grid">
          {shown.map((c) => (
            <li
              className="sleeve clickable"
              key={c.id}
              onClick={() => setOpenId(c.id)}
            >
              <CardArt src={c.image_url} alt={c.name} foil={c.foil} />
              <p className="set">
                <button type="button" className="name-btn">
                  {c.name}
                </button>
              </p>
              <p className="muted">
                {setRef(c.set_code, c.collector_number, c.lang)}
              </p>
              <p className="qty">
                {plural(c.quantity, "cópia", "cópias")}
                {c.foil && <span className="foil">Foil</span>}
              </p>
              <Price card={c} />
            </li>
          ))}
        </ul>
      </>
    );
  }

  return (
    <section>
      <div className="actions">
        <button className="primary" onClick={() => setAdding(true)}>
          <Icon name="plus" /> Adicionar
        </button>
        <ImportManabox onDone={reload} />
      </div>
      {content}

      {openId && (
        <CardDetail
          id={openId}
          onClose={() => setOpenId(null)}
          onChanged={reload}
        />
      )}
      <Sheet
        title="Adicionar cartas"
        open={adding}
        onClose={() => {
          setAdding(false);
          reload();
        }}
      >
        <AddCards />
      </Sheet>
    </section>
  );
}
