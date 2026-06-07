# سهيل — Suhail GRC Platform

منصة متكاملة لإدارة مخاطر الأمن السيبراني والحوكمة والامتثال والتدقيق.

An integrated Governance, Risk & Compliance (GRC) platform for cybersecurity risk management.

![Django](https://img.shields.io/badge/Django-4.2-green)
![React](https://img.shields.io/badge/React-19-blue)
![Tests](https://img.shields.io/badge/Tests-324%20passing-brightgreen)
![Coverage](https://img.shields.io/badge/Coverage-73%25-yellow)
![License](https://img.shields.io/badge/License-Proprietary-red)

---

## Features

### Risk Management
- Dual-score risk engine (Inherent + Residual)
- Interactive 5×5 risk heatmap with click-to-filter
- Risk appetite settings with violation alerts
- KRI monitoring (bidirectional thresholds)
- Risk library with one-click assessment
- Risk timeline stepper (5-stage lifecycle)
- Bulk actions (status/owner/delete)

### Compliance
- Multi-framework support: NCA ECC 2:2024, ISO 27001, NIST CSF, SAMA CSF
- Statement of Applicability (SoA) with PDF/Excel export
- Gap analysis with priority ranking
- Evidence collection and linking

### Audit
- Full audit lifecycle (Plan → Execute → Find → Remediate)
- Checklist generation from compliance frameworks
- Finding-to-risk conversion (one click)
- Visual diff for audit trail (red/green changes)

### Governance
- Policy lifecycle (9 states + versioning + acknowledgments)
- Acknowledgment tracking dashboard (per policy + per department)
- Committee management with meetings and decisions
- Strategic objectives alignment

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Django 4.2 + DRF |
| Frontend | React 19 + Vite + Tailwind CSS |
| Database | MySQL/MariaDB |
| Cache | Redis |
| Auth | JWT (HttpOnly cookies) |
| Tasks | Celery + Redis |
| Docs | Swagger UI + ReDoc |
| Deploy | Railway + Vercel |
| CI/CD | GitHub Actions |

## Quick Start

```bash
# Backend
cd backend
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver

# Frontend
cd frontend
npm install
npm run dev
```

## Docker

```bash
docker compose up -d
make migrate && make seed
```

## API Documentation

- Swagger UI: `/api/docs/`
- ReDoc: `/api/redoc/`

## Security

- JWT in HttpOnly cookies (XSS-resistant)
- Rate limiting (5 login attempts/minute)
- Refresh token rotation + blacklisting
- CSP headers + Permissions-Policy
- RBAC (7 roles) + object-level permissions
- Automated audit trail (14 models)

See [SECURITY.md](SECURITY.md) for vulnerability reporting.

## Testing

```bash
# Backend: 324 tests, 73% coverage
cd backend && pytest --cov=risks

# Frontend: Vitest
cd frontend && npx vitest run
```

## RBAC

| Role | DB Value | Access |
|------|----------|--------|
| مدير النظام | `admin` | Full access |
| مدير GRC | `grc_manager` | Read + Approve |
| محلل مخاطر | `risk_analyst` | Read + Write risks |
| مالك المخاطر | `risk_owner` | Own risks only |
| متخصص حوكمة | `governance_specialist` | Governance module |
| متخصص امتثال | `compliance_specialist` | Compliance module |
| مدقق | `auditor` | Read only |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup and guidelines.

## License

Proprietary — All rights reserved.
