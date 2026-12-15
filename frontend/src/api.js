const BASE = "/api";

async function req(path, options) {
  const res = await fetch(BASE + path, options);
  if (!res.ok) {
    let msg = `Erro ${res.status}`;
    try {
      const j = await res.json();
      if (j.detail) msg = j.detail;
    } catch {}
    throw new Error(msg);
  }
  return res.json();
}

export const autocomplete = (q) =>
  req(`/autocomplete?q=${encodeURIComponent(q)}`);
export const fetchPrints = (name) =>
  req(`/prints?name=${encodeURIComponent(name)}`);
export const listCards = () => req("/cards");

export const identify = (file) => {
  const fd = new FormData();
  fd.append("file", file);
  return req("/identify", { method: "POST", body: fd });
};

export const addCard = (card) =>
  req("/cards", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(card),
  });

export const importManabox = (file) => {
  const fd = new FormData();
  fd.append("file", file);
  return req("/import/manabox", { method: "POST", body: fd });
};

export const getValue = () => req("/value");
export const getFx = () => req("/fx");

export const getCard = (id) => req(`/cards/${id}`);
export const getShowcase = () => req("/showcase");
export const clearShowcase = (slot) => req(`/showcase/${slot}`, { method: "DELETE" });
export const setShowcase = (slot, card_id) =>
  req(`/showcase/${slot}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ card_id }),
  });

export const setQuantity = (id, quantity) =>
  req(`/cards/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ quantity }),
  });
export const removeCard = (id) => req(`/cards/${id}`, { method: "DELETE" });