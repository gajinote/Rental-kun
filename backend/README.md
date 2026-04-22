# Rental Kun Backend

FastAPI-based backend for the Equipment Rental System (Rental Kun).

## Project Structure

```
backend/
├── main.py              # FastAPI application entry point
├── config.py            # Configuration management
├── database.py          # Database setup and session management
├── models.py            # SQLAlchemy ORM models (all 13 tables)
├── schemas.py           # Pydantic schemas for validation
├── auth.py              # API key authentication (X-API-Key)
├── requirements.txt     # Python dependencies
├── .env.example         # Environment variables template
├── app/
│   ├── __init__.py
│   └── routers/
│       ├── loans.py            # Loan CRUD
│       ├── equipment.py        # Equipment CRUD
│       ├── users.py            # User CRUD
│       ├── parties.py          # Party CRUD
│       ├── reservations.py     # Reservation CRUD (conflict prevention)
│       ├── loan_actions.py     # Loan action history (append-only)
│       ├── loan_extensions.py  # Loan extension requests (approval workflow)
│       └── maintenance.py      # Maintenance tickets & blocks
└── tests/
    ├── conftest.py             # Shared fixtures (in-memory SQLite)
    ├── test_users.py
    ├── test_parties.py
    ├── test_equipment.py
    ├── test_loans.py
    ├── test_reservations.py
    ├── test_loan_actions.py
    ├── test_loan_extensions.py
    └── test_maintenance.py
```

## Setup

### 1. Create virtual environment

```bash
cd backend
python -m venv venv

# Linux/Mac
source venv/bin/activate

# Windows
venv\Scripts\activate
```

### 2. Install dependencies

```bash
pip install -r requirements.txt
```

### 3. Configure environment

```bash
cp .env.example .env
# Edit .env if needed (defaults are fine for local development)
```

### 4. Run development server

```bash
python main.py
```

Or with uvicorn:

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at: http://localhost:8000

- **API docs (Swagger UI)**: http://localhost:8000/docs
- **Alternative docs (ReDoc)**: http://localhost:8000/redoc
- **Health check**: http://localhost:8000/health

## Authentication

API key authentication via `X-API-Key` header (optional).

Set in `.env`:
```bash
API_KEY=your-secret-key-here
```

If `API_KEY` is not set, authentication is skipped (development mode).

```bash
curl -H "X-API-Key: your-secret-key-here" http://localhost:8000/api/users/
```

## API Endpoints

| Resource | GET | GET/{id} | POST | PUT | DELETE | Notes |
|----------|-----|----------|------|-----|--------|-------|
| `/api/loans/` | ✅ | ✅ | ✅ | ✅ | ✅ | 貸出案件 |
| `/api/equipment/items/` | ✅ | ✅ | ✅ | ✅ | ✅ | 機材個体 |
| `/api/users/` | ✅ | ✅ | ✅ | ✅ | ✅ | ユーザ |
| `/api/parties/` | ✅ | ✅ | ✅ | ✅ | ✅ | 相手先 |
| `/api/loans/{loan_id}/reservations` | ✅ | ✅ | ✅ | ✅ | ✅ | 仮押さえ（競合防止・論理削除） |
| `/api/loans/{loan_id}/actions` | ✅ | ✅ | ✅ | — | — | アクション履歴（追記のみ） |
| `/api/loans/{loan_id}/extensions` | ✅ | ✅ | ✅ | ✅ | ✅ | 延長申請（承認ワークフロー・論理削除） |
| `/api/maintenance/tickets` | ✅ | ✅ | ✅ | ✅ | ✅ | 修理/点検チケット（論理削除） |
| `/api/maintenance/blocks` | ✅ | ✅ | ✅ | ✅ | ✅ | 修理不可期間（物理削除） |

### Notable behaviors

- **Reservation conflict prevention**: `POST /api/loans/{loan_id}/reservations` returns `409 Conflict` if the same `item_id` is already reserved (provisional/confirmed) for an overlapping period.
- **Loan action history**: append-only — no PUT or DELETE endpoints.
- **Extension approval**: `PUT` with `status: "承認"` auto-generates `approved_dt` on the server. `status: "却下"` leaves it null.
- **Logical deletes**: reservations (`cancelled`), extensions (`取消`), maintenance tickets (`取消`) are soft-deleted. Maintenance blocks are hard-deleted.

## Database

SQLite database file is created as `rental_kun.db` in the current directory (ignored by git).

The schema is created automatically on startup via `Base.metadata.create_all()`.

To manually initialize using the SQL schema file:

```bash
sqlite3 rental_kun.db < ../schema.sql
```

## Testing

```bash
# Run all tests
pytest tests/ -v

# Run a specific file
pytest tests/test_loans.py -v
```

77 tests covering all endpoints: CRUD happy paths, 404 errors, conflict detection (409), logical vs physical delete behavior.

Tests use an in-memory SQLite database (`StaticPool`) and FastAPI's `TestClient` — no external dependencies required.

## Notes

- SQLite is suitable for 5–50 concurrent users with proper async handling
- For production with higher concurrency, consider migrating to PostgreSQL
- CORS is currently open to all origins (`*`); restrict in production
- `datetime.utcnow()` deprecation warnings are present — safe to ignore until Python 3.12+ migration
