"""Tests for /api/parties endpoints"""


def test_list_parties_empty(client):
    resp = client.get("/api/parties/")
    assert resp.status_code == 200
    assert resp.json() == []


def test_create_party(client):
    resp = client.post("/api/parties/", json={"party_type": "person", "name": "山田花子"})
    assert resp.status_code == 200
    body = resp.json()
    assert body["name"] == "山田花子"
    assert body["party_type"] == "person"
    assert "party_id" in body


def test_get_party(client):
    party_id = client.post("/api/parties/", json={"party_type": "org", "name": "テスト株式会社"}).json()["party_id"]
    resp = client.get(f"/api/parties/{party_id}")
    assert resp.status_code == 200
    assert resp.json()["name"] == "テスト株式会社"


def test_get_party_not_found(client):
    resp = client.get("/api/parties/999")
    assert resp.status_code == 404


def test_update_party(client):
    party_id = client.post("/api/parties/", json={"party_type": "person", "name": "山田花子"}).json()["party_id"]
    resp = client.put(f"/api/parties/{party_id}", json={"name": "山田太郎", "email": "taro@example.com"})
    assert resp.status_code == 200
    body = resp.json()
    assert body["name"] == "山田太郎"
    assert body["email"] == "taro@example.com"


def test_update_party_not_found(client):
    resp = client.put("/api/parties/999", json={"name": "山田太郎"})
    assert resp.status_code == 404


def test_delete_party(client):
    party_id = client.post("/api/parties/", json={"party_type": "person", "name": "山田花子"}).json()["party_id"]
    resp = client.delete(f"/api/parties/{party_id}")
    assert resp.status_code == 200
    assert resp.json()["status"] == "success"
    assert client.get(f"/api/parties/{party_id}").status_code == 404


def test_delete_party_not_found(client):
    resp = client.delete("/api/parties/999")
    assert resp.status_code == 404
