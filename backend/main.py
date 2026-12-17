"""Backend da coleção de Magic (FastAPI).

Rodar:  python -m uvicorn main:app --reload --host 0.0.0.0
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import CORS_ORIGIN_REGEX
from db import init_db
from routers import cards, catalog, decks, importer, showcase, value


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(title="Magic Collection", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=CORS_ORIGIN_REGEX,
    allow_methods=["*"],
    allow_headers=["*"],
)

for module in (catalog, cards, decks, importer, showcase, value):
    app.include_router(module.router)
