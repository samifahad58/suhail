# GRC Platform — Backend API
# منصة GRC — واجهة برمجة التطبيقات

Django REST API for the GRC Platform (Governance, Risk & Compliance).
Built on **NFCRM-1:2025** framework.

---

## Setup / الإعداد

```bash
cd backend

python -m venv .venv
.\.venv\Scripts\activate        # Windows
# source .venv/bin/activate     # Linux / Mac

pip install -r requirements.txt

python manage.py migrate
python manage.py runserver
```

API base: `http://127.0.0.1:8000/`

---

## Required `.env` file (backend/.env)

```env
SECRET_KEY=django-insecure-your-secret-key-here
DEBUG=True
DB_NAME=crms_db
DB_USER=root
DB_PASSWORD=
DB_HOST=127.0.0.1
DB_PORT=3306
ALLOWED_HOSTS=127.0.0.1,localhost
```

---

## API Endpoints

### Auth — المصادقة

| Method | URL | Description |
|--------|-----|-------------|
| POST | `/api/token/` | Obtain JWT access + refresh tokens |
| POST | `/api/token/refresh/` | Refresh access token |

### Risks — سجل المخاطر

| Method | URL | Description |
|--------|-----|-------------|
| GET, POST | `/risks/api/risks/` | List / create risks |
| GET, PATCH, DELETE | `/risks/api/risks/<pk>/` | Risk detail |
| GET | `/risks/api/risks/?level=high` | Filter by risk level |

### Assets — الأصول

| Method | URL | Description |
|--------|-----|-------------|
| GET, POST | `/risks/api/assets/` | List / create assets |
| GET, PATCH, DELETE | `/risks/api/assets/<pk>/` | Asset detail |

### Risk Library — مكتبة المخاطر

| Method | URL | Description |
|--------|-----|-------------|
| GET, POST | `/risks/api/library/` | Threat library (title, category, control) |

### Treatment Plans — خطط المعالجة

| Method | URL | Description |
|--------|-----|-------------|
| GET, POST | `/risks/api/treatments/` | List / create treatment plans |
| GET | `/risks/api/treatments/?my_tasks=true` | Current user's tasks only |
| GET | `/risks/api/treatments/?overdue=true` | Overdue tasks only |

### Dashboard — لوحة التحكم

| Method | URL | Description |
|--------|-----|-------------|
| GET | `/risks/api/dashboard/kpis/` | KPI summary (total risks, high risks, open tasks…) |

### Audit Logs — سجل التدقيق

| Method | URL | Description |
|--------|-----|-------------|
| GET | `/risks/api/audit-logs/` | System audit trail |

### Admin — إدارة النظام

| Method | URL | Description |
|--------|-----|-------------|
| GET, POST | `/risks/api/admin/users/` | User management |
| GET, PATCH | `/risks/api/admin/users/<pk>/` | User detail / update role |
| GET | `/risks/api/admin/settings/` | System settings |

---

## Database / قاعدة البيانات

- **Development**: MySQL via XAMPP (`crms_db`)
- **Driver**: `mysqlclient` + `PyMySQL` (version spoof for compatibility)
- **Migrations**: Django ORM — run `python manage.py migrate`

---

## Permissions / الصلاحيات (RBAC)

7 roles enforced via DRF custom permissions in `risks/permissions.py`:

| Role | Level |
|------|-------|
| Admin | Full access |
| GRC Manager | Read, Write, Delete, Approve |
| Governance Specialist | Read, Write |
| Risk Analyst | Read, Write |
| Risk Owner | Read, Write own |
| Compliance Specialist | Read, Write |
| Auditor | Read only |

---

## Python Dependencies / المتطلبات

```
Django==4.2.28
djangorestframework==3.16.1
djangorestframework-simplejwt==5.4.0
django-cors-headers==4.9.0
django-filter==23.5
mysqlclient==2.2.8
PyMySQL==1.1.2
openpyxl==3.1.5
requests==2.32.5
tzdata==2025.3
asgiref==3.11.1
sqlparse==0.5.5
```

Full pinned list: see `../requirements.txt` (root).
