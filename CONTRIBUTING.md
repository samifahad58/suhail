# Contributing to Suhail GRC Platform

## Development Setup

### Prerequisites
- Python 3.12+
- Node.js 20+
- MySQL/MariaDB (or SQLite for development)
- Redis (for caching + Celery)

### Quick Start

```bash
# Backend
cd backend
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

### Running Tests

```bash
# Backend
cd backend
pytest --cov=risks -q

# Frontend
cd frontend
npx vitest run
```

### Code Quality

- ESLint + Prettier enforced via Husky pre-commit hooks
- Backend: follow Django/DRF conventions
- Frontend: React 19 + functional components + hooks

### Branch Strategy

- `main` — production
- `feature/*` — feature branches
- Pull requests require: lint ✅ + tests ✅ + review

### Translations

Both Arabic (ar.json) and English (en.json) must be updated for any UI changes.
Location: `frontend/src/i18n/locales/`
