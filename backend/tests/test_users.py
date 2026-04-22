"""Tests for /api/users endpoints"""


def test_list_users_empty(client):
    resp = client.get("/api/users/")
    assert resp.status_code == 200
    assert resp.json() == []


def test_create_user(client):
    resp = client.post("/api/users/", json={"display_name": "田中太郎", "role": "general"})
    assert resp.status_code == 200
    body = resp.json()
    assert body["display_name"] == "田中太郎"
    assert body["role"] == "general"
    assert "user_id" in body


def test_list_users_after_create(client):
    client.post("/api/users/", json={"display_name": "田中太郎", "role": "general"})
    resp = client.get("/api/users/")
    assert resp.status_code == 200
    assert len(resp.json()) == 1


def test_get_user(client):
    user_id = client.post("/api/users/", json={"display_name": "田中太郎", "role": "general"}).json()["user_id"]
    resp = client.get(f"/api/users/{user_id}")
    assert resp.status_code == 200
    assert resp.json()["display_name"] == "田中太郎"


def test_get_user_not_found(client):
    resp = client.get("/api/users/999")
    assert resp.status_code == 404


def test_update_user(client):
    user_id = client.post("/api/users/", json={"display_name": "田中太郎", "role": "general"}).json()["user_id"]
    resp = client.put(f"/api/users/{user_id}", json={"display_name": "山田花子", "role": "admin"})
    assert resp.status_code == 200
    body = resp.json()
    assert body["display_name"] == "山田花子"
    assert body["role"] == "admin"


def test_update_user_not_found(client):
    resp = client.put("/api/users/999", json={"display_name": "山田花子"})
    assert resp.status_code == 404


def test_delete_user(client):
    user_id = client.post("/api/users/", json={"display_name": "田中太郎", "role": "general"}).json()["user_id"]
    resp = client.delete(f"/api/users/{user_id}")
    assert resp.status_code == 200
    assert resp.json()["status"] == "success"
    assert client.get(f"/api/users/{user_id}").status_code == 404


def test_delete_user_not_found(client):
    resp = client.delete("/api/users/999")
    assert resp.status_code == 404
