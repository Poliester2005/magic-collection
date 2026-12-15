import { useCallback, useEffect, useState } from "react";
import { listCards } from "./api";

/** Carrega a coleção. `reload()` busca de novo (depois de adicionar, remover ou importar). */
export function useCards() {
  const [cards, setCards] = useState(null);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);

  useEffect(() => {
    listCards()
      .then(setCards)
      .catch((e) => setError(e.message));
  }, [tick]);

  const reload = useCallback(() => setTick((n) => n + 1), []);
  return { cards, error, reload };
}

/** Vira true logo após a montagem: permite animar de 0 até o valor final com CSS. */
export function useReady(delay = 40) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReady(true), delay);
    return () => clearTimeout(t);
  }, [delay]);
  return ready;
}
