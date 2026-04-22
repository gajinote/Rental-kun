"""Tests for /api/loans endpoints"""


def _loan_payload(prereqs):
    return {
        "requester_user_id": prereqs["user_id"],
        "borrower_party_id": prereqs["party_id"],
        "start_dt": "2026-05-01T09:00:00",
        "end_dt": "2026-05-10T18:00:00",
        "request_status_id": prereqs["request_status_id"],
    }


def test_list_loans_empty(client, prereqs):
    resp = client.get("/api/loans/")
    assert resp.status_code == 200
    assert resp.json() == []


def test_create_loan(client, prereqs):
    resp = client.post("/api/loans/", json=_loan_payload(prereqs))
    assert resp.status_code == 200
    body = resp.json()
    assert body["start_dt"] == "2026-05-01T09:00:00"
    assert "loan_id" in body


def test_get_loan(client, prereqs):
    loan_id = client.post("/api/loans/", json=_loan_payload(prereqs)).json()["loan_id"]
    resp = client.get(f"/api/loans/{loan_id}")
    assert resp.status_code == 200
    assert resp.json()["loan_id"] == loan_id


def test_get_loan_not_found(client):
    resp = client.get("/api/loans/999")
    assert resp.status_code == 404


def test_update_loan(client, prereqs):
    loan_id = client.post("/api/loans/", json=_loan_payload(prereqs)).json()["loan_id"]
    resp = client.put(f"/api/loans/{loan_id}", json={"purpose": "展示会用", "end_dt": "2026-05-15T18:00:00"})
    assert resp.status_code == 200
    body = resp.json()
    assert body["purpose"] == "展示会用"
    assert body["end_dt"] == "2026-05-15T18:00:00"


def test_update_loan_not_found(client):
    resp = client.put("/api/loans/999", json={"purpose": "テスト"})
    assert resp.status_code == 404


def test_delete_loan(client, prereqs):
    loan_id = client.post("/api/loans/", json=_loan_payload(prereqs)).json()["loan_id"]
    resp = client.delete(f"/api/loans/{loan_id}")
    assert resp.status_code == 200
    assert resp.json()["status"] == "success"
    assert client.get(f"/api/loans/{loan_id}").status_code == 404


def test_delete_loan_not_found(client):
    resp = client.delete("/api/loans/999")
    assert resp.status_code == 404
