import { MANA_COLORS, RARITIES, TYPES, manaVar } from "../constants";
import { SORTS } from "../lib/filters";

function Select({ label, value, onChange, options, all }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
    >
      {all && <option value="">{all}</option>}
      {options.map(([v, text]) => (
        <option key={v} value={v}>
          {text}
        </option>
      ))}
    </select>
  );
}

/** Barra de filtros e ordenação. `onChange` recebe só o trecho que mudou; `onClear` só se houver filtro ativo. */
export default function CollectionFilters({
  filters,
  onChange,
  sort,
  onSort,
  sets,
  onClear,
}) {
  const toggleColor = (key) =>
    onChange({
      colors: filters.colors.includes(key)
        ? filters.colors.filter((k) => k !== key)
        : [...filters.colors, key],
    });

  return (
    <div className="toolbar">
      <input
        className="filter"
        value={filters.text}
        onChange={(e) => onChange({ text: e.target.value })}
        placeholder="Buscar por nome"
        aria-label="Buscar por nome"
      />
      <div className="selects">
        <Select
          label="Set"
          all="Todos os sets"
          value={filters.set}
          options={sets}
          onChange={(set) => onChange({ set })}
        />
        <Select
          label="Tipo"
          all="Todos os tipos"
          value={filters.type}
          options={TYPES}
          onChange={(type) => onChange({ type })}
        />
        <Select
          label="Raridade"
          all="Todas as raridades"
          value={filters.rarity}
          options={RARITIES}
          onChange={(rarity) => onChange({ rarity })}
        />
        <Select
          label="Ordenar"
          value={sort}
          onChange={onSort}
          options={SORTS.map(([key, label]) => [key, label])}
        />
      </div>
      <div className="chips">
        {MANA_COLORS.map(([key, label]) => (
          <button
            key={key}
            className="chip"
            style={{ "--dot": manaVar(key) }}
            aria-pressed={filters.colors.includes(key)}
            onClick={() => toggleColor(key)}
          >
            {label}
          </button>
        ))}
        <button
          className="chip foil-chip"
          aria-pressed={filters.foil}
          onClick={() => onChange({ foil: !filters.foil })}
        >
          Só foil
        </button>
        {onClear && (
          <button className="chip plain" onClick={onClear}>
            Limpar filtros
          </button>
        )}
      </div>
    </div>
  );
}
