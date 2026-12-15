// Formatadores de texto.

export const pct = (n, total) =>
  total ? `${((n / total) * 100).toFixed(1).replace(".", ",")}%` : "0%";

export const day = (iso) => iso.split("-").reverse().join("/");

export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// "TLE 233, en" (o idioma é opcional)
export const setRef = (code, number, lang) =>
  [`${code.toUpperCase()} ${number}`, lang].filter(Boolean).join(", ");
