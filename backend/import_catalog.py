"""Importa o catálogo do Scryfall (Default Cards, .jsonl ou .json) para o SQLite.

Uso (na pasta backend, onde está o cards.db):
    venv\\Scripts\\python.exe import_catalog.py [caminho-do-arquivo]

Sem argumento, usa o arquivo default-cards* da pasta atual.
Pode rodar de novo quando quiser atualizar cartas e preços.
"""

import glob
import json
import sqlite3
import sys

from config import DB_PATH

SKIP_LAYOUTS = {"art_series", "emblem", "token", "double_faced_token"}

SCHEMA = """
CREATE TABLE IF NOT EXISTS catalog (
    id TEXT PRIMARY KEY, oracle_id TEXT, name TEXT NOT NULL,
    set_code TEXT, set_name TEXT, collector_number TEXT, lang TEXT,
    released_at TEXT, rarity TEXT, mana_cost TEXT, cmc REAL, type_line TEXT,
    colors TEXT, color_identity TEXT, produced_mana TEXT, oracle_text TEXT,
    image_small TEXT, image_normal TEXT,
    has_foil INTEGER, has_nonfoil INTEGER, digital INTEGER,
    price_usd REAL, price_usd_foil REAL, price_eur REAL, legalities TEXT
);
CREATE INDEX IF NOT EXISTS idx_catalog_name ON catalog(name COLLATE NOCASE);
CREATE INDEX IF NOT EXISTS idx_catalog_set ON catalog(set_code, collector_number);
CREATE INDEX IF NOT EXISTS idx_catalog_oracle ON catalog(oracle_id);
"""
N_COLUMNS = 25  # deve bater com SCHEMA e com to_row()
BATCH_SIZE = 5000
INSERT = "INSERT OR REPLACE INTO catalog VALUES (" + ",".join("?" * N_COLUMNS) + ")"


def read_cards(path):
    """Lê uma carta por linha. Serve para .jsonl e para o .json em array do Scryfall."""
    with open(path, encoding="utf-8") as f:
        for line in f:
            line = line.strip().rstrip(",")
            if line in ("", "[", "]"):
                continue
            yield json.loads(line)


def num(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


def to_row(c):
    faces = c.get("card_faces") or []
    f0 = faces[0] if faces else {}
    uris = c.get("image_uris") or f0.get("image_uris") or {}
    prices = c.get("prices") or {}
    text = c.get("oracle_text") or "\n//\n".join(f.get("oracle_text", "") for f in faces)
    return (
        c["id"],
        c.get("oracle_id") or f0.get("oracle_id"),
        c["name"],
        c["set"],
        c.get("set_name", ""),
        c["collector_number"],
        c.get("lang", "en"),
        c.get("released_at"),
        c.get("rarity"),
        c.get("mana_cost") or f0.get("mana_cost") or "",
        c.get("cmc") or 0,
        c.get("type_line") or f0.get("type_line") or "",
        json.dumps(c.get("colors") or f0.get("colors") or []),
        json.dumps(c.get("color_identity") or []),
        json.dumps(c.get("produced_mana") or []),
        text,
        uris.get("small"),
        uris.get("normal"),
        int(c.get("foil", False)),
        int(c.get("nonfoil", True)),
        int(c.get("digital", False)),
        num(prices.get("usd")),
        num(prices.get("usd_foil")),
        num(prices.get("eur")),
        json.dumps(c.get("legalities") or {}),
    )


def run(path, db_path=DB_PATH):
    """Importa o arquivo do Scryfall para a tabela `catalog`. Devolve quantas cartas entraram."""
    conn = sqlite3.connect(db_path)
    conn.executescript(SCHEMA)

    batch, total = [], 0
    for card in read_cards(path):
        if card.get("layout") in SKIP_LAYOUTS:
            continue
        batch.append(to_row(card))
        if len(batch) >= BATCH_SIZE:
            conn.executemany(INSERT, batch)
            total += len(batch)
            batch = []
            print(f"{total} cartas...", end="\r")
    if batch:
        conn.executemany(INSERT, batch)
        total += len(batch)
    conn.commit()
    conn.close()
    return total


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else None
    if not path:
        found = sorted(glob.glob("default-cards*"))
        if not found:
            sys.exit(
                "Não achei default-cards* nesta pasta. Passe o caminho: import_catalog.py <arquivo>"
            )
        path = found[-1]

    print("Lendo", path)
    total = run(path)
    print(f"\nPronto: {total} cartas importadas em {DB_PATH.name}.")


if __name__ == "__main__":
    main()
