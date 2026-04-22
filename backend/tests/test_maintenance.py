"""Tests for /api/maintenance endpoints"""


def _ticket_payload(prereqs):
    return {
        "item_id": prereqs["item_id"],
        "ticket_type": "修理",
        "status": "対応中",
        "description": "電源が入らない",
        "opened_by_user_id": prereqs["user_id"],
    }


def _block_payload(prereqs):
    return {
        "item_id": prereqs["item_id"],
        "start_dt": "2026-05-01T00:00:00",
        "end_dt": "2026-05-07T23:59:59",
        "reason": "修理期間",
    }


# ============================================================================
# Maintenance Tickets
# ============================================================================


def test_list_tickets_empty(client, prereqs):
    resp = client.get("/api/maintenance/tickets")
    assert resp.status_code == 200
    assert resp.json() == []


def test_create_ticket(client, prereqs):
    resp = client.post("/api/maintenance/tickets", json=_ticket_payload(prereqs))
    assert resp.status_code == 201
    body = resp.json()
    assert body["ticket_type"] == "修理"
    assert body["status"] == "対応中"
    assert "ticket_id" in body


def test_list_tickets_filtered_by_item(client, prereqs):
    client.post("/api/maintenance/tickets", json=_ticket_payload(prereqs))
    resp = client.get(f"/api/maintenance/tickets?item_id={prereqs['item_id']}")
    assert resp.status_code == 200
    assert len(resp.json()) == 1

    resp_none = client.get("/api/maintenance/tickets?item_id=999")
    assert resp_none.json() == []


def test_get_ticket(client, prereqs):
    ticket_id = client.post("/api/maintenance/tickets", json=_ticket_payload(prereqs)).json()["ticket_id"]
    resp = client.get(f"/api/maintenance/tickets/{ticket_id}")
    assert resp.status_code == 200
    assert resp.json()["ticket_id"] == ticket_id


def test_get_ticket_not_found(client, prereqs):
    resp = client.get("/api/maintenance/tickets/999")
    assert resp.status_code == 404


def test_update_ticket(client, prereqs):
    ticket_id = client.post("/api/maintenance/tickets", json=_ticket_payload(prereqs)).json()["ticket_id"]
    resp = client.put(
        f"/api/maintenance/tickets/{ticket_id}",
        json={"status": "完了", "result_note": "部品交換で修理完了"},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "完了"
    assert body["result_note"] == "部品交換で修理完了"


def test_update_ticket_not_found(client, prereqs):
    resp = client.put("/api/maintenance/tickets/999", json={"status": "完了"})
    assert resp.status_code == 404


def test_delete_ticket_logical(client, prereqs):
    """DELETE は論理削除（status → 取消）"""
    ticket_id = client.post("/api/maintenance/tickets", json=_ticket_payload(prereqs)).json()["ticket_id"]
    resp = client.delete(f"/api/maintenance/tickets/{ticket_id}")
    assert resp.status_code == 200

    body = client.get(f"/api/maintenance/tickets/{ticket_id}").json()
    assert body["status"] == "取消"


def test_delete_ticket_not_found(client, prereqs):
    resp = client.delete("/api/maintenance/tickets/999")
    assert resp.status_code == 404


# ============================================================================
# Maintenance Blocks
# ============================================================================


def test_list_blocks_empty(client, prereqs):
    resp = client.get("/api/maintenance/blocks")
    assert resp.status_code == 200
    assert resp.json() == []


def test_create_block(client, prereqs):
    resp = client.post("/api/maintenance/blocks", json=_block_payload(prereqs))
    assert resp.status_code == 201
    body = resp.json()
    assert body["item_id"] == prereqs["item_id"]
    assert body["start_dt"] == "2026-05-01T00:00:00"
    assert "block_id" in body


def test_list_blocks_filtered_by_item(client, prereqs):
    client.post("/api/maintenance/blocks", json=_block_payload(prereqs))
    resp = client.get(f"/api/maintenance/blocks?item_id={prereqs['item_id']}")
    assert len(resp.json()) == 1

    assert client.get("/api/maintenance/blocks?item_id=999").json() == []


def test_get_block(client, prereqs):
    block_id = client.post("/api/maintenance/blocks", json=_block_payload(prereqs)).json()["block_id"]
    resp = client.get(f"/api/maintenance/blocks/{block_id}")
    assert resp.status_code == 200
    assert resp.json()["block_id"] == block_id


def test_get_block_not_found(client, prereqs):
    resp = client.get("/api/maintenance/blocks/999")
    assert resp.status_code == 404


def test_update_block(client, prereqs):
    block_id = client.post("/api/maintenance/blocks", json=_block_payload(prereqs)).json()["block_id"]
    resp = client.put(
        f"/api/maintenance/blocks/{block_id}",
        json={"end_dt": "2026-05-14T23:59:59", "reason": "延長修理"},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["end_dt"] == "2026-05-14T23:59:59"
    assert body["reason"] == "延長修理"


def test_update_block_not_found(client, prereqs):
    resp = client.put("/api/maintenance/blocks/999", json={"reason": "テスト"})
    assert resp.status_code == 404


def test_delete_block_physical(client, prereqs):
    """DELETE は物理削除（レコードが消える）"""
    block_id = client.post("/api/maintenance/blocks", json=_block_payload(prereqs)).json()["block_id"]
    resp = client.delete(f"/api/maintenance/blocks/{block_id}")
    assert resp.status_code == 200
    assert client.get(f"/api/maintenance/blocks/{block_id}").status_code == 404


def test_delete_block_not_found(client, prereqs):
    resp = client.delete("/api/maintenance/blocks/999")
    assert resp.status_code == 404
