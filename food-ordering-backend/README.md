# Surat Rasoi — FastAPI Backend (`food-ordering-backend`)

This is the standalone backend folder for the **Surat Rasoi** Single-Restaurant Food Ordering System (Surat, Gujarat).

## Folder Structure

```text
ONLINE FOOD/
├── food-ordering-backend/       <-- Dedicated Backend Folder (FastAPI + PostgreSQL)
│   ├── src/
│   │   ├── main.py              # FastAPI app initialization & lifespan
│   │   ├── config.py            # Environment & settings configuration
│   │   ├── database/            # SQLAlchemy engine & PostgreSQL session
│   │   ├── dependencies/        # Auth & role guard dependencies
│   │   ├── models/              # SQLAlchemy ORM database models
│   │   ├── routes/              # REST API endpoints (/api/v1/*)
│   │   ├── schemas/             # Pydantic request/response schemas
│   │   ├── services/            # Business logic (Orders, Payments, Auto-Delivery, OTP, Email)
│   │   └── utils/               # Security, JWT, and helper utilities
│   ├── alembic/                 # Database migrations
│   ├── tests/                   # Automated backend test suite
│   ├── .env                     # Backend environment variables
│   ├── requirements.txt         # Python dependencies
│   └── run.py                   # 1-command backend launcher
└── food-ordering-frontend/      <-- Dedicated Frontend Folder (React + Vite)
```

## How to Run the Backend

From the root directory or inside `food-ordering-backend`:

```powershell
cd food-ordering-backend
..\.venv\Scripts\python.exe run.py
```

Or using `uvicorn` directly:

```powershell
cd food-ordering-backend
..\.venv\Scripts\uvicorn.exe src.main:app --host 127.0.0.1 --port 8002
```

- **Backend API URL**: `http://127.0.0.1:8002`
- **Swagger Docs**: `http://127.0.0.1:8002/docs`
