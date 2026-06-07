# CRMS – Risk Management Only (NFCRM)

منصة إدارة المخاطر السيبرانية فقط. لا تشمل الثغرات الأمنية أو الحوادث.

## Frontend

- **Removed**: Vulnerabilities, Incidents (pages, nav, mock data, context).
- **Routes**: `/`, `/risks`, `/risks/heatmap`, `/compliance`, `/library`, `/assets`, `/reports`, `/settings`.
- **API**: `src/api/client.js` + `src/api/index.js` → `fetchAll()`, `createRisk()`, `updateRiskStatus()`, `createLibraryEntry()`. Base URL: `VITE_API_URL` or `http://127.0.0.1:8000/risks`.
- **Context**: Loads from API on mount; falls back to mock data. Uses backend for risks, assets, library when available.

## Backend (Django)

- **APIs** (under `/risks/`):
  - `GET/POST /api/assets/` – Assets
  - `GET/POST /api/risks/` – Risk register list/create
  - `GET/PATCH /api/risks/<pk>/` – Risk detail (pk = `risk_unique_id` or id)
  - `GET/POST /api/library/` – Risk library (threat templates)
  - `GET/POST /api/treatments/?risk_id=...` – Treatment plans
  - `GET /api/dashboard/kpis/` – Dashboard KPIs (risk counts, overdue, assets, etc.)
- **DB**: SQLite by default (`config/settings.py`). No vulnerabilities/incidents models in scope.

## Run

```bash
# Backend
cd backend && pip install -r requirements.txt && python manage.py migrate && python manage.py runserver

# Frontend (from repo root)
cd frontend && npm install && npm run dev
```

Set `VITE_API_URL=http://127.0.0.1:8000/risks` if the frontend runs on another host.
