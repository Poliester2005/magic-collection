import { useState } from "react";
import Collection from "./components/Collection";
import Home from "./components/Home";
import Icon from "./components/Icon";
import Stats from "./components/Stats";
import Value from "./components/Value";
import Decks from "./components/Decks";

// Para criar uma aba nova: acrescente uma linha aqui.
const TABS = [
  { id: "inicio", label: "Início", icon: "home", Page: Home },
  { id: "colecao", label: "Coleção", icon: "grid", Page: Collection },
  { id: "valor", label: "Valor", icon: "coin", Page: Value },
  { id: "estatisticas", label: "Estatísticas", icon: "chart", Page: Stats },
  { id: "decks", label: "Decks", icon: "layers", Page: Decks },
];

const tabFromHash = () =>
  TABS.find((t) => t.id === location.hash.slice(1)) ?? TABS[0];

export default function App() {
  const [tab, setTab] = useState(tabFromHash);
  const { Page } = tab;

  function go(next) {
    setTab(next);
    history.replaceState(null, "", `#${next.id}`);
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
              aria-current={tab.id === t.id ? "page" : undefined}
              onClick={() => go(t)}
            >
              <Icon name={t.icon} /> <span>{t.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      <main className="content">
        <h1>{tab.label}</h1>
        <div className="page" key={tab.id}>
          <Page />
        </div>
      </main>
    </div>
  );
}
