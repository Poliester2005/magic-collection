"""Busca no catálogo local: sugestões, versões de uma carta e identificação por foto."""

from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool
from rapidfuzz import fuzz, process

from db import catalog_required, query
from ocr import read_lines

router = APIRouter(tags=["catálogo"])

MAX_OCR_LINES = 8
MIN_LINE_LENGTH = 3
MATCH_CUTOFF = 85

_names_cache: tuple[int, list[str]] = (-1, [])


def card_names() -> list[str]:
    """Nomes distintos do catálogo. Recarrega sozinho quando o catálogo muda de tamanho."""
    global _names_cache
    with catalog_required():
        total = query("SELECT COUNT(*) AS n FROM catalog")[0]["n"]
        if _names_cache[0] != total:
            rows = query("SELECT DISTINCT name FROM catalog")
            _names_cache = (total, [row["name"] for row in rows])
    return _names_cache[1]


@router.get("/autocomplete")
def autocomplete(q: str):
    with catalog_required():
        rows = query(
            "SELECT name FROM catalog WHERE name LIKE ? GROUP BY name "
            "ORDER BY (name LIKE ?) DESC, length(name) LIMIT 20",
            (f"%{q}%", f"{q}%"),
        )
    return [row["name"] for row in rows]


@router.get("/prints")
def prints(name: str):
    with catalog_required():
        return query(
            'SELECT id, name, set_code AS "set", set_name, collector_number, lang, '
            "image_small AS image, has_foil FROM catalog "
            "WHERE name = ? COLLATE NOCASE ORDER BY released_at DESC",
            (name,),
        )


@router.post("/identify")
async def identify(file: UploadFile = File(...)):
    data = await file.read()
    try:
        lines = (await run_in_threadpool(read_lines, data))[:MAX_OCR_LINES]
    except Exception as error:
        raise HTTPException(400, f"Não consegui ler a imagem: {error}") from error

    names = card_names()
    for line in lines:
        if len(line) < MIN_LINE_LENGTH:
            continue
        hit = process.extractOne(
            line, names, scorer=fuzz.ratio, processor=str.lower, score_cutoff=MATCH_CUTOFF
        )
        if hit:
            return {"name": hit[0], "lines": lines}
    return {"name": None, "lines": lines}
