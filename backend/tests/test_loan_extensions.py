"""Tests for /api/loans/{loan_id}/extensions endpoints"""


def _extension_payload(prereqs):
    return {
        "requested_end_dt": "2026-05-20T18:00:00",
        "reason": "納期延長のため",
        "status": "申請中",
        "requested_by_user_id": prereqs["user_id"],
    }


def test_list_extensions_empty(client, prereqs, sample_loan):
    resp = client.get(f"/api/loans/{sample_loan}/extensions")
    assert resp.status_code == 200
    assert resp.json() == []


def test_list_extensions_loan_not_found(client):
    resp = client.get("/api/loans/999/extensions")
    assert resp.status_code == 404


def test_create_extension(client, prereqs, sample_loan):
    resp = client.post(f"/api/loans/{sample_loan}/extensions", json=_extension_payload(prereqs))
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "申請中"
    assert body["requested_by_user_id"] == prereqs["user_id"]
    assert "requested_dt" in body  # サーバー自動生成
    assert body["approved_dt"] is None


def test_create_extension_loan_not_found(client, prereqs):
    resp = client.post("/api/loans/999/extensions", json=_extension_payload(prereqs))
    assert resp.status_code == 404


def test_get_extension(client, prereqs, sample_loan):
    ext_id = client.post(
        f"/api/loans/{sample_loan}/extensions", json=_extension_payload(prereqs)
    ).json()["extension_id"]

    resp = client.get(f"/api/loans/{sample_loan}/extensions/{ext_id}")
    assert resp.status_code == 200
    assert resp.json()["extension_id"] == ext_id


def test_get_extension_not_found(client, prereqs, sample_loan):
    resp = client.get(f"/api/loans/{sample_loan}/extensions/999")
    assert resp.status_code == 404


def test_approve_extension(client, prereqs, sample_loan):
    """承認時に approved_dt が自動生成されること"""
    ext_id = client.post(
        f"/api/loans/{sample_loan}/extensions", json=_extension_payload(prereqs)
    ).json()["extension_id"]

    resp = client.put(
        f"/api/loans/{sample_loan}/extensions/{ext_id}",
        json={"status": "承認", "approved_by_user_id": prereqs["user_id"]},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "承認"
    assert body["approved_by_user_id"] == prereqs["user_id"]
    assert body["approved_dt"] is not None  # サーバー自動生成


def test_reject_extension(client, prereqs, sample_loan):
    """却下時は approved_dt が生成されないこと"""
    ext_id = client.post(
        f"/api/loans/{sample_loan}/extensions", json=_extension_payload(prereqs)
    ).json()["extension_id"]

    resp = client.put(
        f"/api/loans/{sample_loan}/extensions/{ext_id}",
        json={"status": "却下"},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "却下"
    assert body["approved_dt"] is None


def test_delete_extension_logical(client, prereqs, sample_loan):
    """DELETE は論理削除（status → 取消）"""
    ext_id = client.post(
        f"/api/loans/{sample_loan}/extensions", json=_extension_payload(prereqs)
    ).json()["extension_id"]

    resp = client.delete(f"/api/loans/{sample_loan}/extensions/{ext_id}")
    assert resp.status_code == 200

    body = client.get(f"/api/loans/{sample_loan}/extensions/{ext_id}").json()
    assert body["status"] == "取消"
