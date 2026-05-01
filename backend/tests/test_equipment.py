"""Tests for /api/equipment endpoints"""


# ============================================================================
# Equipment Types
# ============================================================================

def test_list_types_empty(client):
    resp = client.get("/api/equipment/types/")
    assert resp.status_code == 200
    assert resp.json() == []


def test_create_type(client):
    resp = client.post(
        "/api/equipment/types/",
        json={"type_name": "カメラ", "maker": "Sony", "model": "Alpha 7 IV"},
    )
    assert resp.status_code == 201
    body = resp.json()
    assert body["type_name"] == "カメラ"
    assert body["maker"] == "Sony"
    assert "type_id" in body


def test_get_type(client):
    type_id = client.post(
        "/api/equipment/types/", json={"type_name": "レンズ"}
    ).json()["type_id"]

    resp = client.get(f"/api/equipment/types/{type_id}")
    assert resp.status_code == 200
    assert resp.json()["type_name"] == "レンズ"


def test_get_type_not_found(client):
    resp = client.get("/api/equipment/types/999")
    assert resp.status_code == 404


def test_update_type(client):
    type_id = client.post(
        "/api/equipment/types/", json={"type_name": "三脚"}
    ).json()["type_id"]

    resp = client.put(f"/api/equipment/types/{type_id}", json={"spec": "最大耐荷重 5kg"})
    assert resp.status_code == 200
    assert resp.json()["spec"] == "最大耐荷重 5kg"
    assert resp.json()["type_name"] == "三脚"


def test_update_type_not_found(client):
    resp = client.put("/api/equipment/types/999", json={"type_name": "存在しない"})
    assert resp.status_code == 404


def test_delete_type(client):
    type_id = client.post(
        "/api/equipment/types/", json={"type_name": "削除対象"}
    ).json()["type_id"]

    resp = client.delete(f"/api/equipment/types/{type_id}")
    assert resp.status_code == 200
    assert resp.json()["status"] == "success"
    assert client.get(f"/api/equipment/types/{type_id}").status_code == 404


def test_delete_type_not_found(client):
    resp = client.delete("/api/equipment/types/999")
    assert resp.status_code == 404


def test_delete_type_rejected_when_items_exist(client, prereqs):
    """機材が紐づいている種類は削除できない（409）"""
    resp = client.delete(f"/api/equipment/types/{prereqs['equipment_type_id']}")
    assert resp.status_code == 409


# ============================================================================
# Equipment Items
# ============================================================================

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
