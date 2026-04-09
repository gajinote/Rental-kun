# Rental Kun Backend

FastAPI-based backend for the Equipment Rental System (Rental Kun).

## Project Structure

```
backend/
├── main.py              # FastAPI application entry point
├── config.py            # Configuration management
├── database.py          # Database setup and session management
├── models.py            # SQLAlchemy ORM models
├── schemas.py           # Pydantic schemas for validation
├── app/
│   ├── __init__.py
│   └── routers/         # API endpoint definitions
│       ├── __init__.py
│       ├── loans.py
│       ├── equipment.py
│       ├── users.py
│       └── parties.py
├── tests/               # Unit and integration tests
├── requirements.txt     # Python dependencies
├── .env.example         # Environment variables template
└── README.md            # This file
```

## Setup

### 1. Create virtual environment

```bash
cd backend
python -m venv venv

# Activate (Linux/Mac)
source venv/bin/activate

# Activate (Windows)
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

## Database

SQLite database file will be created as `rental_kun.db` in the current directory.

### Initialize database

The database schema is created automatically on first run via `Base.metadata.create_all()`.

To manually initialize with the schema:

```bash
python -c "from database import Base, engine; Base.metadata.create_all(engine)"
```

Or use the SQL schema file:

```bash
sqlite3 rental_kun.db < ../schema.sql
```

## API Endpoints (To be implemented)

### Loans
- `GET /api/loans` - List loans
- `GET /api/loans/{loan_id}` - Get loan details
- `POST /api/loans` - Create new loan
- `PUT /api/loans/{loan_id}` - Update loan
- `DELETE /api/loans/{loan_id}` - Cancel loan

### Equipment
- `GET /api/equipment` - List equipment items
- `GET /api/equipment/{item_id}` - Get equipment details
- `POST /api/equipment` - Add new equipment item
- `PUT /api/equipment/{item_id}` - Update equipment
- `DELETE /api/equipment/{item_id}` - Remove equipment

### Users
- `GET /api/users` - List users
- `GET /api/users/{user_id}` - Get user details
- `POST /api/users` - Create new user
- `PUT /api/users/{user_id}` - Update user

### Parties
- `GET /api/parties` - List parties
- `POST /api/parties` - Create new party

## Development

### Database Models

Models are defined in `models.py` using SQLAlchemy ORM. Each model corresponds to a table in the database.

### API Schemas

Request/response validation is handled by Pydantic schemas in `schemas.py`.

### Adding new endpoints

1. Create a new router file in `app/routers/`
2. Define routes using `@router.get()`, `@router.post()`, etc.
3. Include the router in `main.py`: `app.include_router(router)`

Example:

```python
# app/routers/loans.py
from fastapi import APIRouter, Depends
from database import get_db

router = APIRouter()

@router.get("/")
async def list_loans(db = Depends(get_db)):
    loans = db.query(Loan).all()
    return loans
```

## Testing

Tests are organized in the `tests/` directory.

```bash
# Run tests with pytest
pytest tests/
```

## Notes

- SQLite is suitable for 5-50 concurrent users with proper async handling
- For production with higher concurrency, consider migrating to PostgreSQL
- CORS is currently open to all origins; restrict in production
- Database file is created locally; consider backup strategy for important data
