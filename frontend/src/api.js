const BASE = "/api";
const enc = encodeURIComponent;

async function req(path, options) {
  const res = await fetch(BASE + path, options);
  if (!res.ok) {
    let message = `Erro ${res.status}`;
    try {
      const body = await res.json();
      if (body.detail) message = body.detail;
    } catch {
      // resposta sem JSON: fica a mensagem padrão
    }
    throw new Error(message);
  }
  return res.json();
}

const send = (method, data) => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(data),
});

function upload(path, file) {
  const form = new FormData();
  form.append("file", file);
  return req(path, { method: "POST", body: form });
}

// catálogo
export const autocomplete = (q) => req(`/autocomplete?q=${enc(q)}`);
export const fetchPrints = (name) => req(`/prints?name=${enc(name)}`);
export const identify = (file) => upload("/identify", file);

// coleção
export const listCards = () => req("/cards");
export const getCard = (id) => req(`/cards/${id}`);
export const addCard = (card) => req("/cards", send("POST", card));
export const setQuantity = (id, quantity) =>
  req(`/cards/${id}`, send("PATCH", { quantity }));
export const removeCard = (id) => req(`/cards/${id}`, { method: "DELETE" });
export const importManabox = (file) => upload("/import/manabox", file);

// vitrine
export const getShowcase = () => req("/showcase");
export const setShowcase = (slot, card_id) =>
  req(`/showcase/${slot}`, send("PUT", { card_id }));
export const clearShowcase = (slot) =>
  req(`/showcase/${slot}`, { method: "DELETE" });

// valor
export const getValue = () => req("/value");
export const getFx = () => req("/fx");

// decks
export const getDecks = () => req("/decks");
