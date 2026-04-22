"""Tests for /api/equipment endpoints"""


def test_list_items_empty(client):
    resp = client.get("/api/equipment/items/")
    assert resp.status_code == 200
    assert resp.json() == []


def test_create_item(client, prereqs):
    resp = client.post(
        "/api/equipment/items/",
        json={
            "type_id": prereqs["equipment_type_id"],
            "equipment_status_id": prereqs["equipment_status_id"],
            "asset_no": "ASSET-001",
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["asset_no"] == "ASSET-001"
    assert "item_id" in body


def test_get_item(client, prereqs):
    item_id = client.post(
        "/api/equipment/items/",
        json={"type_id": prereqs["equipment_type_id"], "equipment_status_id": prereqs["equipment_status_id"]},
    ).json()["item_id"]

    resp = client.get(f"/api/equipment/items/{item_id}")
    assert resp.status_code == 200
    assert resp.json()["item_id"] == item_id


def test_get_item_not_found(client):
    resp = client.get("/api/equipment/items/999")
    assert resp.status_code == 404


def test_update_item(client, prereqs):
    item_id = client.post(
        "/api/equipment/items/",
        json={"type_id": prereqs["equipment_type_id"], "equipment_status_id": prereqs["equipment_status_id"]},
    ).json()["item_id"]

    resp = client.put(f"/api/equipment/items/{item_id}", json={"note": "動作確認済み"})
    assert resp.status_code == 200
    assert resp.json()["note"] == "動作確認済み"


def test_update_item_not_found(client):
    resp = client.put("/api/equipment/items/999", json={"note": "テスト"})
    assert resp.status_code == 404


def test_delete_item(client, prereqs):
    item_id = client.post(
        "/api/equipment/items/",
        json={"type_id": prereqs["equipment_type_id"], "equipment_status_id": prereqs["equipment_status_id"]},
    ).json()["item_id"]

    resp = client.delete(f"/api/equipment/items/{item_id}")
    assert resp.status_code == 200
    assert resp.json()["status"] == "success"
    assert client.get(f"/api/equipment/items/{item_id}").status_code == 404


def test_delete_item_not_found(client):
    resp = client.delete("/api/equipment/items/999")
    assert resp.status_code == 404
