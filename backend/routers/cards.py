"""Coleção: listar, detalhar, adicionar, ajustar quantidade e remover."""

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, SQLModel, select

from db import Card, CardBase, Showcase, get_or_404, get_session
from pricing import fetch_cards

router = APIRouter(prefix="/cards", tags=["coleção"])

MAX_QUANTITY = 999


class QuantityIn(SQLModel):
    quantity: int


@router.get("")
def list_cards():
    return fetch_cards()


@router.get("/{card_id}")
def card_detail(card_id: int):
    rows = fetch_cards("c.id = ?", (card_id,), detail=True)
    if not rows:
        raise HTTPException(404, "Carta não encontrada")
    return rows[0]


@router.post("")
def add_card(data: CardBase, session: Session = Depends(get_session)):
    card = session.exec(
        select(Card).where(Card.scryfall_id == data.scryfall_id, Card.foil == data.foil)
    ).first()
    if card:
        card.quantity += data.quantity
    else:
        card = Card(**data.model_dump())
    session.add(card)
    session.commit()
    session.refresh(card)
    return card


@router.patch("/{card_id}")
def set_quantity(card_id: int, body: QuantityIn, session: Session = Depends(get_session)):
    card = get_or_404(session, Card, card_id)
    if not 1 <= body.quantity <= MAX_QUANTITY:
        raise HTTPException(
            400,
            f"A quantidade deve ficar entre 1 e {MAX_QUANTITY}. Para tirar a carta, use remover.",
        )
    card.quantity = body.quantity
    session.add(card)
    session.commit()
    return {"ok": True, "quantity": card.quantity}


@router.delete("/{card_id}")
def delete_card(card_id: int, session: Session = Depends(get_session)):
    card = get_or_404(session, Card, card_id)
    for slot in session.exec(select(Showcase).where(Showcase.card_id == card_id)).all():
        session.delete(slot)  # tira a carta da vitrine também
    session.delete(card)
    session.commit()
    return {"ok": True}
