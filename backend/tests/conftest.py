"""Shared test fixtures"""
import sys
import os

# backend/ をパスに追加してモジュールをインポート可能にする
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from database import Base, get_db
from auth import verify_api_key
from main import app

TEST_DATABASE_URL = "sqlite:///:memory:"

# StaticPool で全コネクションが同一のインメモリDBを共有するようにする
engine = create_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base.metadata.create_all(bind=engine)


@pytest.fixture(autouse=True)
def clean_db():
    """各テスト後に全テーブルをクリア"""
    yield
    session = TestingSessionLocal()
    for table in reversed(Base.metadata.sorted_tables):
        session.execute(table.delete())
    session.commit()
    session.close()


@pytest.fixture
def db():
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def client(db):
    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[verify_api_key] = lambda: None
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture
def prereqs(db):
    """ほぼ全テストで必要なマスタ・基本データを挿入して ID を返す"""
    from models import StatusEquipment, StatusRequest, EquipmentType, Party, User, EquipmentItem

    eq_status = StatusEquipment(name="利用可", sort_order=1, is_active=1)
    req_status = StatusRequest(name="申請中", sort_order=1, is_active=1)
    eq_type = EquipmentType(type_name="テスト機材")
    db.add_all([eq_status, req_status, eq_type])
    db.flush()

    party = Party(party_type="person", name="テスト相手先")
    user = User(display_name="テストユーザ", role="general")
    db.add_all([party, user])
    db.flush()

    item = EquipmentItem(
        type_id=eq_type.type_id,
        equipment_status_id=eq_status.equipment_status_id,
    )
    db.add(item)
    db.flush()

    db.commit()

    return {
        "equipment_status_id": eq_status.equipment_status_id,
        "request_status_id": req_status.request_status_id,
        "equipment_type_id": eq_type.type_id,
        "party_id": party.party_id,
        "user_id": user.user_id,
        "item_id": item.item_id,
    }


@pytest.fixture
def sample_loan(client, prereqs):
    """テスト用の貸出案件を作成して loan_id を返す"""
    resp = client.post(
        "/api/loans/",
        json={
            "requester_user_id": prereqs["user_id"],
            "borrower_party_id": prereqs["party_id"],
            "start_dt": "2026-05-01T09:00:00",
            "end_dt": "2026-05-10T18:00:00",
            "request_status_id": prereqs["request_status_id"],
        },
    )
    assert resp.status_code == 200
    return resp.json()["loan_id"]
