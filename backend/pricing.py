"""Consulta de cartas da coleção e regra de preço (único lugar onde ela existe)."""

import json

from db import catalog_required, query

LIST_COLS = (
    "c.id, c.scryfall_id, c.name, c.set_code, c.collector_number, c.image_url, c.foil, "
    "c.lang, c.quantity, k.set_name, k.rarity, k.type_line, k.colors, k.cmc, "
    "k.price_usd AS p, k.price_usd_foil AS pf"
)
DETAIL_COLS = LIST_COLS + ", k.mana_cost, k.oracle_text, k.image_normal AS image_large"


def unit_price(foil, normal, foil_price):
    """Preço de uma cópia e se ele é estimado.

    Usa o preço do próprio acabamento; se não existir, usa o do outro (estimado).
    """
    main, other = (foil_price, normal) if foil else (normal, foil_price)
    if main is not None:
        return main, False
    return other, other is not None


def _finish(row: dict) -> dict:
    row["unit"], row["estimated"] = unit_price(row["foil"], row.pop("p"), row.pop("pf"))
    row["foil"] = bool(row["foil"])
    row["colors"] = json.loads(row["colors"] or "[]")
    return row


def fetch_cards(where="", params=(), *, detail=False, order="c.name") -> list[dict]:
    """Cartas da coleção já com os dados do catálogo e o preço unitário."""
    cols = DETAIL_COLS if detail else LIST_COLS
    sql = f"SELECT {cols} FROM card c LEFT JOIN catalog k ON k.id = c.scryfall_id"
    if where:
        sql += f" WHERE {where}"
    sql += f" ORDER BY {order}"
    with catalog_required():
        return [_finish(row) for row in query(sql, params)]
