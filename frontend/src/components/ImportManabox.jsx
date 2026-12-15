import { useRef, useState } from "react";
import { importManabox } from "../api";
import ErrorMsg from "./ErrorMsg";

export default function ImportManabox({ onDone }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  async function onFile(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setError("");
    setResult(null);
    try {
      setResult(await importManabox(file));
      onDone();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="import">
      <button
        className="secondary"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
      >
        {busy ? "Importando…" : "Importar CSV do ManaBox"}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        hidden
        onChange={onFile}
      />
      {result && (
        <p className="msg">
          {result.created} novas, {result.updated} atualizadas
          {result.not_in_catalog
            ? `, ${result.not_in_catalog} fora do catálogo`
            : ""}
          .
        </p>
      )}
      <ErrorMsg error={error} />
    </div>
  );
}
