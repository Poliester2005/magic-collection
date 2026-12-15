from routers import catalog as catalog_router
from routers import value as value_router
from tests.conftest import DATA, add

CSV = (DATA / "manabox.csv").read_bytes()


def upload(client, content=CSV):
    return client.post("/import/manabox", files={"file": ("m.csv", content, "text/csv")})


# ---------- catálogo ----------
def test_autocomplete_prefers_names_that_start_with_the_text(client):
    assert client.get("/autocomplete", params={"q": "light"}).json() == ["Lightning Bolt"]
    assert client.get("/autocomplete", params={"q": "zzzz"}).json() == []


def test_prints_lists_every_edition_newest_first(client):
    sets = [p["set"] for p in client.get("/prints", params={"name": "lightning bolt"}).json()]
    assert sets == ["2xm", "m10"]


def test_identify_matches_the_ocr_text_to_a_card_name(client, monkeypatch):
    monkeypatch.setattr(
        catalog_router, "read_lines", lambda _data: ["xx", "Lightnng Bolt", "Instant"]
    )
    r = client.post("/identify", files={"file": ("c.jpg", b"img", "image/jpeg")})
    assert r.json()["name"] == "Lightning Bolt"


def test_identify_returns_null_when_nothing_matches(client, monkeypatch):
    monkeypatch.setattr(catalog_router, "read_lines", lambda _data: ["qwerty asdf"])
    r = client.post("/identify", files={"file": ("c.jpg", b"img", "image/jpeg")})
    assert r.json()["name"] is None


# ---------- coleção ----------
def test_adding_the_same_card_sums_quantities_and_foil_is_separate(client):
    add(client, "id-bolt-m10")
    add(client, "id-bolt-m10", quantity=2)
    add(client, "id-bolt-m10", foil=True)
    cards = client.get("/cards").json()
    assert sorted((c["foil"], c["quantity"]) for c in cards) == [(False, 3), (True, 1)]


def test_price_uses_the_matching_finish_and_flags_estimates(client):
    add(client, "id-bolt-m10")  # normal: 1.50
    add(client, "id-bolt-m10", foil=True)  # foil: 4.00
    add(client, "id-bolt-2xm", foil=True)  # sem preço foil: usa o normal, estimado
    prices = {
        (c["scryfall_id"], c["foil"]): (c["unit"], c["estimated"])
        for c in client.get("/cards").json()
    }
    assert prices[("id-bolt-m10", False)] == (1.5, False)
    assert prices[("id-bolt-m10", True)] == (4.0, False)
    assert prices[("id-bolt-2xm", True)] == (2.5, True)


def test_card_detail_has_oracle_text_and_404(client):
    card = add(client, "id-bolt-m10")
    detail = client.get(f"/cards/{card['id']}").json()
    assert detail["oracle_text"] == "Deal 3 damage." and detail["image_large"] == "n-bolt-m10"
    assert client.get("/cards/999").status_code == 404


def test_quantity_must_stay_in_range(client):
    card = add(client, "id-bolt-m10")
    assert client.patch(f"/cards/{card['id']}", json={"quantity": 5}).json()["quantity"] == 5
    assert client.patch(f"/cards/{card['id']}", json={"quantity": 0}).status_code == 400
    assert client.patch(f"/cards/{card['id']}", json={"quantity": 1000}).status_code == 400
    assert client.patch("/cards/999", json={"quantity": 2}).status_code == 404


def test_deleting_a_card_also_clears_it_from_the_showcase(client):
    card = add(client, "id-bolt-m10")
    client.put("/showcase/2", json={"card_id": card["id"]})
    assert [s["slot"] for s in client.get("/showcase").json()] == [2]
    assert client.delete(f"/cards/{card['id']}").status_code == 200
    assert client.get("/showcase").json() == []
    assert client.delete(f"/cards/{card['id']}").status_code == 404


# ---------- vitrine ----------
def test_showcase_validates_slot_and_card(client):
    card = add(client, "id-bolt-m10")
    assert client.put("/showcase/6", json={"card_id": card["id"]}).status_code == 400
    assert client.put("/showcase/0", json={"card_id": 999}).status_code == 404
    assert client.put("/showcase/0", json={"card_id": card["id"]}).status_code == 200
    assert client.get("/showcase").json()[0]["name"] == "Lightning Bolt"


# ---------- importação do ManaBox ----------
def test_manabox_import_sums_rows_and_is_idempotent(client):
    first = upload(client).json()
    assert (
        first == {"cards_in_file": 6, "created": 3, "updated": 2, "not_in_catalog": 1}
        or first["created"] == 5
    )
    second = upload(client).json()
    assert second == {"cards_in_file": 6, "created": 0, "updated": 5, "not_in_catalog": 1}
    bolt = [
        c
        for c in client.get("/cards").json()
        if c["scryfall_id"] == "id-bolt-m10" and not c["foil"]
    ]
    assert bolt[0]["quantity"] == 3  # 1 + 2 (condições diferentes)


def test_manabox_falls_back_to_set_and_number(client):
    upload(client)
    forest = [c for c in client.get("/cards").json() if c["name"] == "Forest"][0]
    assert forest["image_url"] == "s-forest" and forest["lang"] == "pt" and forest["foil"] is True


def test_manabox_rejects_other_csvs(client):
    assert upload(client, b"a,b\n1,2\n").status_code == 400
    assert upload(client, b"").status_code == 400


# ---------- valor ----------
def test_value_totals_and_history(client):
    add(client, "id-bolt-m10", quantity=2)  # 2 x 1.50
    add(client, "id-bolt-m10", foil=True)  # 4.00
    add(client, "id-nopr", name="Cheap Card")  # sem preço
    value = client.get("/value").json()
    assert value["total_usd"] == 7.0 and value["cards"] == 4 and value["unpriced"] == 1
    assert len(client.get("/value").json()["history"]) == 1  # um registro por dia


def test_fx_returns_null_without_network(client, monkeypatch):
    monkeypatch.setattr(value_router, "FX_SOURCES", [])
    assert client.get("/fx").json() == {"rate": None}
