import { useEffect, useState } from "react";
import { getFx } from "./api";

const usdFmt = (n) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
const brlFmt = (n) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function useMoney() {
  const [rate, setRate] = useState(() => {
    const n = Number(String(localStorage.getItem("fx") || "").replace(",", "."));
    return n > 0 ? n : null;
  });

  useEffect(() => {
    if (rate) return;
    getFx().then((r) => r.rate && setRate(r.rate)).catch(() => {});
  }, []);

  return (usd) => (rate ? brlFmt(usd * rate) : usdFmt(usd));
}