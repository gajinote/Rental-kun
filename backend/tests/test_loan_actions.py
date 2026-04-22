"""Tests for /api/loans/{loan_id}/actions endpoints"""


def _action_payload(prereqs):
    return {
        "action_type": "申請",
        "actor_user_id": prereqs["user_id"],
        "note": "テストアクション",
    }


def test_list_actions_empty(client, prereqs, sample_loan):
    resp = client.get(f"/api/loans/{sample_loan}/actions")
    assert resp.status_code == 200
    assert resp.json() == []


def test_list_actions_loan_not_found(client):
    resp = client.get("/api/loans/999/actions")
    assert resp.status_code == 404


def test_create_action(client, prereqs, sample_loan):
    resp = client.post(f"/api/loans/{sample_loan}/actions", json=_action_payload(prereqs))
    assert resp.status_code == 200
    body = resp.json()
    assert body["action_type"] == "申請"
    assert body["actor_user_id"] == prereqs["user_id"]
    assert "action_dt" in body  # サーバー自動生成
    assert "action_id" in body


def test_create_action_loan_not_found(client, prereqs):
    resp = client.post("/api/loans/999/actions", json=_action_payload(prereqs))
    assert resp.status_code == 404


def test_get_action(client, prereqs, sample_loan):
    action_id = client.post(
        f"/api/loans/{sample_loan}/actions", json=_action_payload(prereqs)
    ).json()["action_id"]

    resp = client.get(f"/api/loans/{sample_loan}/actions/{action_id}")
    assert resp.status_code == 200
    assert resp.json()["action_id"] == action_id


def test_get_action_not_found(client, prereqs, sample_loan):
    resp = client.get(f"/api/loans/{sample_loan}/actions/999")
    assert resp.status_code == 404


def test_actions_append_only(client, prereqs, sample_loan):
    """PUT/DELETE エンドポイントが存在しないこと（405）"""
    action_id = client.post(
        f"/api/loans/{sample_loan}/actions", json=_action_payload(prereqs)
    ).json()["action_id"]

    assert client.put(f"/api/loans/{sample_loan}/actions/{action_id}", json={}).status_code == 405
    assert client.delete(f"/api/loans/{sample_loan}/actions/{action_id}").status_code == 405
