"""Valor da coleção, histórico diário e cotação do dólar."""

from datetime import date

import httpx
from fastapi import APIRouter, Depends
from sqlmodel import Session, select

from config import HTTP_HEADERS, SSL_CTX
from db import PriceSnapshot, get_session
from pricing import fetch_cards

router = APIRouter(tags=["valor"])

TOP_LIMIT = 10

# (url, parâmetros, como extrair a cotação da resposta)
FX_SOURCES = [
    (
        "https://api.frankfurter.dev/v1/latest",
        {"base": "USD", "symbols": "BRL"},
        lambda j: j["rates"]["BRL"],
    ),
    (
        "https://economia.awesomeapi.com.br/json/last/USD-BRL",
        {},
        lambda j: j["USDBRL"]["bid"],
    ),
]


@router.get("/fx")
async def fx():
    """Cotação USD -> BRL. Tenta as fontes em ordem; sem rede, devolve null."""
    for url, params, pick in FX_SOURCES:
        try:
            async with httpx.AsyncClient(
                headers=HTTP_HEADERS, verify=SSL_CTX, timeout=10
            ) as client:
                response = await client.get(url, params=params)
            if response.status_code == 200:
                return {"rate": round(float(pick(response.json())), 4)}
        except (httpx.HTTPError, KeyError, ValueError, TypeError):
            continue
    return {"rate": None}


@router.get("/value")
def collection_value(session: Session = Depends(get_session)):
    rows = fetch_cards(order="c.id")
    priced = [r for r in rows if r["unit"] is not None]
    items = [
        {
            "id": r["id"],
            "name": r["name"],
            "set_code": r["set_code"],
            "collector_number": r["collector_number"],
            "foil": r["foil"],
            "quantity": r["quantity"],
            "image_url": r["image_url"],
            "unit": r["unit"],
            "subtotal": round(r["unit"] * r["quantity"], 2),
            "estimated": r["estimated"],
        }
        for r in priced
    ]
    total = round(sum(r["unit"] * r["quantity"] for r in priced), 2)
    cards = sum(r["quantity"] for r in rows)

    # um registro por dia (sobrescreve o de hoje)
    session.merge(
        PriceSnapshot(day=date.today().isoformat(), total_usd=total, cards=cards, uniques=len(rows))
    )
    session.commit()
    history = session.exec(select(PriceSnapshot).order_by(PriceSnapshot.day)).all()

    return {
        "total_usd": total,
        "cards": cards,
        "uniques": len(rows),
        "unpriced": len(rows) - len(priced),
        "estimated": sum(1 for r in priced if r["estimated"]),
        "top": sorted(items, key=lambda i: i["subtotal"], reverse=True)[:TOP_LIMIT],
        "history": [h.model_dump() for h in history],
    }
