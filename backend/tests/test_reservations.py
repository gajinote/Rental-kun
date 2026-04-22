"""Tests for /api/loans/{loan_id}/reservations endpoints"""


def _reservation_payload(prereqs):
    return {
        "item_id": prereqs["item_id"],
        "reserve_status": "provisional",
        "reserved_by_user_id": prereqs["user_id"],
    }


def test_list_reservations_empty(client, prereqs, sample_loan):
    resp = client.get(f"/api/loans/{sample_loan}/reservations")
    assert resp.status_code == 200
    assert resp.json() == []


def test_list_reservations_loan_not_found(client):
    resp = client.get("/api/loans/999/reservations")
    assert resp.status_code == 404


def test_create_reservation(client, prereqs, sample_loan):
    resp = client.post(f"/api/loans/{sample_loan}/reservations", json=_reservation_payload(prereqs))
    assert resp.status_code == 200
    body = resp.json()
    assert body["item_id"] == prereqs["item_id"]
    assert body["reserve_status"] == "provisional"
    assert "reservation_id" in body
    assert "reserved_dt" in body


def test_create_reservation_loan_not_found(client, prereqs):
    resp = client.post("/api/loans/999/reservations", json=_reservation_payload(prereqs))
    assert resp.status_code == 404


def test_create_reservation_item_not_found(client, prereqs, sample_loan):
    payload = _reservation_payload(prereqs)
    payload["item_id"] = 999
    resp = client.post(f"/api/loans/{sample_loan}/reservations", json=payload)
    assert resp.status_code == 404


def test_reservation_conflict(client, prereqs, db):
    """同一 item_id・期間重複で 409 になること"""
    from models import Loan, StatusRequest

    # 期間が重複する2本目の貸出案件を直接 DB に作成
    loan2 = Loan(
        requester_user_id=prereqs["user_id"],
        borrower_party_id=prereqs["party_id"],
        start_dt="2026-05-05T09:00:00",
        end_dt="2026-05-20T18:00:00",
        request_status_id=prereqs["request_status_id"],
    )
    db.add(loan2)
    db.commit()

    # 1本目の貸出に仮押さえ作成
    loan1_resp = client.post(
        "/api/loans/",
        json={
            "requester_user_id": prereqs["user_id"],
            "borrower_party_id": prereqs["party_id"],
            "start_dt": "2026-05-01T09:00:00",
            "end_dt": "2026-05-10T18:00:00",
            "request_status_id": prereqs["request_status_id"],
        },
    )
    loan1_id = loan1_resp.json()["loan_id"]
    client.post(f"/api/loans/{loan1_id}/reservations", json=_reservation_payload(prereqs))

    # 2本目の貸出で同じ item_id を仮押さえ → 409
    resp = client.post(
        f"/api/loans/{loan2.loan_id}/reservations",
        json=_reservation_payload(prereqs),
    )
    assert resp.status_code == 409


def test_get_reservation(client, prereqs, sample_loan):
    res_id = client.post(
        f"/api/loans/{sample_loan}/reservations", json=_reservation_payload(prereqs)
    ).json()["reservation_id"]

    resp = client.get(f"/api/loans/{sample_loan}/reservations/{res_id}")
    assert resp.status_code == 200
    assert resp.json()["reservation_id"] == res_id


def test_get_reservation_not_found(client, prereqs, sample_loan):
    resp = client.get(f"/api/loans/{sample_loan}/reservations/999")
    assert resp.status_code == 404


def test_update_reservation(client, prereqs, sample_loan):
    res_id = client.post(
        f"/api/loans/{sample_loan}/reservations", json=_reservation_payload(prereqs)
    ).json()["reservation_id"]

    resp = client.put(
        f"/api/loans/{sample_loan}/reservations/{res_id}",
        json={"reserve_status": "confirmed"},
    )
    assert resp.status_code == 200
    assert resp.json()["reserve_status"] == "confirmed"


def test_delete_reservation_logical(client, prereqs, sample_loan):
    """DELETE は論理削除（status → cancelled）"""
    res_id = client.post(
        f"/api/loans/{sample_loan}/reservations", json=_reservation_payload(prereqs)
    ).json()["reservation_id"]

    resp = client.delete(f"/api/loans/{sample_loan}/reservations/{res_id}")
    assert resp.status_code == 200

    # status が cancelled になっていること（レコードは残る）
    body = client.get(f"/api/loans/{sample_loan}/reservations/{res_id}").json()
    assert body["reserve_status"] == "cancelled"
