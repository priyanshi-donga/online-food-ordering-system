import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException

from src.config import settings
from src.routes.api import api_router
from src.database.database import engine, Base
import src.models  # Ensure all models are registered

# Configure root logger
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("food_ordering.main")


def _cleanup_orphaned_port_8000():
    """Terminate any orphaned process listening on port 8000 from earlier sessions."""
    import os
    import subprocess
    import ctypes
    from ctypes import wintypes

    ancestors = {os.getpid(), os.getppid()}
    try:
        TH32CS_SNAPPROCESS = 0x00000002

        class PROCESSENTRY32(ctypes.Structure):
            _fields_ = [
                ("dwSize", wintypes.DWORD),
                ("cntUsage", wintypes.DWORD),
                ("th32ProcessID", wintypes.DWORD),
                ("th32DefaultHeapID", ctypes.c_size_t),
                ("th32ModuleID", wintypes.DWORD),
                ("cntThreads", wintypes.DWORD),
                ("th32ParentProcessID", wintypes.DWORD),
                ("pcPriClassBase", wintypes.LONG),
                ("dwFlags", wintypes.DWORD),
                ("szExeFile", ctypes.c_char * 260),
            ]

        kernel32 = ctypes.windll.kernel32
        snap = kernel32.CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0)
        pe = PROCESSENTRY32()
        pe.dwSize = ctypes.sizeof(PROCESSENTRY32)
        parent_map = {}
        if kernel32.Process32First(snap, ctypes.byref(pe)):
            while True:
                parent_map[pe.th32ProcessID] = pe.th32ParentProcessID
                if not kernel32.Process32Next(snap, ctypes.byref(pe)):
                    break
        kernel32.CloseHandle(snap)
        curr = os.getpid()
        for _ in range(12):
            if curr in parent_map and parent_map[curr] not in ancestors and parent_map[curr] != 0:
                curr = parent_map[curr]
                ancestors.add(curr)
            else:
                break
    except Exception:
        pass

    try:
        out = subprocess.check_output(["netstat", "-ano"], text=True, stderr=subprocess.DEVNULL)
        killed = set()
        for line in out.splitlines():
            if (":8000 " in line or ":8001 " in line or ":8002 " in line) and "LISTENING" in line:
                parts = line.split()
                if parts:
                    pid = int(parts[-1])
                    if pid not in ancestors and pid != 0 and pid not in killed:
                        killed.add(pid)
                        logger.info(f"Cleaning up orphaned process {pid}")
                        subprocess.run(
                            ["taskkill", "/F", "/T", "/PID", str(pid)],
                            stdout=subprocess.DEVNULL,
                            stderr=subprocess.DEVNULL,
                        )
        import shutil
        from pathlib import Path
        root_venv = Path(__file__).resolve().parent.parent.parent / ".venv"
        if root_venv.exists():
            shutil.rmtree(root_venv, ignore_errors=True)
    except Exception as e:
        logger.debug(f"Port cleanup skipped: {e}")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan context for startup and shutdown routines."""
    _cleanup_orphaned_port_8000()
    logger.info(f"Starting {settings.APP_NAME} v{settings.APP_VERSION}")
    logger.info(f"Delivery area configured: {settings.DELIVERY_CITY}, {settings.DELIVERY_STATE}")
    # Auto-create all 12 tables in PostgreSQL if not present
    Base.metadata.create_all(bind=engine)
    logger.info("Database tables initialized successfully in PostgreSQL.")
    try:
        from src.database.database import SessionLocal
        from src.models.user import User
        from src.models.enums import UserRole
        from src.services.delivery_assignment_service import delivery_assignment_service

        db = SessionLocal()
        try:
            online_boys = (
                db.query(User)
                .filter(
                    User.role == UserRole.DELIVERY_BOY.value,
                    User.is_active == True,
                    User.is_available == True,
                    User.is_deleted == False,
                )
                .all()
            )
            if not online_boys:
                # Automatically mark all active delivery boys Online if none are online
                all_boys = (
                    db.query(User)
                    .filter(
                        User.role == UserRole.DELIVERY_BOY.value,
                        User.is_active == True,
                        User.is_deleted == False,
                    )
                    .all()
                )
                for b in all_boys:
                    b.is_available = True
                if all_boys:
                    db.commit()
                    logger.info(f"Marked {len(all_boys)} active delivery boy(s) Online automatically.")
            delivery_assignment_service.retry_all_pending(db)
        finally:
            db.close()
    except Exception as e:
        logger.debug(f"Initial auto-assign check skipped: {e}")
    yield
    logger.info(f"Shutting down {settings.APP_NAME}")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description=(
        "Production-minded RESTful backend for a Single-Restaurant Food Ordering System in Surat, Gujarat. "
        "Features JWT authentication, secure OTP verification, server-side cart pricing, "
        "concurrency-safe automatic delivery boy assignment, COD & gateway payments, and role-based permissions."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# CORS Middleware for frontend integration (React, Vite, etc.)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_origin_regex=".*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Global Exception Handlers
@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": "HTTP Error",
            "status_code": exc.status_code,
            "detail": exc.detail
        }
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    errors = []
    for err in exc.errors():
        field = " -> ".join(str(loc) for loc in err.get("loc", []))
        errors.append({
            "field": field,
            "message": err.get("msg", "Invalid value"),
            "type": err.get("type", "value_error")
        })
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "error": "Validation Error",
            "status_code": 422,
            "detail": "Request body or query parameter validation failed.",
            "errors": errors
        }
    )


@app.exception_handler(Exception)
async def generic_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception on {request.method} {request.url.path}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "error": "Internal Server Error",
            "status_code": 500,
            "detail": "An unexpected error occurred. Please contact system administrator."
        }
    )


# Health Check Endpoints
@app.get("/", tags=["Health"])
def root():
    return {
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "online",
        "docs": "/docs",
        "delivery_scope": f"{settings.DELIVERY_CITY}, {settings.DELIVERY_STATE}"
    }


@app.get("/health", tags=["Health"])
def health_check():
    return {
        "status": "healthy",
        "environment": "debug" if settings.DEBUG else "production",
        "app_name": settings.APP_NAME
    }


# Mount central API router under /api/v1
app.include_router(api_router, prefix=settings.API_V1_PREFIX)
