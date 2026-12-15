import {
  createContext,
  createElement,
  useContext,
  useEffect,
  useState,
} from "react";
import { getFx } from "./api";

export const usd = (n) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD" });
export const brl = (n) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

// Aceita "5,50" ou "5.50"; devolve null se não for um número positivo.
export function parseRate(value) {
  const n = Number(String(value ?? "").replace(",", "."));
  return n > 0 ? n : null;
}

// Uma única consulta de cotação por sessão (várias telas pedem a mesma).
let fxRequest;
function fetchFx({ fresh = false } = {}) {
  if (fresh || !fxRequest)
    fxRequest = getFx()
      .then((r) => r.rate)
      .catch(() => null);
  return fxRequest;
}

const STORAGE_KEY = "fx";

function useRateState() {
  const [text, setText] = useState(
    () => localStorage.getItem(STORAGE_KEY) ?? "",
  );

  useEffect(() => {
    if (text) return;
    let cancelled = false;
    fetchFx().then((rate) => {
      if (rate && !cancelled) setText(String(rate));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return {
    text,
    rate: parseRate(text),
    // cotação digitada pelo usuário: fica salva no navegador
    edit: (value) => {
      setText(value);
      localStorage.setItem(STORAGE_KEY, value);
    },
    // descarta a digitada e busca a do dia
    refreshRate: async () => {
      localStorage.removeItem(STORAGE_KEY);
      const rate = await fetchFx({ fresh: true });
      setText(rate ? String(rate) : "");
    },
  };
}

const RateContext = createContext(null);

/** Guarda a cotação para o app inteiro (uma só vez, em vez de uma por componente). */
export function RateProvider({ children }) {
  return createElement(
    RateContext.Provider,
    { value: useRateState() },
    children,
  );
}

export const useRate = () => useContext(RateContext);

/** money(valorEmDolar) -> texto em reais (se houver cotação) ou em dólar. */
export function useMoney() {
  const { rate } = useRate();
  return (n) => (rate ? brl(n * rate) : usd(n));
}
