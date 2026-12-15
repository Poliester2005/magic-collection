"""Importação do CSV exportado pelo ManaBox."""

import csv
import io

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlmodel import Session, select

from db import Card, catalog_required, get_session, raw_connection

router = APIRouter(prefix="/import", tags=["importação"])

CHUNK = 500  # o SQLite aceita poucas variáveis por consulta


def _chunks(items: list, size: int = CHUNK):
    for start in range(0, len(items), size):
        yield items[start : start + size]


def _catalog_hits(conn, rows: list[dict]) -> dict[str, dict | None]:
    """Para cada Scryfall ID do CSV, a linha do catálogo (ou a de mesmo set e número)."""
    ids = list({r["Scryfall ID"] for r in rows})
    by_id: dict[str, dict] = {}
    for part in _chunks(ids):
        marks = ",".join("?" * len(part))
        for hit in conn.execute(
            f"SELECT id, name, image_small FROM catalog WHERE id IN ({marks})", part
        ):
            by_id[hit["id"]] = dict(hit)

    by_print: dict[tuple, dict | None] = {}  # plano B, com cache por (set, número)
    hits: dict[str, dict | None] = {}
    for r in rows:
        sid = r["Scryfall ID"]
        if sid in hits:
            continue
        hit = by_id.get(sid)
        if hit is None:
            key = (r["Set code"].lower(), r["Collector number"])
            if key not in by_print:
                found = conn.execute(
                    "SELECT id, name, image_small FROM catalog "
                    "WHERE set_code = ? COLLATE NOCASE AND collector_number = ? LIMIT 1",
                    key,
                ).fetchone()
                by_print[key] = dict(found) if found else None
            hit = by_print[key]
        hits[sid] = hit
    return hits


@router.post("/manabox")
async def import_manabox(file: UploadFile = File(...), session: Session = Depends(get_session)):
    text = (await file.read()).decode("utf-8-sig")
    rows = list(csv.DictReader(io.StringIO(text)))
    if not rows or "Scryfall ID" not in rows[0]:
        raise HTTPException(400, "CSV inválido: não parece uma exportação do ManaBox.")

    # soma linhas repetidas (mesma carta com condição ou idioma diferentes)
    totals: dict[tuple, dict] = {}
    for r in rows:
        key = (r["Scryfall ID"], r["Foil"].strip().lower() != "normal")
        item = totals.setdefault(key, {"row": r, "qty": 0})
        item["qty"] += int(r.get("Quantity") or 1)

    with catalog_required(), raw_connection() as conn:
        hits = _catalog_hits(conn, [item["row"] for item in totals.values()])

    existing: dict[tuple, Card] = {}
    for part in _chunks(list({sid for sid, _ in totals})):
        for card in session.exec(select(Card).where(Card.scryfall_id.in_(part))):
            existing[(card.scryfall_id, card.foil)] = card

    created = updated = 0
    for key, item in totals.items():
        sid, foil = key
        row, hit = item["row"], hits[sid]
        card = existing.get(key)
        if card:
            card.quantity = item["qty"]
            updated += 1
        else:
            card = Card(
                scryfall_id=sid,
                name=hit["name"] if hit else row["Name"],
                set_code=row["Set code"].lower(),
                collector_number=row["Collector number"],
                image_url=hit["image_small"] if hit else None,
                foil=foil,
                lang=row.get("Language") or "en",
                quantity=item["qty"],
            )
            created += 1
        session.add(card)
    session.commit()

    return {
        "cards_in_file": len(rows),
        "created": created,
        "updated": updated,
        "not_in_catalog": sum(1 for h in hits.values() if h is None),
    }
