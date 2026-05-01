"""FastAPI application entry point"""
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from config import settings
from database import engine, Base
from auth import verify_api_key

# Import routers
from app.routers import loans, equipment, users, parties, reservations, loan_actions, loan_extensions, maintenance, locations, statuses

# Create database tables
Base.metadata.create_all(bind=engine)

# FastAPI app
app = FastAPI(
    title=settings.app_title,
    version=settings.app_version,
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Update with specific origins in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Health check endpoint
@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "ok", "version": settings.app_version}


# Root endpoint
@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "message": f"Welcome to {settings.app_title}",
        "version": settings.app_version,
        "docs": "/docs",
    }


# Include routers with authentication
app.include_router(
    loans.router,
    prefix="/api/loans",
    tags=["Loans"],
    dependencies=[Depends(verify_api_key)],
)
app.include_router(
    equipment.router,
    prefix="/api/equipment",
    tags=["Equipment"],
    dependencies=[Depends(verify_api_key)],
)
app.include_router(
    users.router,
    prefix="/api/users",
    tags=["Users"],
    dependencies=[Depends(verify_api_key)],
)
app.include_router(
    parties.router,
    prefix="/api/parties",
    tags=["Parties"],
    dependencies=[Depends(verify_api_key)],
)
app.include_router(
    reservations.router,
    prefix="/api/loans",
    tags=["Reservations"],
    dependencies=[Depends(verify_api_key)],
)
app.include_router(
    loan_actions.router,
    prefix="/api/loans",
    tags=["Loan Actions"],
    dependencies=[Depends(verify_api_key)],
)
app.include_router(
    loan_extensions.router,
    prefix="/api/loans",
    tags=["Loan Extensions"],
    dependencies=[Depends(verify_api_key)],
)


app.include_router(
    maintenance.router,
    prefix="/api/maintenance",
    tags=["Maintenance"],
    dependencies=[Depends(verify_api_key)],
)

app.include_router(
    locations.router,
    prefix="/api/locations",
    tags=["Locations"],
    dependencies=[Depends(verify_api_key)],
)

app.include_router(
    statuses.router,
    prefix="/api/statuses",
    tags=["Statuses"],
    dependencies=[Depends(verify_api_key)],
)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=settings.debug,
    )
