import io
import ssl
from contextlib import asynccontextmanager

import httpx
import numpy as np
from fastapi import Depends, FastAPI, File, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, ImageOps
from sqlmodel import Field, Session, SQLModel, create_engine, select
import sqlite3
from rapidfuzz import fuzz, process
import csv
from datetime import date
import json

try:  # usa os certificados do Windows (proxy de redes corporativas)
    import truststore
    SSL_CTX = truststore.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
except ImportError:
    SSL_CTX = True

SCRYFALL = "https://api.scryfall.com"
HEADERS = {"User-Agent": "MagicCollection/1.0", "Accept": "application/json"}

engine = create_engine("sqlite:///cards.db", connect_args={"check_same_thread": False})

def query(sql, params=()):
    conn = sqlite3.connect("cards.db")
    conn.row_factory = sqlite3.Row
    try:
        return [dict(r) for r in conn.execute(sql, params)]
    finally:
        conn.close()


_names = None


def card_names():
    global _names
    if _names is None:
        _names = [r["name"] for r in query("SELECT DISTINCT name FROM catalog")]
    return _names


class CardBase(SQLModel):
    scryfall_id: str
    name: str
    set_code: str
    collector_number: str
    image_url: str | None = None
    foil: bool = False
    lang: str = "en"
    quantity: int = 1


class Card(CardBase, table=True):
    id: int | None = Field(default=None, primary_key=True)
    
class PriceSnapshot(SQLModel, table=True):
    day: str = Field(primary_key=True)
    total_usd: float
    cards: int
    uniques: int
    
class Showcase(SQLModel, table=True):
    slot: int = Field(primary_key=True)
    card_id: int


class SlotIn(SQLModel):
    card_id: int


def get_session():
    with Session(engine) as s:
        yield s


@asynccontextmanager
async def lifespan(app: FastAPI):
    SQLModel.metadata.create_all(engine)
    yield


app = FastAPI(title="Magic Collection", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


async def scryfall(path: str, params: dict):
    try:
        async with httpx.AsyncClient(headers=HEADERS, verify=SSL_CTX, timeout=20) as c:
            return await c.get(f"{SCRYFALL}{path}", params=params)
    except httpx.HTTPError as e:
        raise HTTPException(502, f"Não foi possível acessar o Scryfall: {e!r}")


def slim(c: dict) -> dict:
    uris = c.get("image_uris") or (c.get("card_faces") or [{}])[0].get("image_uris") or {}
    return {
        "id": c["id"], "name": c["name"], "set": c["set"], "set_name": c.get("set_name", ""),
        "collector_number": c["collector_number"], "lang": c.get("lang", "en"),
        "image": uris.get("small"), "has_foil": c.get("foil", True),
    }


@app.get("/autocomplete")
def autocomplete(q: str):
    rows = query(
        "SELECT name FROM catalog WHERE name LIKE ? GROUP BY name "
        "ORDER BY (name LIKE ?) DESC, length(name) LIMIT 20",
        (f"%{q}%", f"{q}%"),
    )
    return [r["name"] for r in rows]


@app.get("/prints")
def prints(name: str):
    return query(
        'SELECT id, name, set_code AS "set", set_name, collector_number, lang, '
        "image_small AS image, has_foil FROM catalog "
        "WHERE name = ? COLLATE NOCASE ORDER BY released_at DESC",
        (name,),
    )


_ocr = None


def read_lines(data: bytes) -> list[str]:
    global _ocr
    if _ocr is None:
        from rapidocr_onnxruntime import RapidOCR
        _ocr = RapidOCR()
    img = ImageOps.exif_transpose(Image.open(io.BytesIO(data))).convert("RGB")
    img.thumbnail((1400, 1400))
    result, _ = _ocr(np.array(img))
    if not result:
        return []
    result.sort(key=lambda r: r[0][0][1])  # de cima para baixo
    return [r[1].strip() for r in result]


@app.post("/identify")
async def identify(file: UploadFile = File(...)):
    data = await file.read()
    try:
        lines = (await run_in_threadpool(read_lines, data))[:8]
    except Exception as e:
        raise HTTPException(400, f"Não consegui ler a imagem: {e}")
    for line in lines:
        if len(line) < 3:
            continue
        hit = process.extractOne(line, card_names(), scorer=fuzz.ratio,
                                 processor=lambda s: s.lower(), score_cutoff=85)
        if hit:
            return {"name": hit[0], "lines": lines}
    return {"name": None, "lines": lines}


@app.get("/cards")
def list_cards():
    try:
        rows = query(
            "SELECT c.id, c.scryfall_id, c.name, c.set_code, c.collector_number, c.image_url, "
            "c.foil, c.lang, c.quantity, k.set_name, k.rarity, k.type_line, k.colors, k.cmc, "
            "k.price_usd AS p, k.price_usd_foil AS pf "
            "FROM card c LEFT JOIN catalog k ON k.id = c.scryfall_id ORDER BY c.name"
        )
    except sqlite3.OperationalError:
        raise HTTPException(400, "Catálogo não encontrado. Rode import_catalog.py antes.")
    for r in rows:
        main, other = (r["pf"], r["p"]) if r["foil"] else (r["p"], r["pf"])
        r["unit"] = main if main is not None else other
        r["estimated"] = main is None and other is not None
        r["foil"] = bool(r["foil"])
        r["colors"] = json.loads(r["colors"] or "[]")
        del r["p"], r["pf"]
    return rows


@app.post("/cards")
def add_card(data: CardBase, session: Session = Depends(get_session)):
    card = session.exec(select(Card).where(
        Card.scryfall_id == data.scryfall_id, Card.foil == data.foil)).first()
    if card:
        card.quantity += data.quantity
    else:
        card = Card(**data.model_dump())
    session.add(card)
    session.commit()
    session.refresh(card)
    return card

@app.post("/import/manabox")
async def import_manabox(file: UploadFile = File(...), session: Session = Depends(get_session)):
    text = (await file.read()).decode("utf-8-sig")
    rows = list(csv.DictReader(io.StringIO(text)))
    if not rows or "Scryfall ID" not in rows[0]:
        raise HTTPException(400, "CSV inválido: não parece uma exportação do ManaBox.")

    # soma linhas repetidas (mesma carta com condição ou idioma diferentes)
    totals = {}
    for r in rows:
        key = (r["Scryfall ID"], r["Foil"].strip().lower() != "normal")
        item = totals.setdefault(key, {"row": r, "qty": 0})
        item["qty"] += int(r.get("Quantity") or 1)

    conn = sqlite3.connect("cards.db")
    conn.row_factory = sqlite3.Row
    try:
        def find(r):
            hit = conn.execute("SELECT name, image_small FROM catalog WHERE id = ?",
                               (r["Scryfall ID"],)).fetchone()
            if not hit:  # plano B: mesmo set e número
                hit = conn.execute(
                    "SELECT name, image_small FROM catalog "
                    "WHERE set_code = ? COLLATE NOCASE AND collector_number = ? LIMIT 1",
                    (r["Set code"], r["Collector number"])).fetchone()
            return hit

        created = updated = missing = 0
        for (sid, foil), item in totals.items():
            r = item["row"]
            hit = find(r)
            if not hit:
                missing += 1
            card = session.exec(select(Card).where(
                Card.scryfall_id == sid, Card.foil == foil)).first()
            if card:
                card.quantity = item["qty"]
                updated += 1
            else:
                card = Card(
                    scryfall_id=sid,
                    name=hit["name"] if hit else r["Name"],
                    set_code=r["Set code"].lower(),
                    collector_number=r["Collector number"],
                    image_url=hit["image_small"] if hit else None,
                    foil=foil,
                    lang=r.get("Language") or "en",
                    quantity=item["qty"],
                )
                created += 1
            session.add(card)
        session.commit()
    except sqlite3.OperationalError:
        raise HTTPException(400, "Catálogo não encontrado. Rode import_catalog.py antes.")
    finally:
        conn.close()
    return {"cards_in_file": len(rows), "created": created, "updated": updated,
            "not_in_catalog": missing}
    
@app.get("/fx")
async def fx():
    """Cotação USD -> BRL. Tenta duas fontes; sem rede, devolve null."""
    sources = [
        ("https://api.frankfurter.dev/v1/latest", {"base": "USD", "symbols": "BRL"},
         lambda j: j["rates"]["BRL"]),
        ("https://economia.awesomeapi.com.br/json/last/USD-BRL", {},
         lambda j: j["USDBRL"]["bid"]),
    ]
    for url, params, pick in sources:
        try:
            async with httpx.AsyncClient(headers=HEADERS, verify=SSL_CTX, timeout=10) as c:
                r = await c.get(url, params=params)
            if r.status_code == 200:
                return {"rate": round(float(pick(r.json())), 4)}
        except (httpx.HTTPError, KeyError, ValueError, TypeError):
            continue
    return {"rate": None}


@app.get("/value")
def collection_value(session: Session = Depends(get_session)):
    try:
        rows = query(
            "SELECT c.id, c.name, c.set_code, c.collector_number, c.foil, c.quantity, "
            "c.image_url, k.price_usd AS p, k.price_usd_foil AS pf "
            "FROM card c LEFT JOIN catalog k ON k.id = c.scryfall_id"
        )
    except sqlite3.OperationalError:
        raise HTTPException(400, "Catálogo não encontrado. Rode import_catalog.py antes.")

    items, total, cards, unpriced, estimated = [], 0.0, 0, 0, 0
    for r in rows:
        main, other = (r["pf"], r["p"]) if r["foil"] else (r["p"], r["pf"])
        unit, est = (main, False) if main is not None else (other, other is not None)
        cards += r["quantity"]
        if unit is None:
            unpriced += 1
            continue
        estimated += int(est)
        sub = unit * r["quantity"]
        total += sub
        items.append({
            "id": r["id"], "name": r["name"], "set_code": r["set_code"],
            "collector_number": r["collector_number"], "foil": bool(r["foil"]),
            "quantity": r["quantity"], "image_url": r["image_url"],
            "unit": unit, "subtotal": round(sub, 2), "estimated": est,
        })

    # um registro por dia (sobrescreve o de hoje)
    session.merge(PriceSnapshot(day=date.today().isoformat(), total_usd=round(total, 2),
                                cards=cards, uniques=len(rows)))
    session.commit()
    history = session.exec(select(PriceSnapshot).order_by(PriceSnapshot.day)).all()

    return {
        "total_usd": round(total, 2), "cards": cards, "uniques": len(rows),
        "unpriced": unpriced, "estimated": estimated,
        "top": sorted(items, key=lambda i: i["subtotal"], reverse=True)[:10],
        "history": [h.model_dump() for h in history],
    }
    
COLS = (
    "c.id, c.scryfall_id, c.name, c.set_code, c.collector_number, c.image_url, c.foil, "
    "c.lang, c.quantity, k.set_name, k.rarity, k.type_line, k.colors, k.cmc, k.mana_cost, "
    "k.oracle_text, k.image_normal AS image_large, k.price_usd AS p, k.price_usd_foil AS pf"
)
JOIN = "LEFT JOIN catalog k ON k.id = c.scryfall_id"


def finish(r):
    main, other = (r["pf"], r["p"]) if r["foil"] else (r["p"], r["pf"])
    r["unit"] = main if main is not None else other
    r["estimated"] = main is None and other is not None
    r["foil"] = bool(r["foil"])
    r["colors"] = json.loads(r["colors"] or "[]")
    del r["p"], r["pf"]
    return r


@app.get("/cards/{card_id}")
def card_detail(card_id: int):
    rows = query(f"SELECT {COLS} FROM card c {JOIN} WHERE c.id = ?", (card_id,))
    if not rows:
        raise HTTPException(404, "Carta não encontrada")
    return finish(rows[0])


@app.get("/showcase")
def get_showcase():
    rows = query(
        f"SELECT s.slot, {COLS} FROM showcase s JOIN card c ON c.id = s.card_id {JOIN} ORDER BY s.slot"
    )
    return [finish(r) for r in rows]


@app.put("/showcase/{slot}")
def set_showcase(slot: int, body: SlotIn, session: Session = Depends(get_session)):
    if not 0 <= slot < 6:
        raise HTTPException(400, "Posição inválida")
    if not session.get(Card, body.card_id):
        raise HTTPException(404, "Carta não encontrada")
    session.merge(Showcase(slot=slot, card_id=body.card_id))
    session.commit()
    return {"ok": True}


@app.delete("/showcase/{slot}")
def clear_showcase(slot: int, session: Session = Depends(get_session)):
    row = session.get(Showcase, slot)
    if row:
        session.delete(row)
        session.commit()
    return {"ok": True}

class QtyIn(SQLModel):
    quantity: int


@app.patch("/cards/{card_id}")
def set_quantity(card_id: int, body: QtyIn, session: Session = Depends(get_session)):
    card = session.get(Card, card_id)
    if not card:
        raise HTTPException(404, "Carta não encontrada")
    if not 1 <= body.quantity <= 999:
        raise HTTPException(400, "A quantidade deve ficar entre 1 e 999. Para tirar a carta, use remover.")
    card.quantity = body.quantity
    session.add(card)
    session.commit()
    return {"ok": True, "quantity": card.quantity}


@app.delete("/cards/{card_id}")
def delete_card(card_id: int, session: Session = Depends(get_session)):
    card = session.get(Card, card_id)
    if not card:
        raise HTTPException(404, "Carta não encontrada")
    for s in session.exec(select(Showcase).where(Showcase.card_id == card_id)).all():
        session.delete(s)  # tira a carta da vitrine também
    session.delete(card)
    session.commit()
    return {"ok": True}