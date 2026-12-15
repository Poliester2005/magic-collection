"""Banco de dados: modelos, sessão e acesso SQL direto ao catálogo."""

import sqlite3
from contextlib import contextmanager

from fastapi import HTTPException
from sqlmodel import Field, Session, SQLModel, create_engine

from config import DB_PATH, DB_URL

engine = create_engine(DB_URL, connect_args={"check_same_thread": False})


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


class Showcase(SQLModel, table=True):
    slot: int = Field(primary_key=True)
    card_id: int


class PriceSnapshot(SQLModel, table=True):
    day: str = Field(primary_key=True)
    total_usd: float
    cards: int
    uniques: int


def init_db() -> None:
    SQLModel.metadata.create_all(engine)


def get_session():
    with Session(engine) as session:
        yield session


def get_or_404(session: Session, model, pk, message: str = "Carta não encontrada"):
    obj = session.get(model, pk)
    if obj is None:
        raise HTTPException(404, message)
    return obj


@contextmanager
def raw_connection():
    """Conexão sqlite3 direta (a tabela `catalog` não é um modelo SQLModel)."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()


def query(sql: str, params=()) -> list[dict]:
    with raw_connection() as conn:
        return [dict(row) for row in conn.execute(sql, params)]


@contextmanager
def catalog_required():
    """Transforma "tabela catalog não existe" em um erro 400 com instrução."""
    try:
        yield
    except sqlite3.OperationalError as error:
        if "no such table" not in str(error):
            raise
        raise HTTPException(400, "Catálogo não encontrado. Rode import_catalog.py antes.") from None
