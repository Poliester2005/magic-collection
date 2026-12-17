"""Sugestões de decks Commander baseadas na coleção e no Archidekt."""

import asyncio
import json
import httpx
from fastapi import APIRouter, HTTPException

from config import ARCHIDEKT_API, HTTP_HEADERS, SSL_CTX
from db import catalog_required, query

router = APIRouter(prefix="/decks", tags=["decks"])

MIN_COVERAGE = 0.8
TOP_PER_COMMANDER = 10
BASIC_LANDS = {
    "plains", "island", "swamp", "mountain", "forest", "wastes",
    "snow-covered plains", "snow-covered island", "snow-covered swamp",
    "snow-covered mountain", "snow-covered forest",
}


def _key(name: str) -> str:
    return " ".join(name.lower().split())


def _collection() -> tuple[list[str], dict[str, int]]:
    with catalog_required():
        rows = query(
            "SELECT c.name, c.quantity, k.type_line, k.legalities "
            "FROM card c LEFT JOIN catalog k ON k.id = c.scryfall_id"
        )
    owned: dict[str, int] = {}
    commanders: list[str] = []
    seen = set()
    for row in rows:
        name = row["name"]
        key = _key(name)
        owned[key] = owned.get(key, 0) + row["quantity"]
        legalities = json.loads(row["legalities"] or "{}") if row["legalities"] else {}
        if (
            name not in seen
            and "Legendary" in (row["type_line"] or "")
            and "Creature" in (row["type_line"] or "")
            and legalities.get("commander") == "legal"
        ):
            seen.add(name)
            commanders.append(name)
    return commanders, owned


async def _archidekt_search(client: httpx.AsyncClient, commander: str) -> tuple[dict, ...]:
    params = {
        "deckFormat": 3,
        "commanderName": commander,
        "orderBy": "viewCount",
        "ascending": "false",
        "size": TOP_PER_COMMANDER,
    }
    response = await client.get(f"{ARCHIDEKT_API}/decks/v3/", params=params)
    response.raise_for_status()
    return tuple(response.json().get("results", []))


async def _deck_details(client: httpx.AsyncClient, deck: dict) -> dict:
    response = await client.get(f"{ARCHIDEKT_API}/decks/{deck['id']}/")
    response.raise_for_status()
    return response.json()


def _match(deck: dict, owned: dict[str, int], commander: str) -> dict | None:
    cards: dict[str, dict] = {}
    for item in deck.get("cards", []):
        card = item.get("card", {})
        oracle = card.get("oracleCard") or {}
        name = oracle.get("name") or card.get("displayName")
        if not name or not item.get("quantity"):
            continue
        entry = cards.setdefault(_key(name), {"name": name, "quantity": 0})
        entry["quantity"] += item["quantity"]

    required = sum(c["quantity"] for c in cards.values())
    if required < 100:
        return None
    missing = []
    deck_cards = []
    covered = 0
    for card in cards.values():
        available = 999 if _key(card["name"]) in BASIC_LANDS else owned.get(_key(card["name"]), 0)
        used = min(card["quantity"], available)
        covered += used
        deck_cards.append({
            "name": card["name"],
            "quantity": card["quantity"],
            "owned": used,
            "missing": card["quantity"] - used,
        })
        if used < card["quantity"]:
            missing.append({"name": card["name"], "quantity": card["quantity"] - used})
    coverage = round(covered / required, 3)
    if coverage < MIN_COVERAGE:
        return None
    return {
        "id": deck["id"],
        "name": deck.get("name") or "Deck sem nome",
        "commander": commander,
        "views": deck.get("viewCount", 0),
        "coverage": coverage,
        "cards": sorted(deck_cards, key=lambda c: c["name"].lower()),
        "missing": sorted(missing, key=lambda c: c["name"].lower()),
        "url": f"https://archidekt.com/decks/{deck['id']}",
    }


@router.get("")
async def find_decks():
    try:
        commanders, owned = _collection()
        async with httpx.AsyncClient(headers=HTTP_HEADERS, verify=SSL_CTX, timeout=20) as client:
            searches = await asyncio.gather(
                *(_archidekt_search(client, commander) for commander in commanders),
                return_exceptions=True,
            )
            candidates = [
                (commander, deck)
                for commander, found in zip(commanders, searches)
                if not isinstance(found, Exception)
                for deck in found
            ]
            details = await asyncio.gather(
                *(_deck_details(client, deck) for _, deck in candidates),
                return_exceptions=True,
            )
        results = []
        for (commander, summary), detail in zip(candidates, details):
            if isinstance(detail, Exception):
                continue
            match = _match(detail, owned, commander)
            if match:
                results.append(match)
        return sorted(results, key=lambda d: (-d["coverage"], -d["views"]))
    except (httpx.HTTPError, json.JSONDecodeError) as error:
        raise HTTPException(502, f"Não foi possível consultar o Archidekt: {error}") from error
