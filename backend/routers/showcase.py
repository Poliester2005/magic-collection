"""Vitrine da página inicial: 6 posições com cartas da coleção."""

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, SQLModel, select

from db import Card, Showcase, get_or_404, get_session
from pricing import fetch_cards

router = APIRouter(prefix="/showcase", tags=["vitrine"])

SLOTS = 6


class SlotIn(SQLModel):
    card_id: int


@router.get("")
def get_showcase(session: Session = Depends(get_session)):
    slots = {s.slot: s.card_id for s in session.exec(select(Showcase))}
    if not slots:
        return []
    marks = ",".join("?" * len(slots))
    cards = {
        c["id"]: c for c in fetch_cards(f"c.id IN ({marks})", tuple(slots.values()), detail=True)
    }
    return [{"slot": slot, **cards[cid]} for slot, cid in sorted(slots.items()) if cid in cards]


@router.put("/{slot}")
def set_showcase(slot: int, body: SlotIn, session: Session = Depends(get_session)):
    if not 0 <= slot < SLOTS:
        raise HTTPException(400, "Posição inválida")
    get_or_404(session, Card, body.card_id)
    session.merge(Showcase(slot=slot, card_id=body.card_id))
    session.commit()
    return {"ok": True}


@router.delete("/{slot}")
def clear_showcase(slot: int, session: Session = Depends(get_session)):
    row = session.get(Showcase, slot)
    if row:
        session.delete(row)
        session.commit()
    return {"ok": True}
