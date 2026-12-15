import { useRef, useState } from "react";
import AddCards from "./components/AddCards";
import Collection from "./components/Collection";
import Home from "./components/Home";
import ImportManabox from "./components/ImportManabox";
import Value from "./components/Value";
import Stats from "./components/Stats";

const ICONS = {
  home: "M4 11l8-7 8 7v9a1 1 0 01-1 1h-4v-6H9v6H5a1 1 0 01-1-1z",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  coin: "M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v10M9.5 9.5c0-1 1-1.5 2.5-1.5s2.5.6 2.5 1.5-1 1.5-2.5 1.5-2.5.6-2.5 1.5 1 1.5 2.5 1.5 2.5-.5 2.5-1.5",
  plus: "M12 5v14M5 12h14",
  chart: "M5 20V10M12 20V4M19 20v-7",
};

function Icon({ name }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={ICONS[name]} />
    </svg>
  );
}

// Para criar uma aba nova: acrescente aqui e renderize abaixo.
const TABS = [
  { id: "inicio", label: "Início", icon: "home" },
  { id: "colecao", label: "Coleção", icon: "grid" },
  { id: "valor", label: "Valor", icon: "coin" },
  { id: "estatisticas", label: "Estatísticas", icon: "chart" },
];

export default function App() {
  const [tab, setTab] = useState(
    () => TABS.find((t) => t.id === location.hash.slice(1))?.id ?? TABS[0].id,
  );
  const [reload, setReload] = useState(0);
  const dlg = useRef(null);
  const bump = () => setReload((n) => n + 1);

  function go(id) {
    setTab(id);
    history.replaceState(null, "", `#${id}`);
    window.scrollTo(0, 0);
  }

  return (
    <div className="shell">
      <aside className="side">
        <p className="brand">Minhas cartas</p>
        <nav className="nav" aria-label="Seções">
          {TABS.map((t) => (
            <button
              key={t.id}
              aria-current={tab === t.id ? "page" : undefined}
              onClick={() => go(t.id)}
            >
              <Icon name={t.icon} /> <span>{t.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      <main className="content">
        <h1>{TABS.find((t) => t.id === tab).label}</h1>
        <div className="page" key={tab}>
          {tab === "inicio" && <Home refresh={reload} />}
          {tab === "colecao" && (
            <>
              <div className="actions">
                <button
                  className="primary"
                  onClick={() => dlg.current?.showModal()}
                >
                  <Icon name="plus" /> Adicionar
                </button>
                <ImportManabox onDone={bump} />
              </div>
              <Collection refresh={reload} />
            </>
          )}
          {tab === "estatisticas" && <Stats refresh={reload} />}
          {tab === "valor" && <Value key={reload} />}
        </div>
      </main>
      
      <dialog
        ref={dlg}
        className="sheet"
        onClose={bump}
        onClick={(e) => e.target === dlg.current && dlg.current.close()}
      >
        <div className="sheet-head">
          <h2>Adicionar cartas</h2>
          <button className="secondary" onClick={() => dlg.current?.close()}>
            Fechar
          </button>
        </div>
        <div className="sheet-body">
          <AddCards />
        </div>
      </dialog>
    </div>
  );
}
