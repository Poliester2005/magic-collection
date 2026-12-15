"""Fixtures: banco temporário com um catálogo pequeno de exemplo."""

import os
import sqlite3
import sys
import tempfile
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))

# precisa vir antes de importar o app: o banco é definido na importação de `config`
_tmp = tempfile.TemporaryDirectory()
os.environ["MAGIC_DB"] = str(Path(_tmp.name) / "cards.db")

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

import import_catalog  # noqa: E402
from config import DB_PATH  # noqa: E402
from main import app  # noqa: E402

DATA = Path(__file__).parent / "data"


@pytest.fixture(scope="session")
def client():
    import_catalog.run(DATA / "catalog.jsonl")
    with TestClient(app) as c:
        yield c


@pytest.fixture(autouse=True)
def clean_collection(client):
    yield
    conn = sqlite3.connect(DB_PATH)
    for table in ("showcase", "card", "pricesnapshot"):
        conn.execute(f"DELETE FROM {table}")
    conn.commit()
    conn.close()


def add(client, scryfall_id, name="Lightning Bolt", foil=False, quantity=1):
    body = {
        "scryfall_id": scryfall_id,
        "name": name,
        "set_code": "m10",
        "collector_number": "146",
        "foil": foil,
        "quantity": quantity,
    }
    return client.post("/cards", json=body).json()
