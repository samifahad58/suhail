# CRMS — Cybersecurity Risk Management System
## Complete Architectural & Technical Breakdown

> **Generated:** 2026-02-26 | **Branch:** `feature/grc-enhancement1`
> **Live Frontend:** https://crms-project.vercel.app
> **Live Backend:** https://crms-project-production.up.railway.app

---

## Table of Contents

1. [Full Technology Stack](#1-full-technology-stack)
2. [High-Level Architecture](#2-high-level-architecture)
3. [Backend Breakdown (Django)](#3-backend-breakdown-django)
4. [Frontend Breakdown (React)](#4-frontend-breakdown-react)
5. [Authentication & Security](#5-authentication--security)
6. [Dependencies & Configurations](#6-dependencies--configurations)
7. [Core Workflows](#7-core-workflows)

---

## 1. Full Technology Stack

### Backend

| Category | Technology | Version | Purpose |
|----------|-----------|---------|---------|
| Language | Python | 3.x | Backend runtime |
| Framework | Django | 4.2.28 | Web framework |
| API Layer | Django REST Framework | 3.16.1 | RESTful API toolkit |
| Auth | djangorestframework-simplejwt | 5.4.0 | JWT token authentication |
| CORS | django-cors-headers | 4.9.0 | Cross-Origin Resource Sharing |
| Filtering | django-filter | 23.5 | QuerySet filtering for API |
| DB Driver | PyMySQL | 1.1.2 | Pure-Python MySQL client (cloud-compatible) |
| Crypto | cryptography | 44.0.2 | MySQL 8+ `caching_sha2_password` support |
| Excel | openpyxl | 3.1.5 | Excel file read/write |
| PDF | pdfplumber | 0.11.9 | PDF parsing |
| Seed Data | Faker | 40.5.1 | Synthetic demo-data generation |
| Static Files | WhiteNoise | 6.7.0 | Production static file serving |
| WSGI Server | Gunicorn | 21.2.0 | Production HTTP server |
| DB URL | dj-database-url | 2.2.0 | Parse `DATABASE_URL` env var |
| Dev Tools | django-extensions | 4.1 | Shell plus, model graphs, etc. |

### Frontend

| Category | Technology | Version | Purpose |
|----------|-----------|---------|---------|
| Language | JavaScript (ES Modules) | ES2022+ | Frontend runtime |
| UI Framework | React | 19.2.0 | Component-based UI |
| Routing | React Router | 7.0.0 | Client-side SPA routing |
| Build Tool | Vite | 7.3.1 | Dev server + production bundler |
| CSS Framework | Tailwind CSS | 4.1.18 | Utility-first CSS |
| HTTP Client | Axios | 1.13.5 | REST API communication |
| Charts | Recharts | 3.7.0 | Dashboard visualizations |
| Icons | Lucide React | 0.563.0 | UI icon library |
| Icons (alt) | Heroicons React | 2.2.0 | Additional icons |
| XSS Prevention | DOMPurify | 3.3.1 | HTML sanitization |
| PDF Export | jsPDF | 4.2.0 | Client-side PDF generation |
| Screenshot | html2canvas | 1.4.1 | HTML-to-canvas for reports |
| Excel Export | SheetJS (xlsx) | 0.18.5 | Excel file generation |
| Linting | ESLint | 9.39.1 | Code quality enforcement |

### Database

| Category | Technology | Details |
|----------|-----------|---------|
| RDBMS | **MySQL** | Primary and only database |
| Local Dev | XAMPP MySQL | Database: `crms_db`, user: `root` |
| Production | Railway MySQL | Shared cloud instance via `DATABASE_URL` |
| Charset | UTF-8MB4 | Full Unicode (Arabic + emoji support) |
| Schema | 28 tables total | 11 Django internal + 17 CRMS application tables |

### Infrastructure & Deployment

| Category | Technology | Details |
|----------|-----------|---------|
| Frontend Hosting | **Vercel** | Auto CI/CD from GitHub, SPA rewrites |
| Backend Hosting | **Railway** | Nixpacks builder, auto deploy from GitHub |
| Static Serving | WhiteNoise | Compressed manifest in production |
| Build System | Nixpacks (Railway) | Auto-detects Python, installs deps |
| VCS | Git + GitHub | Repository: `project-CRMS/CRMS-Project` |

### What Is **NOT** Used

| Technology | Status |
|-----------|--------|
| Docker / Docker Compose | **Not used** — direct platform deploys |
| SQLite | **Not used** — MySQL everywhere |
| PostgreSQL | **Not used** — MySQL only |
| Redis / Celery | **Not used** — no async task queue |
| Redux / Zustand | **Not used** — React Context API only |
| TypeScript | **Not used** — plain JavaScript |
| Next.js / SSR | **Not used** — pure client-side SPA |
| Nginx | **Not used** — WhiteNoise + platform proxies |
| AWS / Azure / GCP | **Not used** — Railway + Vercel |

---

## 2. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         DEPLOYMENT                                  │
│  ┌──────────────────────┐          ┌──────────────────────────┐    │
│  │   Vercel (Frontend)  │          │   Railway (Backend)      │    │
│  │   React 19 SPA       │◄─CORS──►│   Django 4.2 + DRF       │    │
│  │   Vite + Tailwind    │  JSON   │   Gunicorn + WhiteNoise  │    │
│  └──────────────────────┘  REST   └────────────┬─────────────┘    │
│                                                 │                   │
│                                                 │ PyMySQL           │
│                                                 ▼                   │
│                                    ┌──────────────────────┐        │
│                                    │   Railway MySQL      │        │
│                                    │   crms_db (28 tables)│        │
│                                    └──────────────────────┘        │
└─────────────────────────────────────────────────────────────────────┘
```

### Request Flow

```
Browser (React SPA)
   │
   │  1. User action triggers API call
   │  2. Axios attaches JWT Bearer token
   │  3. HTTP request (GET/POST/PATCH/DELETE)
   ▼
Vercel CDN → serves static React bundle
   │
   │  API calls go to Railway backend
   ▼
Railway Proxy → Gunicorn (2 workers, 120s timeout)
   │
   ▼
Django Middleware Stack:
   ├── CorsMiddleware          (CORS headers)
   ├── SecurityMiddleware      (HTTPS, HSTS)
   ├── WhiteNoiseMiddleware    (static files)
   ├── SessionMiddleware       (session handling)
   ├── CommonMiddleware        (URL normalization)
   ├── CsrfViewMiddleware      (CSRF protection)
   ├── AuthenticationMiddleware (user loading)
   └── AuditMiddleware         (custom: captures user/IP/UA for audit trail)
   │
   ▼
DRF Authentication: JWTAuthentication
   │
   ▼
DRF Permission: IsAuthenticated + custom RBAC
   │
   ▼
ViewSet → Serializer → Model → MySQL
   │
   ▼
Django Signals (pre_save/post_save/post_delete)
   └── AuditLog entry created automatically
   │
   ▼
JSON Response → Axios → React state update → UI re-render
```

### Separation of Concerns

- **Frontend**: Pure presentation, client-side routing, form validation, theming, i18n
- **Backend**: Business logic, data validation, RBAC enforcement, audit trail, risk scoring
- **Database**: Data persistence, referential integrity, indexing

---

## 3. Backend Breakdown (Django)

### 3.1 Project Structure

```
backend/
├── config/                          # Django project configuration
│   ├── settings.py                  # Main settings (179 lines)
│   ├── urls.py                      # Project-level URL routing
│   ├── wsgi.py                      # WSGI application entry
│   ├── asgi.py                      # ASGI application entry
│   └── db_backend/base.py           # Custom DB backend for PyMySQL
├── risks/                           # Single monolithic Django app
│   ├── models.py                    # All models (1,100+ lines)
│   ├── views.py                     # All viewsets & views (1,500+ lines)
│   ├── serializers.py               # All serializers (414 lines)
│   ├── urls.py                      # App-level URL routing (75 lines)
│   ├── admin.py                     # Admin configuration (300+ lines)
│   ├── permissions.py               # RBAC permission classes (213 lines)
│   ├── signals.py                   # Audit trail signals (251 lines)
│   ├── risk_engine.py               # Risk scoring engine (92 lines)
│   ├── migrations/                  # 12 migration files
│   └── management/commands/         # Custom management commands
│       ├── ensure_admin.py          # Create default admin accounts
│       ├── create_team.py           # Seed team/department structure
│       ├── setup_roles.py           # Initialize RBAC groups
│       ├── seed_data.py             # Generate demo data
│       ├── seed_full_demo.py        # Comprehensive demo dataset
│       ├── import_risk_library.py   # Import Risk Library from Excel
│       └── take_snapshot.py         # Capture RiskSnapshot for history
├── media/                           # User-uploaded files & logos
├── backups/                         # Database backup files
├── requirements.txt                 # Python dependencies
├── railway.json                     # Railway deployment config
└── manage.py                        # Django CLI
```

> **Note:** The entire backend uses a **single Django app** (`risks`). There is no multi-app separation; all models, views, and serializers live in one place.

### 3.2 Settings Configuration (Key Highlights)

**File:** `config/settings.py`

| Setting | Value | Notes |
|---------|-------|-------|
| `AUTH_USER_MODEL` | `risks.CRMSUser` | Custom user model with email login |
| `DATABASE` | MySQL via PyMySQL | `DATABASE_URL` in prod, local XAMPP in dev |
| `CONN_MAX_AGE` | 600 seconds | Connection pooling |
| `DEFAULT_AUTHENTICATION` | `JWTAuthentication` | All endpoints require JWT |
| `DEFAULT_PERMISSION` | `IsAuthenticated` | Authenticated-only by default |
| `DEFAULT_RENDERER` | `JSONRenderer` only | No browsable API in production |
| `PAGE_SIZE` | 20 | Default pagination |
| `JWT ACCESS_TOKEN_LIFETIME` | 60 minutes | |
| `JWT REFRESH_TOKEN_LIFETIME` | 7 days | With rotation + blacklisting |
| `CORS_ALLOW_ALL_ORIGINS` | `True` (dev) | Prod uses `CORS_ALLOWED_ORIGINS` env var |
| `STATIC_FILES` | WhiteNoise | Compressed manifest storage |

### 3.3 Database Schema — All Models

The database contains **17 application tables** (plus 11 Django internal tables). Here is the complete model map:

#### Administrative & User Management

**`Department`** (`departments`)
| Field | Type | Notes |
|-------|------|-------|
| `name` | CharField(100) | Department name |
| `code` | CharField(20), unique | Short code |
| `manager_name` | CharField, nullable | Department manager |

**`CRMSUser`** (`users`) — extends `AbstractUser`
| Field | Type | Notes |
|-------|------|-------|
| `email` | EmailField, unique | **USERNAME_FIELD** — login uses email |
| `full_name` | CharField(100) | Display name |
| `role` | CharField, choices | One of 7 roles (see RBAC section) |
| `department` | FK → Department, SET_NULL | Organizational unit |
| `phone` | CharField, blank | Contact number |
| `is_active` | BooleanField, default=True | Account status |
| `created_at` | DateTimeField, auto | Account creation date |

**7 User Roles:**
1. `admin` — System Administrator
2. `grc_manager` — GRC Manager / CISO
3. `governance_specialist` — Governance Specialist
4. `risk_analyst` — Risk Analyst
5. `risk_owner` — Risk Owner
6. `compliance_specialist` — Compliance Specialist
7. `auditor` — Auditor

---

#### Risk Assessment Criteria (Reference Tables)

**`LikelihoodCriteria`** (`likelihood_criteria`)
| Field | Type | Notes |
|-------|------|-------|
| `value` | IntegerField, **PK** | 1–5 scale |
| `name` | CharField(50) | e.g., "Rare", "Unlikely", "Possible", "Likely", "Almost Certain" |
| `description` | TextField | Detailed description |

**`ImpactCriteria`** (`impact_criteria`)
| Field | Type | Notes |
|-------|------|-------|
| `value` | IntegerField, **PK** | 1–5 scale |
| `name` | CharField(50) | e.g., "Negligible", "Minor", "Moderate", "Major", "Catastrophic" |
| `description` | TextField | Detailed description |

**`RiskMatrix`** (`risk_matrix`)
| Field | Type | Notes |
|-------|------|-------|
| `likelihood` | FK → LikelihoodCriteria | Row in matrix |
| `impact` | FK → ImpactCriteria | Column in matrix |
| `risk_level` | CharField, choices | "Low", "Medium", "High", "Critical", "Catastrophic" |
| `color_code` | CharField | Hex color for UI rendering |
| `action_required` | CharField | Recommended action text |
| **Computed** `score` | Property | `likelihood.value × impact.value` |
| **Constraint** | unique_together | `(likelihood, impact)` — 25 cells in a 5×5 matrix |

---

#### Asset Management

**`Asset`** (`assets`)
| Field | Type | Notes |
|-------|------|-------|
| `name` | CharField(200) | Asset name |
| `description` | TextField | Asset description |
| `environment` | CharField, choices | "On-Premises", "Cloud", "Hybrid" |
| `classification` | CharField, choices | "Public", "Restricted", "Confidential", "Top Secret" |
| `confidentiality` | IntegerField, 1–5 | CIA triad — Confidentiality rating |
| `integrity` | IntegerField, 1–5 | CIA triad — Integrity rating |
| `availability` | IntegerField, 1–5 | CIA triad — Availability rating |
| `owner` | FK → CRMSUser, SET_NULL | Asset owner |
| **Computed** `asset_value` | Property | `max(confidentiality, integrity, availability)` |

---

#### Risk Management Core

**`RiskLibrary`** (`risk_library`) — Reference catalog
| Field | Type | Notes |
|-------|------|-------|
| `risk_taxonomy` | CharField(255) | Risk category (e.g., "Infrastructure", "Application") |
| `tactical_risk` | CharField(255) | Specific risk type |
| `vulnerability` | TextField | Known vulnerability description |
| `risk_scenario` | TextField | Risk scenario description |

**`Risk`** (`basic_risks`) — Simple risk model
| Field | Type | Notes |
|-------|------|-------|
| `title` | CharField(255) | Risk title |
| `description` | TextField | Risk description |
| `risk_area` | CharField | Risk category |
| `inherent_impact` | FK → ImpactCriteria | Before controls |
| `inherent_likelihood` | FK → LikelihoodCriteria | Before controls |
| `inherent_score` | IntegerField, auto | `impact × likelihood` |
| `residual_impact` | FK → ImpactCriteria | After controls |
| `residual_likelihood` | FK → LikelihoodCriteria | After controls |
| `residual_score` | IntegerField, auto | After control effectiveness |
| `owner` | FK → CRMSUser | Risk owner |
| `assessor` | FK → CRMSUser | Risk assessor |
| `assets` | M2M → Asset | Affected assets |
| `risk_id` | CharField, unique, auto | Auto-generated identifier |

**`RiskRegister`** (`risk_register`) — **The primary enterprise risk register** (400+ lines)

This is the central model with 8 logical sections:

| Section | Fields | Purpose |
|---------|--------|---------|
| **1. Risk Identification** | `assets` (M2M), `associated_threats`, `associated_vulnerability`, `risk_title`, `risk_area`, `tactical_risk`, `description`, `threat_source` | What is the risk? |
| **2. Inherent Risk** | `inherent_impact` (FK), `inherent_likelihood` (FK), `inherent_score` (auto), `inherent_evaluation_status` | Raw risk before controls |
| **3. Current Controls** | `current_control_description`, `current_control_type`, `control_effectiveness` (0–100%) | What controls exist today? |
| **4. Residual Risk** | `residual_impact` (FK), `residual_likelihood` (FK), `residual_score` (auto), `residual_evaluation_status` | Risk after controls |
| **5. Assessor** | `assessed_by_primary` (FK), `assessed_by_secondary` (FK) | Who assessed this risk? |
| **6. Owner** | `owner_primary` (FK), `owner_secondary` (FK) | Who is accountable? |
| **7. Treatment Plan** | `action_plan`, `treatment_strategy` (Mitigate/Accept/Avoid/Transfer), `treatment_control_type`, `start_date`, `due_date` | How to address it? |
| **8. Metadata** | `risk_id`, `risk_unique_id` (CSR-1001), `source` (register/assessment), `assessment_batch`, `library_reference` (FK), `library_source` (FK), `risk_taxonomy`, `vulnerability`, `risk_scenario`, `created_at`, `updated_at` | Tracking & traceability |

**Key behaviors in `save()` method:**
- Auto-calculates `inherent_score = likelihood × impact`
- Auto-calculates `residual_score` from control effectiveness or residual likelihood × impact
- Auto-generates `risk_unique_id` in format `CSR-{max_id + 1}`

---

#### Treatment & Evidence

**`TreatmentPlan`** (`treatment_plan`)
| Field | Type | Notes |
|-------|------|-------|
| `risk` | FK → RiskRegister, SET_NULL | Linked risk |
| `action_item` | CharField(255) | Treatment action description |
| `assigned_to` | FK → CRMSUser, SET_NULL | Person responsible |
| `deadline` | DateField | Target completion date |
| `status` | CharField, choices | "Pending", "In Progress", "Completed" |

**`EvidenceFile`** (`evidence_files`)
| Field | Type | Notes |
|-------|------|-------|
| `risk` | FK → RiskRegister, CASCADE | Parent risk |
| `file_path` | CharField(500) | File location |
| `description` | CharField | File description |
| `uploaded_by` | FK → CRMSUser, SET_NULL | Uploader |

---

#### Governance & Compliance

**`ComplianceFramework`** (`compliance_frameworks`)
| Field | Type | Notes |
|-------|------|-------|
| `name` | CharField(200) | Framework name |
| `framework_type` | CharField, choices | NCA_ECC, SAMA_CSF, NIST_800_53, NIST_800_171, ISO_27001, CIS_CONTROLS, COBIT_2019 |
| `version` | CharField | Framework version |
| `description` | TextField | |
| `issuer` | CharField(200) | Issuing body |
| `official_url` | URLField | |
| `is_active` | BooleanField | |

**`SecurityControl`** (`security_controls`)
| Field | Type | Notes |
|-------|------|-------|
| `framework` | FK → ComplianceFramework, CASCADE | Parent framework |
| `control_code` | CharField(20) | e.g., "ECC-2-1-1" |
| `title` | CharField(500) | Control title |
| `description` | TextField | Detailed description |
| `domain` | CharField, choices | 14 domains (ACCESS, AUDIT, INCIDENT_RESPONSE, etc.) |
| `implementation_status` | CharField | IMPLEMENTED, PARTIAL, PLANNED, NOT_APPLICABLE |
| `control_family` | CharField | Grouping |
| `priority` | IntegerField, 1–5 | |
| `automated` | BooleanField | Whether control is automated |
| `parent_control` | FK → self, SET_NULL | Hierarchical nesting |
| **Constraint** | unique_together | `(framework, control_code)` |

**`PolicyDocument`** (`policy_documents`)
| Field | Type | Notes |
|-------|------|-------|
| `title` | CharField(200) | Document title |
| `policy_type` | CharField | policy, procedure, guideline, standard, regulation, framework |
| `status` | CharField | draft, review, approved, published, archived, deprecated |
| `version` / `previous_version` | CharField | Version tracking |
| `owner` / `approver` | FK → CRMSUser | Ownership chain |
| `department` | FK → Department | Owning department |
| `compliance_frameworks` | JSONField | Linked frameworks |
| `control_objectives` | JSONField | Linked controls |
| `file_attachment` | FileField | Uploaded document |
| `review_frequency` | CharField | annually, semi-annually, quarterly |
| `next_review_date` / `expiry_date` | DateField | Lifecycle management |
| `implementation_status` | CharField | Progress tracking |
| `related_risks` | M2M → RiskRegister | Risk mapping |
| `audit_score` / `compliance_score` | IntegerField, 0–100 | Scores |

---

#### Control Library (Reference Uploads)

**`ControlLibraryDocument`** — Framework document metadata
| Field | Type |
|-------|------|
| `name` | CharField(200) |
| `file_name` | CharField(255) |
| `file_type` | CharField(10) — xlsx/csv/pdf |
| `total_controls` | IntegerField |
| `uploaded_by` | FK → CRMSUser |

**`ControlLibraryEntry`** — Individual control rows from uploaded documents
| Field | Type |
|-------|------|
| `document` | FK → ControlLibraryDocument, CASCADE |
| `control_id` | CharField(100) |
| `title` | CharField(500) |
| `description` | TextField |
| `domain` | CharField(200) |
| `extra_fields` | JSONField — catch-all for unmapped columns |
| `row_number` | PositiveIntegerField |

---

#### Audit & Monitoring

**`AuditLog`** (`tbl_audit_log`)
| Field | Type | Notes |
|-------|------|-------|
| `user` | FK → CRMSUser, SET_NULL | Who performed the action |
| `action_type` | CharField | login, logout, create, update, delete, approve, reject, export, import, view, status_change |
| `object_type` | CharField | user, risk, asset, policy, compliance, evidence, exception, audit, system |
| `object_id` / `object_name` | CharField | Target entity |
| `description` | TextField | Human-readable description |
| `old_values` / `new_values` | JSONField | Before/after state for diffs |
| `ip_address` | GenericIPAddressField | Client IP (X-Forwarded-For aware) |
| `user_agent` | TextField | Browser user-agent |
| `timestamp` | DateTimeField | |
| **Indexes** | | `(user, timestamp)`, `(action_type, timestamp)`, `(object_type, object_id)` |

**`Notification`** (`notifications`)
| Field | Type |
|-------|------|
| `recipient` | FK → CRMSUser, CASCADE |
| `title` / `message` | CharField / TextField |
| `is_read` | BooleanField |
| `risk` | FK → RiskRegister, nullable |

**`RiskSnapshot`** (`risk_snapshots`)
| Field | Type | Notes |
|-------|------|-------|
| `snapshot_date` | DateField | Date of capture |
| `period_name` | CharField(50) | e.g., "Q1-2026" |
| `version_label` | CharField(100) | Optional label |
| `purpose` | CharField | quarterly_review, annual_review, external_audit, internal_audit, ad_hoc |
| `created_by` | FK → CRMSUser | |
| `total_risks` / `critical_risks` | IntegerField | Summary counts |
| `snapshot_data` | JSONField | Full serialized risk data + aggregated statistics |

---

### 3.4 Risk Scoring Engine

**File:** `risks/risk_engine.py`

```
Score = Likelihood (1-5) × Impact (1-5)    →    Range: 1-25
```

| Score Range | Level | Color | Action |
|-------------|-------|-------|--------|
| 1–3 | Very Low | Green | Accept |
| 4–9 | Low | Light Green | Monitor |
| 10–15 | Moderate | Orange | Respond |
| 16–20 | High | Red | Response Required |
| 21–25 | Catastrophic | Dark Red | Immediate Action |

**Residual score calculation:**
```
residual = ceil(inherent_score × (1 - control_effectiveness / 100))
minimum = 1
```
If `control_effectiveness` is 0–5 (legacy scale), it auto-converts to a percentage.

---

### 3.5 ViewSets & API Endpoints

#### Router-Registered ViewSets

| Prefix | ViewSet | Pagination | Key Features |
|--------|---------|-----------|--------------|
| `departments/` | DepartmentViewSet | Default (20) | Filter by name, code |
| `users/` | UserViewSet | Default (20) | Admin-only, filter by role/dept, password handling |
| `assets/` | AssetViewSet | **Disabled** | Filter by environment, classification, owner |
| `impact-criteria/` | ImpactCriteriaViewSet | Default | Read-only for non-admin |
| `likelihood-criteria/` | LikelihoodCriteriaViewSet | Default | Read-only for non-admin |
| `risk-matrix/` | RiskMatrixViewSet | Default | Read-only |
| `risks-basic/` | RiskViewSet | Default | Full CRUD, RBAC permissions |
| `risks/` | **RiskRegisterViewSet** | **Disabled** | Enterprise risk register — see below |
| `treatment-plans/` | TreatmentPlanViewSet | Default | Filter by risk, assignee, status; custom `my_tasks` and `overdue_only` actions |
| `risk-library/` | RiskLibraryViewSet | **Disabled** | Reference catalog |
| `evidence/` | EvidenceFileViewSet | Default | Filter by risk, uploader |
| `audit-logs/` | AuditLogViewSet | Default | **Read-only**, filter by user, action, type |
| `notifications/` | NotificationViewSet | Default | Auto-scoped to current user; `mark_all_read` action |
| `risk-snapshots/` | RiskSnapshotViewSet | **Disabled** | Custom `create_snapshot` and `compare` actions |
| `compliance-frameworks/` | ComplianceFrameworkViewSet | **Disabled** | Filter by type, active status |
| `security-controls/` | SecurityControlViewSet | **Disabled** | Filter by framework, domain, status |
| `policies/` | PolicyDocumentViewSet | Default | Filter by status, type, dept, priority |
| `control-library/` | ControlLibraryViewSet | Default | Document upload + entry listing |

#### RiskRegisterViewSet — Deep Dive

This is the most complex viewset:

- **Serializer routing:** Uses different serializers for create, update, list, and retrieve actions
- **Custom filters:**
  - `risk_level=critical` → `inherent_score >= 16`
  - `risk_level=high` → `inherent_score 10–15`
  - `risk_level=medium` → `inherent_score 5–9`
  - `risk_level=low` → `inherent_score <= 4`
  - `overdue_only=true` → `due_date < today AND status in ('Open', 'In Progress')`
  - `my_risks=true` → `owner_primary = current user`
- **Retrieve enhancement:** Adds `can_edit`, `can_delete`, `treatment_count`, `evidence_count` to response
- **Source filtering:** Excludes `source='assessment'` entries (those appear in AssessmentListView)

#### Direct Path Views (Non-Router)

| Method | Path | View | Purpose |
|--------|------|------|---------|
| POST | `/api/auth/token/` | CustomTokenObtainPairView | JWT login (accepts `username` field) |
| POST | `/api/auth/token/refresh/` | TokenRefreshView | Refresh JWT |
| POST | `/api/auth/token/verify/` | TokenVerifyView | Verify JWT validity |
| GET | `/api/auth/user/` | CurrentUserView | Get authenticated user profile |
| GET | `/api/dashboard/kpis/` | DashboardKPIs | Aggregated dashboard statistics |
| GET | `/api/threat-distribution/` | ThreatDistributionView | Threat landscape analytics |
| POST | `/api/risk-assessments/` | BulkRiskAssessmentView | Wizard: bulk risk submission |
| GET | `/api/assessments/` | AssessmentListView | List wizard-submitted assessments |
| GET | `/health/` | health_check | `{"status": "ok"}` for Railway health checks |

#### DashboardKPIs Response Shape

```json
{
  "risks": { "total", "critical", "high", "medium", "low", "distribution" },
  "status": { "open", "in_progress", "closed", "overdue" },
  "treatments": { "total", "completed", "pending", "overdue", "completion_rate" },
  "assets": { "total", "critical", "non_critical" },
  "users": { "total" },
  "recent_activity": { "new_risks", "new_treatments" },
  "metrics": { "average_inherent_score", "average_residual_score", "risk_reduction_rate" }
}
```

#### ThreatDistributionView Response Shape

```json
{
  "by_taxonomy": [{ "taxonomy", "short_name", "count", "avg_inherent_score", "avg_residual_score", "critical_count", "high_count" }],
  "radar_data": [{ "subject", "inherent", "residual", "fullMark": 100 }],
  "all_risks": [ /* flat list */ ],
  "total_risks", "total_critical", "total_high",
  "hotspot_taxonomy", "hotspot_avg_residual",
  "executive_summary": [ /* Arabic NLP recommendations */ ]
}
```

#### BulkRiskAssessmentView — Wizard Submission

Accepts a payload with metadata + an array of risks. For each risk:
1. Creates a `RiskRegister` entry with `source='assessment'` and a shared `assessment_batch` ID
2. Maps `risk_decision` to `treatment_strategy` (reduce→Mitigate, avoid→Avoid, etc.)
3. Creates a `TreatmentPlan` if `suggested_controls` + `target_date` are present
4. Returns `{ created: [ids], count: N, partial_errors: [] }` for partial failure support

---

### 3.6 Permissions (RBAC)

**File:** `risks/permissions.py`

| Permission Class | Who Can Access |
|-----------------|----------------|
| `IsAdminUser` | `is_staff` OR `is_superuser` OR `role == 'admin'` |
| `IsCISOUser` | `role == 'CISO'` |
| `IsGRCManager` | `role in ['GRC Manager', 'CISO']` |
| `IsGovernanceSpecialist` | `role == 'Governance Specialist'` |
| `IsRiskSpecialist` | `role == 'Risk Specialist'` |
| `IsRiskOwner` | `role == 'Risk Owner'` |
| `IsComplianceSpecialist` | `role == 'Compliance Specialist'` |
| `IsInternalAuditor` | `role == 'Internal Auditor'` |
| `CanReadRisk` | Admin + Leadership + all Specialists |
| `CanWriteRisk` | Admin + Specialists (Analysts, Owners) |
| `CanDeleteRisk` | Admin only |
| `CanApproveRisk` | Admin + Leadership (CISO, GRC Manager) |

---

### 3.7 Audit Trail (Signals + Middleware)

**File:** `risks/signals.py`

**AuditMiddleware** — Captures per-request context via thread-local storage:
- Authenticated user
- IP address (with `X-Forwarded-For` proxy support)
- User-Agent string

**Django Signals** — Automatically log all mutations:

| Signal | Trigger | Logged Models |
|--------|---------|--------------|
| `pre_save` | Before update | RiskRegister, Asset, TreatmentPlan, CRMSUser, EvidenceFile |
| `post_save` | After create/update | Same — logs `old_values`, `new_values`, `changed_fields` |
| `post_delete` | After delete | Same — logs deleted object state |

Every mutation is written to the `AuditLog` table with full before/after JSON diffs.

---

### 3.8 Management Commands

| Command | Purpose | Usage |
|---------|---------|-------|
| `ensure_admin` | Create default admin accounts | Auto-runs on Railway deploy |
| `create_team` | Seed team/department structure | Manual |
| `setup_roles` | Initialize RBAC role groups | Manual |
| `seed_data` | Generate demo data | Auto-runs on Railway deploy |
| `seed_full_demo` | Comprehensive demo dataset | Auto-runs on Railway deploy |
| `import_risk_library` | Import Risk Library from Excel | Manual |
| `take_snapshot` | Capture RiskSnapshot | `--period "Q1-2026" --purpose quarterly_review` |

**Railway startup command** (runs on every deploy):
```bash
python manage.py migrate --noinput &&
python manage.py ensure_admin &&
python manage.py seed_data &&
python manage.py seed_full_demo &&
gunicorn config.wsgi:application --bind 0.0.0.0:$PORT --workers 2 --timeout 120
```

---

## 4. Frontend Breakdown (React)

### 4.1 Project Structure

```
frontend/
├── src/
│   ├── main.jsx                     # React entry point
│   ├── App.jsx                      # Root component (RouterProvider)
│   ├── App.css                      # App-level styles
│   ├── index.css                    # Global Tailwind imports
│   ├── theme.js                     # Color constants
│   │
│   ├── routes/
│   │   └── index.jsx                # All route definitions
│   │
│   ├── context/                     # React Context providers
│   │   ├── AuthContext.jsx          # Authentication state
│   │   ├── AppContext.jsx           # Dashboard/risk data state
│   │   ├── BrandingContext.jsx      # Organization branding
│   │   ├── UIContext.jsx            # Theme + language
│   │   └── useUI.js                # UI context hook
│   │
│   ├── services/                    # API communication layer
│   │   ├── api.js                   # Main API service (1,272 lines)
│   │   ├── systemAPI.js             # Admin system APIs (314 lines)
│   │   ├── adminAPI.js              # Admin utilities (185 lines)
│   │   └── apiClient.js             # Axios client config
│   │
│   ├── pages/                       # Page-level components
│   │   ├── DashboardPage.jsx        # Main dashboard with KPIs
│   │   ├── RisksPage.jsx            # Risk register list
│   │   ├── RiskRegisterEntity.jsx   # Risk register detail (153KB)
│   │   ├── RiskAssessment.jsx       # Assessment wizard (57KB)
│   │   ├── RiskLibrary.jsx          # Risk library browser
│   │   ├── HeatmapPage.jsx          # Risk matrix heatmap
│   │   ├── RiskMaturityHistory.jsx  # Trend analysis
│   │   ├── ThreatLandscapeVisualization.jsx # Threat analytics
│   │   ├── CompliancePage.jsx       # Compliance controls
│   │   ├── NCACompliance.jsx        # NCA ECC dashboard
│   │   ├── AssetsPage.jsx           # Asset inventory
│   │   ├── PolicyManagement.jsx     # Policy documents
│   │   ├── EvidenceRepository.jsx   # Evidence files
│   │   ├── AuditLogsPage.jsx        # Audit trail viewer
│   │   ├── AuditPage.jsx            # Audit findings
│   │   ├── ReportsPage.jsx          # Report generation
│   │   ├── MyTasksPage.jsx          # User's assigned tasks
│   │   ├── NotificationsPage.jsx    # Notifications
│   │   ├── SettingsPage.jsx         # User settings
│   │   ├── LoginStandalone.jsx      # Login page
│   │   ├── OrgStructure.jsx         # Organization chart
│   │   ├── ManagementReviews.jsx    # Review tracking
│   │   ├── StrategyPage.jsx         # Strategic planning
│   │   ├── Forbidden403Page.jsx     # Access denied
│   │   └── admin/                   # Admin-only pages
│   │       ├── AdminDashboard.jsx
│   │       ├── UsersManagement.jsx  # User CRUD (36KB)
│   │       ├── DepartmentsManagement.jsx
│   │       ├── RoleManagement.jsx
│   │       ├── PermissionsMatrix.jsx # Permission grid (20KB)
│   │       ├── BackupManagement.jsx
│   │       ├── OrganizationSettings.jsx
│   │       ├── SystemSettings.jsx
│   │       ├── SystemHealthPage.jsx
│   │       └── SessionManagementPage.jsx
│   │
│   ├── components/                  # Reusable components
│   │   ├── layout/
│   │   │   ├── AppLayout.jsx        # Main layout wrapper
│   │   │   ├── AppSidebar.jsx       # Left navigation
│   │   │   └── AppNavbar.jsx        # Top header bar
│   │   ├── ui/
│   │   │   ├── PageCard.jsx         # Card container
│   │   │   ├── Button.jsx           # Styled button
│   │   │   ├── ExportButton.jsx     # Export data
│   │   │   ├── RiskBadge.jsx        # Risk level badge
│   │   │   ├── SeverityBadge.jsx    # Severity indicator
│   │   │   ├── StatCard.jsx         # KPI stat card
│   │   │   ├── Loading.jsx          # Loading state
│   │   │   ├── LoadingSpinner.jsx   # Spinner animation
│   │   │   ├── ErrorMessage.jsx     # Error display
│   │   │   ├── ThemeLanguageToggle.jsx # Theme/lang switcher
│   │   │   ├── SessionTimeoutAlert.jsx # Timeout warning
│   │   │   ├── ProtectedComponents.jsx # Permission-based render
│   │   │   ├── ProjectLogo.jsx      # Logo component
│   │   │   └── ToastContainer.jsx   # Toast notifications
│   │   ├── risks/
│   │   │   ├── RiskRegister.jsx
│   │   │   ├── RiskForm.jsx
│   │   │   ├── RiskFormEntity.jsx   # Enhanced form (19KB)
│   │   │   └── RiskTable.jsx
│   │   ├── dashboard/
│   │   │   └── Heatmap.jsx          # Risk matrix visualization
│   │   └── ErrorBoundary.jsx        # Error boundary
│   │
│   ├── hooks/                       # Custom React hooks
│   │   ├── useRBAC.js               # Role-based access checks
│   │   ├── useApiError.js           # API error handling
│   │   ├── useErrorHandler.js       # Generic error handling
│   │   └── useToast.js              # Toast notifications
│   │
│   ├── constants/
│   │   ├── roles.js                 # Role definitions & hierarchy
│   │   └── rbac.js                  # Permission mappings
│   │
│   ├── utils/
│   │   ├── security.js              # Security utilities (624 lines)
│   │   ├── riskEngine.js            # Client-side risk calculations
│   │   ├── pdfGenerator.js          # PDF report generation
│   │   └── securityEnhanced.js      # Extended security features
│   │
│   ├── locales/
│   │   └── translations.js          # Arabic/English translations (200+ keys)
│   │
│   └── data/
│       └── mockData.js              # Fallback mock data
│
├── dist/                            # Production build output
├── .env.local                       # VITE_API_URL=http://127.0.0.1:8000/api
├── vite.config.js                   # Vite + React + Tailwind
├── vercel.json                      # SPA rewrites + cache headers
├── eslint.config.js                 # ESLint configuration
└── package.json                     # Dependencies & scripts
```

### 4.2 Routing Structure

**File:** `routes/index.jsx`

The app uses `createBrowserRouter` from React Router v7 with two wrapper components:
- **`ProtectedRoute`** — Checks `isAuthenticated` from AuthContext
- **`AdminProtectedRoute`** — Checks `is_admin`, `is_superuser`, or `role === 'admin'`

```
Public Routes:
  /login                         → LoginStandalone
  /403                           → Forbidden403Page

Protected Routes (authenticated users):
  / (AppLayout wrapper)
  ├── /dashboard                 → DashboardPage
  ├── /tasks                     → MyTasksPage
  ├── /risks
  │   ├── /risks/register        → RiskRegisterEntity
  │   ├── /risks/new             → RiskForm (create)
  │   ├── /risks/library         → RiskLibrary
  │   ├── /risks/assessment      → RiskAssessment (wizard)
  │   ├── /risks/exceptions      → RiskExceptions
  │   ├── /risks/matrix          → HeatmapPage
  │   ├── /risks/heatmap         → HeatmapPage
  │   ├── /risks/history         → RiskMaturityHistory
  │   └── /risks/threat-landscape → ThreatLandscapeVisualization
  ├── /compliance
  │   ├── /compliance/ecc        → NCACompliance
  │   ├── /compliance/frameworks → CompliancePage
  │   ├── /compliance/controls   → CompliancePage
  │   ├── /compliance/evidence   → EvidenceRepository
  │   └── /compliance/audit      → AuditPage
  ├── /governance
  │   ├── /governance/policies   → PolicyManagement
  │   ├── /governance/structure  → OrgStructure
  │   ├── /governance/strategy   → StrategyPage
  │   ├── /governance/committees → CommitteesPage
  │   └── /governance/reviews    → ManagementReviews
  ├── /library                   → LibraryPage
  ├── /assets                    → AssetsPage
  ├── /reports                   → ReportsPage
  ├── /audit-logs                → AuditLogsPage
  ├── /settings                  → SettingsPage
  └── /notifications             → NotificationsPage

Admin Routes (admin users only):
  /admin (AdminLayout wrapper)
  ├── /admin/dashboard           → AdminDashboard
  ├── /admin/users               → UsersManagement
  ├── /admin/groups              → GroupManagement
  ├── /admin/roles               → RoleManagement
  ├── /admin/permissions         → PermissionsMatrix
  ├── /admin/backup              → BackupManagement
  ├── /admin/settings            → SystemSettings
  ├── /admin/organization        → OrganizationSettings
  ├── /admin/departments         → DepartmentsManagement
  ├── /admin/health              → SystemHealthPage
  └── /admin/sessions            → SessionManagementPage
```

### 4.3 State Management — React Context API

The application uses **4 context providers** (no Redux):

#### AuthContext (`context/AuthContext.jsx`)

| State | Type | Description |
|-------|------|-------------|
| `user` | Object | Current authenticated user |
| `roles` | Array | User's role(s) |
| `isAuthenticated` | Boolean | Authentication status |
| `loading` | Boolean | Loading state |
| `error` | String | Error message |

| Method | Description |
|--------|-------------|
| `login(credentials)` | Authenticate with username/password → store JWT |
| `logout()` | Clear session, tokens, redirect to login |
| `hasPermission(perm)` | Check specific permission |
| `hasMinimumRole(role)` | Check role hierarchy level |
| `canAccessRoute(route)` | Check route-level access |
| `hasAnyRole(roles)` | Check against multiple roles |
| `getRoleDisplayName(role)` | Get human-readable role name |

**Token handling:** Validates JWT format (3 dot-separated parts), decodes payload, checks expiration. Lenient mode — assumes valid if format is correct.

#### AppContext (`context/AppContext.jsx`)

| State | Type | Description |
|-------|------|-------------|
| `assets` | Array | All assets |
| `library` | Array | Risk library entries |
| `risks` | Array | Risk register entries |
| `controls` | Array | Security controls |
| `treatments` | Array | Treatment plans |
| `apiConnected` | Boolean | API reachability |
| `loading` | Boolean | Data loading state |
| `overdueCount` | Number | Overdue items count |

| Method | Description |
|--------|-------------|
| `fetchInitialData()` | Parallel-load all dashboard data via `Promise.allSettled()` |
| `addToLibrary(entry)` | Create risk library item |
| `addRiskToRegister()` | Create new risk |
| `onRiskStatusChange(id, status)` | Update risk status |
| `updateRisk(risk)` | Update existing risk |

**Fallback behavior:** If API calls fail, falls back to mock data from `data/mockData.js`.

#### UIContext (`context/useUI.js`)

| State | Type | Description |
|-------|------|-------------|
| `theme` | `'dark'` \| `'light'` | Current theme |
| `lang` | `'ar'` \| `'en'` | Current language |
| `isRtl` | Boolean | RTL layout mode |

| Method | Description |
|--------|-------------|
| `toggleTheme()` | Switch dark ↔ light |
| `toggleLang()` | Switch Arabic ↔ English |
| `t(key, fallback)` | Translation lookup |

Persists to `localStorage` as `crms_theme` and `crms_lang`.

#### BrandingContext (`context/BrandingContext.jsx`)

| State | Type | Description |
|-------|------|-------------|
| `branding.organization_name` | String | Org display name |
| `branding.organization_logo` | String \| null | Logo URL |
| `branding.session_timeout` | Number | Session timeout (minutes) |

### 4.4 API Communication Layer

**File:** `services/api.js` (1,272 lines)

**Axios Instance Configuration:**
- Base URL: `VITE_API_URL` env var (defaults to `http://localhost:8000/api` in dev, Railway URL in prod)
- Timeout: 10 seconds
- Content-Type: `application/json`

**Request Interceptor:** Attaches `Authorization: Bearer <token>` from SecureStorage on every request.

**Response Interceptor:**
- `401` → Clears storage, redirects to `/login`
- `403` → Forbidden error handling
- `404` → Not found handling
- `500` → Server error handling
- Network errors → Connection failure handling

**API Modules:**

| Module | Endpoint Base | Key Functions |
|--------|-------------|---------------|
| `authAPI` | `/api/token/`, `/api/user/` | login, refreshToken, logout, getCurrentUser, verifyToken |
| `riskRegisterAPI` | `/api/risks/` | getAll, getById, create, patch, update, delete, getByCriticalLevel, getMyRisks, getOverdue |
| `riskAPI` | `/api/risks/` | getRisks, getRisk, createRisk, updateRisk, deleteRisk |
| `assetAPI` | `/api/assets/` | getAssets, createAsset, updateAsset, deleteAsset, getCriticalAssets |
| `libraryAPI` | `/api/risk-library/` | getLibraryItems, createLibraryItem, searchByCategory |
| `treatmentAPI` | `/api/treatment-plans/` | getTreatments, getMyTreatments, createTreatment, updateTreatment |
| `complianceAPI` | `/api/compliance-frameworks/`, `/api/security-controls/` | getFrameworks, getControls, updateControl, getPolicies |
| `criteriaAPI` | `/api/likelihood-criteria/`, `/api/impact-criteria/` | getLikelihoodCriteria, getImpactCriteria |
| `notificationAPI` | `/api/notifications/` | getAll, markRead, markAllRead, delete |
| `snapshotAPI` | `/api/risk-snapshots/` | getAll, createSnapshot, compare, delete |
| `threatLandscapeAPI` | `/api/threat-distribution/` | getDistribution |
| `controlLibraryAPI` | `/api/control-library/` | getDocuments, getEntries, upload, deleteDocument |
| `riskAssessmentAPI` | `/api/risk-assessments/` | createAssessment, getAssessments |

**Utility Functions:**
- `apiUtils.transformRiskData(apiRisk)` — Transforms backend risk to frontend shape
- `apiUtils.transformAssetData(apiAsset)` — Transforms backend asset to frontend shape
- `apiUtils.unwrapList(response)` — Extracts `results` array from paginated responses
- `isTokenExpired()` — Checks JWT expiration client-side
- `handleApiError(error)` — Structured error handling with user-friendly messages

### 4.5 Internationalization (i18n)

**Approach:** Custom implementation (no external i18n library)

**File:** `locales/translations.js`

| Feature | Details |
|---------|---------|
| Languages | Arabic (`ar`) — default, English (`en`) |
| Translation keys | 200+ keys covering all UI text |
| RTL support | Automatic `dir="rtl"` on `<html>` when Arabic is active |
| Font switching | Arabic uses Cairo font family |
| Storage | `localStorage` key: `crms_lang` |
| Access | `const { t } = useUI(); t('key', 'fallback')` |

Covers: navigation, page titles, form labels, actions, risk terminology, compliance terms, dashboard metrics, error messages.

### 4.6 Theming

**CSS Framework:** Tailwind CSS 4.1.18

| Feature | Details |
|---------|---------|
| Dark mode | `.dark` class on `<html>` element |
| Light palette | Slate 50–100 backgrounds |
| Dark palette | Slate 900–950 backgrounds |
| Primary color | `#2563eb` (Blue-700) |
| Success | `#10b981` (Green-600) |
| Warning | `#f59e0b` (Yellow-500) |
| Danger | `#ef4444` (Red-600) |
| Persistence | `localStorage` key: `crms_theme` |

---

## 5. Authentication & Security

### 5.1 Authentication Flow

```
┌──────────────┐      POST /api/auth/token/      ┌──────────────┐
│              │  ──── { username, password } ───► │              │
│   React SPA  │                                   │ Django + JWT │
│              │  ◄─── { access, refresh } ──────  │              │
└──────┬───────┘                                   └──────────────┘
       │
       │  Store in SecureStorage (Base64 encoded)
       │  Fetch user profile: GET /api/auth/user/
       │  Store user object + roles
       ▼
┌──────────────┐
│  Subsequent  │  ──── Authorization: Bearer <access_token>
│  API Calls   │  ◄─── JSON response or 401 (triggers logout)
└──────────────┘
```

**JWT Token Lifetimes:**
- Access token: **60 minutes**
- Refresh token: **7 days**
- Token rotation: **Enabled** (old refresh tokens blacklisted)

### 5.2 Session Management

**File:** `utils/security.js`

| Feature | Value |
|---------|-------|
| Inactivity timeout | 30 minutes |
| Warning before timeout | 5 minutes |
| Activity tracking | Mouse, keyboard, scroll, touch events |
| Storage | `session_start`, `last_activity` in SecureStorage |
| On timeout | Auto-logout, redirect to `/login` |

### 5.3 Frontend Security Utilities

**SecureStorage** — localStorage wrapper with Base64 encoding/decoding:
```javascript
SecureStorage.setItem(key, value)  // Encodes to Base64
SecureStorage.getItem(key)         // Decodes from Base64
SecureStorage.removeItem(key)
SecureStorage.clear()              // Full cleanup on logout
```

**Input Sanitization:**
- Text: Removes `<>` characters
- URLs: Validates with `URL` constructor
- Emails: Regex validation
- Numbers: Strips non-numeric characters
- Filenames: Prevents path traversal (`../`)
- Usernames: Restricts to alphanumeric + underscore

**Password Validation Rules:**
- Minimum 8 characters
- At least 1 uppercase letter
- At least 1 lowercase letter
- At least 1 number
- Custom error messages in Arabic

**Client-Side Rate Limiting:**
| Action | Limit |
|--------|-------|
| Login | 5 attempts per 15 minutes |
| Register | 3 attempts per 10 minutes |
| Export | 10 per 5 minutes |
| Upload | 5 per 10 minutes |

**Content Security Policy (meta tag):**
```
default-src: 'self'
script-src: 'self' 'unsafe-inline'
style-src: 'self' 'unsafe-inline'
img-src: 'self' data: https:
connect-src: 'self' http://127.0.0.1:8000
```

### 5.4 Backend Security

| Layer | Implementation |
|-------|---------------|
| Authentication | JWT (SimpleJWT) — every endpoint requires valid token |
| Authorization | Custom RBAC permission classes per viewset action |
| CORS | Allow-all in dev; restricted origins in production |
| CSRF | Django CsrfViewMiddleware (for non-API requests) |
| XSS | DRF JSONRenderer only (no HTML rendering) |
| Clickjacking | X-Frame-Options via XFrameOptionsMiddleware |
| Audit Trail | All model mutations logged with user/IP/timestamp/diffs |
| Password Hashing | Django's default PBKDF2 |

### 5.5 Role-Based Access Control (RBAC)

**Role Hierarchy (frontend `roles.js`):**

| Role | Level | Access Scope |
|------|-------|-------------|
| `admin` | 100 | Full system access |
| `grc_manager` | 90 | GRC management, approvals |
| `governance_specialist` | 80 | Governance documents, policies |
| `risk_analyst` | 70 | Risk CRUD, assessments |
| `compliance_specialist` | 60 | Compliance controls |
| `auditor` | 50 | Read-only audit access |
| `risk_owner` | 40 | Own risks only |

**Backend permission enforcement:**

| Action | Required Permission |
|--------|-------------------|
| Read risks | `CanReadRisk` — Admin, Leadership, all Specialists |
| Create/Update risks | `CanWriteRisk` — Admin, Analysts, Owners |
| Delete risks | `CanDeleteRisk` — Admin only |
| Approve risks | `CanApproveRisk` — Admin, CISO, GRC Manager |
| User management | `IsAdminUser` — Admin only |

**Frontend route protection:**

| Route Scope | Protection Mechanism |
|-------------|---------------------|
| `/login` | Public |
| `/dashboard`, `/risks/*`, etc. | `ProtectedRoute` — requires `isAuthenticated` |
| `/admin/*` | `AdminProtectedRoute` — requires admin role |
| Sidebar menu items | `useRBAC` hook filters visible items by role |
| Individual UI actions | `ProtectedComponents` wrapper hides buttons by permission |

---

## 6. Dependencies & Configurations

### 6.1 Backend Dependencies (`requirements.txt`)

| Package | Version | Role |
|---------|---------|------|
| **Django** | 4.2.28 | Web framework |
| **djangorestframework** | 3.16.1 | REST API toolkit |
| **djangorestframework-simplejwt** | 5.4.0 | JWT token authentication |
| **django-cors-headers** | 4.9.0 | CORS header management |
| **django-filter** | 23.5 | Declarative filtering for DRF viewsets |
| **django-extensions** | 4.1 | Dev utilities (shell_plus, show_urls, etc.) |
| **PyMySQL** | 1.1.2 | Pure-Python MySQL database adapter |
| **cryptography** | 44.0.2 | MySQL 8+ authentication support |
| **dj-database-url** | 2.2.0 | Parse DATABASE_URL for cloud deployments |
| **gunicorn** | 21.2.0 | Production WSGI HTTP server |
| **whitenoise** | 6.7.0 | Serve static files without Nginx |
| **openpyxl** | 3.1.5 | Read/write Excel (.xlsx) files |
| **pdfplumber** | 0.11.9 | Parse PDF documents |
| **Faker** | 40.5.1 | Generate realistic seed data |
| **requests** | 2.32.5 | HTTP client (for external APIs) |
| **asgiref** | 3.11.1 | ASGI compatibility layer |
| **sqlparse** | 0.5.5 | SQL formatting (Django dependency) |
| **tzdata** | 2025.3 | Timezone database |
| **certifi** | 2026.1.4 | CA certificate bundle |
| **charset-normalizer** | 3.4.4 | Character encoding detection |
| **idna** | 3.11 | Internationalized domain names |
| **urllib3** | 2.6.3 | HTTP connection pooling |
| **et_xmlfile** | 2.0.0 | XML file handling (openpyxl dependency) |

### 6.2 Frontend Dependencies (`package.json`)

**Production Dependencies:**

| Package | Version | Role |
|---------|---------|------|
| **react** | ^19.2.0 | UI component framework |
| **react-dom** | ^19.2.0 | React DOM renderer |
| **react-router-dom** | ^7.0.0 | Client-side routing |
| **axios** | ^1.13.5 | HTTP client for API calls |
| **recharts** | ^3.7.0 | Data visualization charts |
| **lucide-react** | ^0.563.0 | Modern icon library |
| **@heroicons/react** | ^2.2.0 | Heroicons UI |
| **dompurify** | ^3.3.1 | XSS prevention (HTML sanitization) |
| **jspdf** | ^4.2.0 | Client-side PDF generation |
| **html2canvas** | ^1.4.1 | Screenshot HTML elements for reports |
| **xlsx** | ^0.18.5 | Excel file read/write |

**Dev Dependencies:**

| Package | Version | Role |
|---------|---------|------|
| **vite** | ^7.3.1 | Build tool and dev server |
| **@vitejs/plugin-react** | ^5.1.1 | React Fast Refresh for Vite |
| **tailwindcss** | ^4.1.18 | Utility-first CSS framework |
| **@tailwindcss/vite** | ^4.1.18 | Tailwind integration for Vite |
| **eslint** | ^9.39.1 | JavaScript linting |
| **eslint-plugin-react-hooks** | ^7.0.1 | React hooks linting rules |
| **eslint-plugin-react-refresh** | ^0.4.24 | React Refresh linting |
| **@eslint/js** | ^9.28.0 | ESLint core config |
| **globals** | ^16.1.0 | Global variables for ESLint |

### 6.3 Key Configuration Files

| File | Purpose |
|------|---------|
| `backend/config/settings.py` | Django settings (DB, auth, CORS, middleware, JWT) |
| `backend/railway.json` | Railway deploy config (start command, health check) |
| `frontend/.env.local` | `VITE_API_URL=http://127.0.0.1:8000/api` |
| `frontend/vite.config.js` | Vite + React + Tailwind plugin config |
| `frontend/vercel.json` | SPA rewrites, cache headers for static assets |
| `frontend/eslint.config.js` | ESLint rules |

---

## 7. Core Workflows

### 7.1 Workflow: Creating a Risk (End-to-End Trace)

This traces the complete lifecycle of creating a new risk from the Risk Register page.

#### Step 1: User Opens Risk Form (Frontend)

```
User clicks "Add Risk" button on RiskRegisterEntity page
  → React Router navigates to /risks/new
  → RiskForm component mounts
  → useEffect() calls:
      - criteriaAPI.getLikelihoodCriteria()  → GET /api/likelihood-criteria/
      - criteriaAPI.getImpactCriteria()      → GET /api/impact-criteria/
      - assetAPI.getAssets()                 → GET /api/assets/
      - userAPI.getUsers()                   → GET /api/users/
      - libraryAPI.getLibraryItems()         → GET /api/risk-library/
  → Populates dropdowns with reference data
```

#### Step 2: User Fills Out Form & Submits

```
User fills: title, description, assets, threat, vulnerability,
            inherent_likelihood (1-5), inherent_impact (1-5),
            current_controls, control_effectiveness,
            treatment_strategy, action_plan, due_date,
            owner_primary, assessed_by_primary

User clicks "Save"
  → Frontend validation (required fields, score ranges)
  → riskRegisterAPI.create(formData)
  → Axios sends: POST /api/risks/
      Headers: { Authorization: "Bearer <jwt_token>", Content-Type: "application/json" }
      Body: { risk_title: "...", inherent_impact: 4, inherent_likelihood: 3, ... }
```

#### Step 3: Request Hits Django (Backend)

```
Railway Proxy → Gunicorn
  → CorsMiddleware (adds CORS headers)
  → SecurityMiddleware
  → WhiteNoiseMiddleware (skip — not a static file)
  → AuthenticationMiddleware
  → AuditMiddleware (captures user, IP, user-agent into thread-local)
```

#### Step 4: DRF Authentication & Permission Check

```
JWTAuthentication:
  → Extracts Bearer token from Authorization header
  → Decodes JWT, validates signature + expiration
  → Loads CRMSUser from token payload
  → Sets request.user

RiskRegisterViewSet.permission_classes:
  → Checks CanWriteRisk (user must be admin, risk_analyst, or risk_owner)
  → If denied → returns 403 Forbidden
```

#### Step 5: Serializer Validation

```
RiskRegisterViewSet.get_serializer_class()
  → action == 'create' → returns RiskRegisterCreateSerializer

RiskRegisterCreateSerializer.is_valid():
  → Validates all fields against model constraints
  → Validates FK references (impact/likelihood/owner exist)
  → Validates choice fields (treatment_strategy in allowed values)
```

#### Step 6: Model Save (Business Logic)

```
RiskRegister.save() executes:
  1. inherent_score = inherent_likelihood.value × inherent_impact.value
     Example: 3 × 4 = 12

  2. If control_effectiveness provided (e.g., 60%):
       residual_score = ceil(12 × (1 - 0.60)) = ceil(4.8) = 5
     Else if residual_likelihood and residual_impact provided:
       residual_score = residual_likelihood.value × residual_impact.value

  3. If risk_unique_id not set:
       risk_unique_id = "CSR-" + (max existing ID + 1)
       Example: "CSR-1042"

  4. MySQL INSERT into risk_register table
```

#### Step 7: Audit Trail (Django Signals)

```
post_save signal fires for RiskRegister:
  → AuditMiddleware provides: user, IP, user-agent
  → Signal handler creates AuditLog entry:
      {
        user: <current_user>,
        action_type: "create",
        object_type: "risk",
        object_id: "1042",
        object_name: "CSR-1042: Unauthorized Access to Cloud DB",
        description: "Created risk: CSR-1042",
        old_values: null,
        new_values: { "risk_title": "...", "inherent_score": 12, ... },
        ip_address: "192.168.1.100",
        user_agent: "Mozilla/5.0...",
        timestamp: "2026-02-26T14:30:00Z"
      }
```

#### Step 8: Response Returns to Frontend

```
DRF serializes the created RiskRegister instance:
  → RiskRegisterCreateSerializer.to_representation()
  → JSON response with status 201 Created:
      {
        "id": 1042,
        "risk_unique_id": "CSR-1042",
        "risk_title": "Unauthorized Access to Cloud DB",
        "inherent_score": 12,
        "inherent_level": "Moderate",
        "residual_score": 5,
        "residual_level": "Low",
        "treatment_strategy": "Mitigate",
        ...
      }

Axios response interceptor:
  → Passes through (status 2xx)

React handler:
  → Shows success toast notification
  → Navigates back to /risks/register
  → RiskRegisterEntity re-fetches risk list
  → New risk appears in the table
```

---

### 7.2 Workflow: Risk Assessment Wizard (Bulk Submission)

```
1. User navigates to /risks/assessment → RiskAssessment page
2. Wizard collects:
   - Assessment metadata (type, date, assessor, asset)
   - Multiple risks with inherent/residual scores, controls, decisions
3. Frontend submits: POST /api/risk-assessments/
4. BulkRiskAssessmentView:
   - Validates each risk in the array
   - Creates RiskRegister entries with source='assessment' and shared assessment_batch
   - Creates TreatmentPlan if suggested_controls + target_date present
   - Returns { created: [ids], count: N, partial_errors: [] }
5. Assessment appears in /api/assessments/ grouped by batch
```

### 7.3 Workflow: Dashboard Load

```
1. User navigates to /dashboard → DashboardPage mounts
2. AppContext.fetchInitialData() fires:
   - GET /api/dashboard/kpis/        → Risk counts, status breakdown, treatment metrics
   - GET /api/risks/                 → Full risk register
   - GET /api/assets/                → Asset inventory
   - GET /api/treatment-plans/       → Treatment plans
   - GET /api/risk-library/          → Risk library
   - GET /api/risk-matrix/           → 5×5 risk matrix
3. All calls use Promise.allSettled() for parallel loading
4. DashboardKPIs view also generates overdue notifications (idempotent)
5. React renders: KPI cards, risk heatmap, trend charts, recent activity
```

### 7.4 Workflow: Risk Snapshot Comparison

```
1. Admin creates snapshot: POST /api/risk-snapshots/ with period_name, purpose
2. take_snapshot command (or view) serializes all current risks + aggregated stats into JSON
3. Later, user compares: GET /api/risk-snapshots/{id}/compare/
4. Backend diffs snapshot_data against current risks:
   - Classifies changes: improved, worsened, closed, new_risks, removed, unchanged
   - Returns comparison data for trend visualization
5. Frontend renders comparison charts on RiskMaturityHistory page
```

---

## Appendix: Complete API Endpoint Map

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/token/` | No | JWT login |
| POST | `/api/auth/token/refresh/` | No | Refresh JWT |
| POST | `/api/auth/token/verify/` | No | Verify JWT validity |
| GET | `/api/auth/user/` | Yes | Current user profile |
| GET | `/health/` | No | Health check |
| GET/POST | `/api/departments/` | Yes | List/Create departments |
| GET/PUT/DELETE | `/api/departments/{id}/` | Yes | CRUD department |
| GET/POST | `/api/users/` | Admin | List/Create users |
| GET/PUT/DELETE | `/api/users/{id}/` | Admin | CRUD user |
| GET/POST | `/api/assets/` | Yes | List/Create assets |
| GET/PUT/DELETE | `/api/assets/{id}/` | Yes | CRUD asset |
| GET | `/api/impact-criteria/` | Yes | List impact criteria (1-5) |
| GET | `/api/likelihood-criteria/` | Yes | List likelihood criteria (1-5) |
| GET | `/api/risk-matrix/` | Yes | Get 5×5 risk matrix |
| GET/POST | `/api/risks-basic/` | Yes | Basic risk CRUD |
| GET/POST | `/api/risks/` | Yes | Risk register CRUD |
| GET/PATCH/DELETE | `/api/risks/{id}/` | Yes | Single risk operations |
| GET/POST | `/api/treatment-plans/` | Yes | Treatment plan CRUD |
| GET/PATCH/DELETE | `/api/treatment-plans/{id}/` | Yes | Single plan operations |
| GET | `/api/treatment-plans/my_tasks/` | Yes | Current user's tasks |
| GET | `/api/risk-library/` | Yes | Risk library catalog |
| GET/POST | `/api/evidence/` | Yes | Evidence file CRUD |
| GET | `/api/audit-logs/` | Yes | Audit log (read-only) |
| GET | `/api/notifications/` | Yes | User notifications |
| POST | `/api/notifications/mark_all_read/` | Yes | Mark all read |
| GET/POST | `/api/risk-snapshots/` | Yes | Risk snapshots |
| GET | `/api/risk-snapshots/{id}/compare/` | Yes | Snapshot comparison |
| GET/POST | `/api/compliance-frameworks/` | Yes | Compliance frameworks |
| GET/POST | `/api/security-controls/` | Yes | Security controls |
| GET/POST | `/api/policies/` | Yes | Policy documents |
| GET/POST | `/api/control-library/` | Yes | Control library documents |
| GET | `/api/dashboard/kpis/` | Yes | Dashboard KPIs |
| GET | `/api/threat-distribution/` | Yes | Threat landscape data |
| POST | `/api/risk-assessments/` | Yes | Bulk assessment wizard |
| GET | `/api/assessments/` | Yes | List assessments by batch |
