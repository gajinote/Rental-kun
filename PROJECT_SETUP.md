# Rental Kun - Project Setup Complete ✅

## Overview

You now have a complete **FastAPI backend** project scaffold for the Equipment Rental System.

### Project Structure

```
rental-kun/
├── schema.sql                    # SQLite database schema
├── 貸出システムDB案.md            # Database design document (Japanese)
├── PROJECT_SETUP.md             # This file
│
└── backend/                      # FastAPI application
    ├── main.py                  # Application entry point
    ├── config.py                # Configuration management
    ├── database.py              # Database setup
    ├── models.py                # SQLAlchemy ORM models (all tables)
    ├── schemas.py               # Pydantic validation schemas
    ├── .env.example             # Environment variables template
    ├── requirements.txt         # Python dependencies
    ├── README.md                # Backend-specific documentation
    │
    ├── app/
    │   ├── __init__.py
    │   └── routers/             # API endpoint definitions
    │       ├── __init__.py
    │       ├── loans.py         # Loan endpoints (GET, POST, PUT, DELETE)
    │       ├── equipment.py     # Equipment endpoints
    │       ├── users.py         # User endpoints
    │       └── parties.py       # Party endpoints
    │
    └── tests/                   # Unit/integration tests (ready for tests)
```

---

## Quick Start

### 1. Install Dependencies

```bash
cd backend
python -m venv venv

# On Linux/Mac
source venv/bin/activate

# On Windows
venv\Scripts\activate

pip install -r requirements.txt
```

### 2. Run Development Server

```bash
python main.py
```

The API will be available at: **http://localhost:8000**

### 3. Check API Documentation

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/health

---

## What's Implemented

✅ **Database Layer**
- SQLAlchemy ORM models for all 13 tables
- Database connection and session management
- Support for all relationships and foreign keys

✅ **API Layer**
- FastAPI application with CORS middleware
- 4 main routers: Loans, Equipment, Users, Parties
- RESTful endpoints with basic CRUD operations
- Pydantic schemas for validation

✅ **Configuration**
- Environment-based settings (`.env`)
- Debug mode support
- Database URL configuration

---

## API Endpoints (Available)

### Health & Info
- `GET /` - Welcome message
- `GET /health` - Health check

### Loans
- `GET /api/loans` - List loans (paginated)
- `GET /api/loans/{loan_id}` - Get loan details
- `POST /api/loans` - Create new loan
- `PUT /api/loans/{loan_id}` - Update loan
- `DELETE /api/loans/{loan_id}` - Cancel loan

### Equipment
- `GET /api/equipment/items` - List equipment items (paginated)
- `GET /api/equipment/items/{item_id}` - Get item details
- `POST /api/equipment/items` - Add new item
- `GET /api/equipment/types` - List equipment types

### Users
- `GET /api/users` - List users (paginated)
- `GET /api/users/{user_id}` - Get user
- `POST /api/users` - Create user

### Parties
- `GET /api/parties` - List parties (paginated)
- `GET /api/parties/{party_id}` - Get party
- `POST /api/parties` - Create party

---

## Next Steps (Recommended)

### 1. Frontend Setup
```bash
# Create React frontend
npm create vite@latest frontend -- --template react
cd frontend
npm install
```

### 2. Add Missing Endpoints
Implement remaining endpoints for:
- Loan Reservations (provisional holds, confirmations)
- Loan Extensions (extension requests and approvals)
- Loan Actions (audit trail)
- Maintenance Tickets
- Equipment Status updates
- Billing Status History

### 3. Add Business Logic
- Reservation conflict prevention (check before assigning items)
- Transaction management for concurrent requests
- Approval workflow
- Extension request handling

### 4. Add Tests
- Unit tests for models and schemas
- Integration tests for API endpoints
- Database transaction tests

### 5. Documentation
- OpenAPI schema export
- API endpoint documentation
- Database schema documentation
- Deployment guide

---

## Technology Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Framework | FastAPI | 0.104.1 |
| Server | Uvicorn | 0.24.0 |
| ORM | SQLAlchemy | 2.0.23 |
| Validation | Pydantic | 2.5.0 |
| Database | SQLite | (file-based) |

---

## Database Notes

### SQLite for 5-50 Users
✅ **Advantages**
- Zero setup, file-based
- Fast for read operations
- Full transaction support
- Easy backups

⚠️ **Considerations**
- Single-threaded write operations (locked per transaction)
- FastAPI async handles this well with multiple workers
- Can migrate to PostgreSQL later (schema-compatible)

### Initialize Database
```bash
# Automatic on first run, or manually:
python -c "from database import Base, engine; Base.metadata.create_all(engine)"
```

---

## Development Tips

### Add New API Endpoint
1. Define schema in `schemas.py`
2. Create route in `app/routers/*.py`
3. Include router in `main.py`

Example:
```python
# In app/routers/loans.py
@router.post("/reservations", response_model=LoanReservationResponse)
async def create_reservation(
    reservation: LoanReservationCreate,
    db: Session = Depends(get_db),
):
    db_res = LoanReservation(**reservation.dict())
    db.add(db_res)
    db.commit()
    db.refresh(db_res)
    return db_res
```

### Environment Variables
Copy `.env.example` to `.env` and customize:
```bash
DATABASE_URL=sqlite:///./rental_kun.db
DEBUG=True
```

### Run with Auto-reload
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

---

## Questions or Issues?

Refer to:
- `backend/README.md` - Backend-specific documentation
- `schema.sql` - Database schema with comments
- `貸出システムDB案.md` - Database design (Japanese)

---

**Ready to start development!** 🚀
