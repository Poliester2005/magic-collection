import { useEffect, useRef, useState } from "react";
import { autocomplete, fetchPrints, identify } from "../api";
import ErrorMsg from "./ErrorMsg";
import PrintsGrid from "./PrintsGrid";

export default function AddCards() {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [name, setName] = useState("");
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const photoRef = useRef(null);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2 || q === name) return setSuggestions([]);
    const t = setTimeout(() => {
      autocomplete(q)
        .then(setSuggestions)
        .catch((e) => setError(e.message));
    }, 300);
    return () => clearTimeout(t);
  }, [query, name]);

  useEffect(() => {
    if (!name) return setVersions([]);
    let off = false;
    setLoading(true);
    setError("");
    fetchPrints(name)
      .then((v) => !off && setVersions(v))
      .catch((e) => !off && setError(e.message))
      .finally(() => !off && setLoading(false));
    return () => {
      off = true;
    };
  }, [name]);

  function choose(n) {
    setQuery(n);
    setName(n);
    setSuggestions([]);
    setNotice("");
  }

  async function onPhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setReading(true);
    setError("");
    setNotice("");
    try {
      const r = await identify(file);
      if (r.name) {
        choose(r.name);
        setNotice("Carta identificada. Confira o nome e escolha a versão.");
      } else {
        setError(
          "Não consegui identificar a carta. Tente outra foto, com a carta inteira e bem iluminada, ou digite o nome.",
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setReading(false);
    }
  }

  return (
    <section>
      <form
        className="finder"
        onSubmit={(e) => {
          e.preventDefault();
          if (query.trim()) choose(query.trim());
        }}
      >
        <label htmlFor="nome">Nome da carta, em inglês</label>
        <div className="finder-row">
          <input
            id="nome"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Lightning Bolt"
            autoComplete="off"
          />
          <button
            type="button"
            className="secondary"
            disabled={reading}
            onClick={() => photoRef.current?.click()}
          >
            {reading ? "Lendo a carta…" : "Fotografar"}
          </button>
          <input
            ref={photoRef}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={onPhoto}
          />
        </div>
        {suggestions.length > 0 && (
          <ul className="suggestions">
            {suggestions.map((s) => (
              <li key={s}>
                <button type="button" onClick={() => choose(s)}>
                  {s}
                </button>
              </li>
            ))}
          </ul>
        )}
      </form>

      <ErrorMsg error={error} />
      {notice && <p className="msg">{notice}</p>}
      {loading && <p className="msg">Buscando versões…</p>}
      {name && !loading && <PrintsGrid name={name} cards={versions} />}
      {!name && (
        <p className="empty">
          Digite o nome de uma carta ou fotografe uma para começar.
        </p>
      )}
    </section>
  );
}
