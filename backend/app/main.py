from __future__ import annotations

import logging
import time
from contextlib import asynccontextmanager
from typing import AsyncGenerator

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.database import db_manager
from app.routers import (
    activities,
    auth,
    companion,
    contact,
    devices,
    habits,
    insights,
    journal,
    mentors,
    notifications,
    onboarding,
    programs,
)
from app.security import get_client_ip, rate_limiter
from app.services.ai_companion import get_ai_status
from app.services.seed_data import ensure_seed_mentors

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("mindbloom.api")


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncGenerator[None, None]:
    db = db_manager.connect()
    ensure_seed_mentors(db)
    logger.info("MindBloom AI API started (db_mode=%s).", db_manager.mode)
    yield
    db_manager.close()


settings = get_settings()

app = FastAPI(
    title="MindBloom AI API",
    description="Supportive AI-powered Mental Wellness & Personal Growth API. Not a medical diagnosis service.",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)


@app.middleware("http")
async def security_and_rate_limit_middleware(request: Request, call_next):
    start = time.perf_counter()
    if request.url.path.startswith("/api/") and request.url.path != "/api/health":
        try:
            rate_limiter.check(f"global:{get_client_ip(request)}", settings.RATE_LIMIT_PER_MINUTE)
        except Exception as exc:
            detail = getattr(exc, "detail", "Rate limit exceeded.")
            return JSONResponse(status_code=429, content={"detail": detail})

    try:
        response = await call_next(request)
    except Exception as exc:
        logger.exception("Unhandled error on %s %s: %s", request.method, request.url.path, exc)
        return JSONResponse(
            status_code=500,
            content={"detail": "Something went wrong on our side. Please try again in a moment."},
        )

    # Security headers
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    response.headers["X-Process-Time-Ms"] = str(round((time.perf_counter() - start) * 1000, 1))
    return response


app.include_router(auth.router)
app.include_router(onboarding.router)
app.include_router(companion.router)
app.include_router(journal.router)
app.include_router(programs.router)
app.include_router(habits.router)
app.include_router(insights.router)
app.include_router(activities.router)
app.include_router(devices.router)
app.include_router(mentors.router)
app.include_router(notifications.router)
app.include_router(contact.router)


@app.get("/")
def root():
    return {
        "name": "MindBloom AI API",
        "tagline": "A healthier mind. A better you.",
        "docs": "/api/docs",
        "health": "/api/health",
    }


@app.get("/api/health")
async def health_check():
    ai_info = await get_ai_status()
    return {
        "status": "ok",
        "service": settings.APP_NAME,
        "environment": settings.ENVIRONMENT,
        "database_mode": db_manager.mode,
        "ai_provider": ai_info["active_provider"],
        "paid_apis_used": False,
    }
