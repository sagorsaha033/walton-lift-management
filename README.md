# Walton Lift – Project & Tender Management System

An internal web application for Walton Lift to manage tenders, tender awards,
work orders, projects, employee assignments, milestones, progress and reports.

## Technology Stack

- **Frontend:** React.js, Vite, JavaScript, Tailwind CSS v4, React Router, Axios, Recharts, Lucide React
- **Backend:** Python 3.11, FastAPI, SQLAlchemy, Pydantic, Alembic
- **Database:** PostgreSQL 17

## Project Structure

- `frontend/` – React web application
- `backend/` – FastAPI server and database code
- `docs/` – Backup procedures and deployment notes

## Running the project (Windows PowerShell)

### Backend

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
fastapi dev app/main.py
```

- API: http://127.0.0.1:8000
- Interactive docs: http://127.0.0.1:8000/docs
- Health checks: `/health` and `/health/db`

### Frontend

```powershell
cd frontend
npm run dev
```

- App: http://localhost:5173

## First-time setup

1. Create the PostgreSQL database `walton_lift` and user `walton_app`.
2. Copy `backend/.env.example` to `backend/.env` and set `DB_PASSWORD`.
3. Backend: `py -3.11 -m venv .venv`, activate it, then `pip install -r requirements.txt`.
4. Frontend: `npm install`.

## Development Status

- Phase 1 (Environment & Project Foundation): complete.
- Phase 2 (UI/UX Foundation): next.

## Security Note

Real passwords and secret keys live only in local `.env` files, which are never
committed to Git. See `backend/.env.example` for the list of required settings.