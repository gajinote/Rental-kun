"""Tests for /api/locations endpoints"""


def test_list_locations_empty(client):
    resp = client.get("/api/locations/")
    assert resp.status_code == 200
    assert resp.json() == []


def test_create_location(client):
    resp = client.post(
        "/api/locations/",
        json={"name": "第1会議室", "kind": "社内", "address": "3F"},
    )
    assert resp.status_code == 201
    body = resp.json()
    assert body["name"] == "第1会議室"
    assert body["kind"] == "社内"
    assert "location_id" in body


def test_create_location_minimal(client):
    resp = client.post("/api/locations/", json={"name": "倉庫"})
    assert resp.status_code == 201
    body = resp.json()
    assert body["name"] == "倉庫"
    assert body["kind"] is None


def test_get_location(client):
    location_id = client.post(
        "/api/locations/", json={"name": "スタジオA"}
    ).json()["location_id"]

    resp = client.get(f"/api/locations/{location_id}")
    assert resp.status_code == 200
    assert resp.json()["name"] == "スタジオA"


def test_get_location_not_found(client):
    resp = client.get("/api/locations/999")
    assert resp.status_code == 404


def test_update_location(client):
    location_id = client.post(
        "/api/locations/", json={"name": "旧社屋"}
    ).json()["location_id"]

    resp = client.put(f"/api/locations/{location_id}", json={"name": "新社屋", "kind": "社内"})
    assert resp.status_code == 200
    body = resp.json()
    assert body["name"] == "新社屋"
    assert body["kind"] == "社内"


def test_update_location_not_found(client):
    resp = client.put("/api/locations/999", json={"name": "存在しない"})
    assert resp.status_code == 404


def test_delete_location(client):
    location_id = client.post(
        "/api/locations/", json={"name": "削除対象"}
    ).json()["location_id"]

    resp = client.delete(f"/api/locations/{location_id}")
    assert resp.status_code == 200
    assert resp.json()["status"] == "success"
    assert client.get(f"/api/locations/{location_id}").status_code == 404


def test_delete_location_not_found(client):
    resp = client.delete("/api/locations/999")
    assert resp.status_code == 404


def test_delete_location_rejected_when_used_as_home_location(client, prereqs):
    """機材の保管場所として使用中の場所は削除できない（409）"""
    location_id = client.post(
        "/api/locations/", json={"name": "機材保管室"}
    ).json()["location_id"]

    client.put(
        f"/api/equipment/items/{prereqs['item_id']}",
        json={"home_location_id": location_id},
    )

    resp = client.delete(f"/api/locations/{location_id}")
    assert resp.status_code == 409


def test_delete_location_rejected_when_used_as_pickup_location(client, prereqs):
    """貸出の受渡場所として使用中の場所は削除できない（409）"""
    location_id = client.post(
        "/api/locations/", json={"name": "受渡場所"}
    ).json()["location_id"]

    client.post(
        "/api/loans/",
        json={
            "requester_user_id": prereqs["user_id"],
            "borrower_party_id": prereqs["party_id"],
            "start_dt": "2026-05-01T09:00:00",
            "end_dt": "2026-05-10T18:00:00",
            "request_status_id": prereqs["request_status_id"],
            "pickup_location_id": location_id,
        },
    )

    resp = client.delete(f"/api/locations/{location_id}")
    assert resp.status_code == 409


def test_delete_location_rejected_when_used_as_return_location(client, prereqs):
    """貸出の返却場所として使用中の場所は削除できない（409）"""
    location_id = client.post(
        "/api/locations/", json={"name": "返却場所"}
    ).json()["location_id"]

    client.post(
        "/api/loans/",
        json={
            "requester_user_id": prereqs["user_id"],
            "borrower_party_id": prereqs["party_id"],
            "start_dt": "2026-05-01T09:00:00",
            "end_dt": "2026-05-10T18:00:00",
            "request_status_id": prereqs["request_status_id"],
            "return_location_id": location_id,
        },
    )

    resp = client.delete(f"/api/locations/{location_id}")
    assert resp.status_code == 409
