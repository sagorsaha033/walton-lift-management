from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.api.audit import router as audit_router
from app.api.auth import router as auth_router
from app.api.awards import router as awards_router
from app.api.dashboard import router as dashboard_router
from app.api.report_export import router as report_export_router
from app.api.milestone_overview import router as milestone_overview_router
from app.api.milestone_templates import router as milestone_templates_router
from app.api.milestones import router as milestones_router
from app.api.projects import router as projects_router
from app.api.reports import router as reports_router
from app.api.tender_export import router as tender_export_router
from app.api.tenders import router as tenders_router
from app.api.users import router as users_router
from app.core.config import settings
from app.db.session import get_db

app = FastAPI(
    title="Walton Lift - Project and Tender Management API",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(users_router)
app.include_router(audit_router)
# The export router must come before the tenders router, so "/tenders/export"
# is not mistaken for "/tenders/{id}".
app.include_router(tender_export_router)
app.include_router(tenders_router)
app.include_router(awards_router)
app.include_router(projects_router)
# The overview router must come before the milestones router, so "/milestones/overview"
# is not mistaken for "/milestones/{id}".
app.include_router(milestone_overview_router)
app.include_router(milestones_router)
app.include_router(milestone_templates_router)
app.include_router(dashboard_router)
app.include_router(reports_router)
app.include_router(report_export_router)


@app.get("/health", tags=["System"])
def health_check():
    """Simple check that the API server is running."""
    return {"status": "ok", "service": "walton-lift-api"}


@app.get("/health/db", tags=["System"])
def database_health_check(db: Session = Depends(get_db)):
    """Checks that the API can reach PostgreSQL."""
    db.execute(text("SELECT 1"))
    return {"status": "ok", "database": "connected"}