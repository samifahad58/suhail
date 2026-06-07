# Compliance System Reference

> **Purpose:** single source of truth for the compliance module. Every claim
> here is anchored to a file path + approximate line number — open the file
> before trusting the reference.
>
> **Adjacent docs (do not re-summarise here):**
> - [`docs/phase-3-audit.md`](phase-3-audit.md) — per-framework data-source breakdown
> - [`docs/iso-migration-dependencies-audit.md`](iso-migration-dependencies-audit.md) — what depends on `SecurityControl` for ISO data
>
> **Convention:** ⚠️ marks an unverified item that needs a manual check.

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Architecture Overview](#2-architecture-overview)
3. [Data Layer](#3-data-layer)
4. [Backend Layer](#4-backend-layer)
5. [Frontend Layer](#5-frontend-layer)
6. [Business Logic & Rules](#6-business-logic--rules)
7. [Integration Points](#7-integration-points)
8. [Current State Matrix](#8-current-state-matrix)
9. [Known Technical Debt](#9-known-technical-debt)
10. [Glossary](#10-glossary)

---

## 1. Executive Summary

**What is the compliance section?** A module for managing regulatory cyber-security frameworks (NCA ECC, NIST CSF, ISO 27001, SAMA CSF, …), their controls, the evidence proving each control is implemented, and the gap reports that summarise organisational maturity.

**User personas (inferred from `permissions.py:10-18`):**

| Role (DB key) | Compliance-section permissions |
|---|---|
| `admin` | full access |
| `grc_manager` | full access (writes via `CanManageEvidence`) |
| `compliance_specialist` | reads + writes evidence (via `CanManageEvidence`) |
| `governance_specialist` | reads (via `IsAuthenticated`) |
| `auditor` | reads + queries for audit findings |
| `risk_analyst`, `risk_owner` | reads only |

**Five headline numbers (live DB at audit time):**

| Metric | Count |
|---|---|
| Active frameworks | **11** (`ComplianceFramework.objects.filter(is_active=True)`) |
| `ComplianceControl` rows (modern hierarchy) | **1,283** |
| `SecurityControl` rows (legacy flat) | **326** |
| `Evidence` rows (active) | **6** (demo seed) |
| `ControlEvidence` link rows | **16** |

**Models, endpoints, components at a glance:**

| Surface | Count |
|---|---|
| Models in `risks/models/compliance.py` | **10** classes (see §3) |
| Distinct API endpoint paths | **~30** under `/api/compliance-*`, `/api/security-controls/*`, `/api/ecc-*`, `/api/evidence/*` (see §4.2) |
| Frontend components in `components/compliance/` | **8** (see §5.2) |
| Frontend pages under `/compliance/*` | **5** (see §5.1) |

**System health snapshot:**

| Capability | Status | Notes |
|---|---|---|
| Framework view (NCA-modern × 7, NIST, SAMA) | ✅ Production | Phase 3 unified renderer |
| Framework view (ISO 27001) | ✅ Production (via adapter) | Backend still on `SecurityControl` — see Phase 3.5 |
| Framework view (NCA ECC) | ⚠️ Mock layer | `ECC_DOMAINS` frontend constant; DB rows ignored |
| Evidence linking (ComplianceControl) | ✅ Production | Phase 1 |
| Evidence linking (SecurityControl / ISO / ECC) | ❌ Disabled | Placeholder UI; awaits Phase 3.5 migration |
| Evidence Repository page | ✅ Production | Phase 2 |
| Gap Analysis page | ✅ Production | Cross-source via `GapAnalysisView` |
| Statement of Applicability page | ⚠️ Legacy | SC-only; SoA fields not on `ComplianceControl` |

---

## 2. Architecture Overview

### 2.1 High-level component diagram

```mermaid
flowchart TB
  subgraph DB[MariaDB / MySQL]
    F[(compliance_frameworks)]
    D[(compliance_domains)]
    SD[(compliance_subdomains)]
    CC[(compliance_controls)]
    SC[(security_controls)]
    EV[(evidence_repository)]
    CEV[(control_evidence_links)]
    SCEV[(control_evidences <legacy>)]
  end

  subgraph Backend[Django · DRF]
    M[models/compliance.py]
    S[serializers/compliance.py]
    V[views/compliance_views.py]
    SIG[signals.py]
    PERM[permissions.py · CanManageEvidence]
  end

  subgraph API[HTTP API]
    EP1[/api/compliance-frameworks/]
    EP2[/api/ecc-controls/]
    EP3[/api/security-controls/]
    EP4[/api/compliance-evidence/]
    EP5[/api/compliance-controls/:id/evidence/]
    EP6[/api/gap-analysis/]
  end

  subgraph Frontend[React · Vite]
    PG[pages/NCACompliance + EvidenceRepository + GapAnalysisDashboard + SoAPage + CompliancePage]
    CMP[components/compliance/FrameworkDomainView + SidePanel + Picker + UploadModal + UsageTreeModal + ReviewButton + AsyncState]
    ADP[lib/framework-adapter.js]
    API_C[services/complianceAPI.js]
  end

  DB --> M
  M --> S --> V
  V --> EP1 & EP2 & EP3 & EP4 & EP5 & EP6
  M --> SIG
  V -.uses.-> PERM
  EP1 & EP2 & EP3 & EP4 & EP5 & EP6 --> API_C
  API_C --> ADP --> CMP --> PG
```

### 2.2 Sequence: link an existing evidence to a control

```mermaid
sequenceDiagram
  participant U as User
  participant FE as NCACompliance + EvidenceSidePanel
  participant API as complianceAPI.js
  participant V as ComplianceControlEvidenceLinkView
  participant DB as MariaDB
  U->>FE: click Paperclip on row<br/>(ctrl.evidence_summary defined)
  FE->>API: complianceAPI.listControlEvidence(controlId)
  API->>V: GET /api/compliance-controls/{id}/evidence/
  V->>DB: SELECT … FROM control_evidence_links JOIN evidence_repository
  DB-->>V: rows
  V-->>API: 200 ControlEvidenceLinkSerializer[]
  API-->>FE: links
  U->>FE: click "ربط دليل موجود" → pick evidence
  FE->>API: complianceAPI.linkEvidenceToControl(id, [eId])
  API->>V: POST /api/compliance-controls/{id}/evidence/link/
  V->>DB: ControlEvidence.objects.get_or_create()
  DB-->>V: link row
  V-->>API: 201 {linked, already_linked, not_found}
  API-->>FE: success
  FE->>FE: optimistic add already applied;<br/>refresh() to pull server truth
```

### 2.3 Tech stack used in this section

| Layer | Tech | Anchor |
|---|---|---|
| ORM | Django 4.2 | `backend/requirements.txt` |
| API | Django REST Framework `ModelViewSet` + `APIView` + `@action` | `backend/risks/views/compliance_views.py` |
| Pagination | `StandardResultsSetPagination` (50/page default, `?page_size=` override) | `backend/risks/pagination.py:1-15` |
| Permissions | RBAC via `request.user.role` against `USER_ROLES` enum | `backend/risks/permissions.py:10-18` |
| Frontend routing | `react-router-dom` v6 (`createBrowserRouter`) | `frontend/src/routes/index.jsx` |
| State | local `useState` + `useEffect`; URL state via `useSearchParams` in Phase 2 page | `frontend/src/pages/EvidenceRepository.jsx:50-70` |
| Styling | Tailwind 4 + design tokens (`useSemanticColor`) | `frontend/src/lib/design-tokens.ts` |
| Charts | `recharts` (Gap Analysis pie, SoA distribution) | `frontend/src/pages/SoAPage.jsx:3` |

---

## 3. Data Layer

All compliance models live in **`backend/risks/models/compliance.py`** (618 lines). Below is a model-by-model field reference. Field types and constraints are copied verbatim from the source.

### 3.1 `Legislator` — `compliance.py:8-29`

Regulatory body that issues frameworks (NCA, SAMA, ISO, NIST).

| Field | Type | Constraints | Purpose |
|---|---|---|---|
| `name` | CharField(100) | unique | Short label (e.g. "NCA") |
| `full_name` | CharField(300) | — | "National Cybersecurity Authority" |
| `country` | CharField(100) | blank | Region tag |
| `website` | URLField | nullable | Official URL |
| `description` | TextField | blank | Long-form note |
| `created_at`, `updated_at` | DateTimeField | auto_now_add / auto_now | Audit |

**Meta:** `db_table='legislators'`, ordered by `name`.

### 3.2 `ComplianceFramework` — `compliance.py:31-101`

The framework itself (NCA ECC, NIST CSF 2.0, ISO 27001:2022 …).

| Field | Type | Constraints | Purpose |
|---|---|---|---|
| `name` | CharField(200) | — | Display name |
| `framework_type` | CharField(20) choices | enum (14 options) | Drives adapter branch — see `framework-adapter.js:30-46` |
| `version` | CharField(50) | — | e.g. "v2.0", "2022" |
| `description` | TextField | — | — |
| `issuer` | CharField(200) | — | Issuing org (may differ from `legislator`) |
| `legislator` | FK → Legislator | SET_NULL | Regulator |
| `official_url` | URLField | nullable | — |
| `is_active` | BooleanField | default True | Filter on lists |
| `metadata` | JSONField | nullable | Framework-level extras (NIST CSF tiers) — `compliance.py:84-89` |

**`FRAMEWORK_TYPES` choices** include `NCA_ECC`, `NCA_DCC`, `NCA_OTCC`, `NCA_CCC`, `NCA_CSCC`, `NCA_TCC`, `NCA_NCMICC`, `NCA_OSMACC`, `SAMA_CSF`, `NIST_800_53`, `NIST_800_171`, `ISO_27001`, `CIS_CONTROLS`, `COBIT_2019` (`compliance.py:36-50`).

**Meta:** `db_table='compliance_frameworks'`, ordered by `name`.

### 3.3 `ComplianceDomain` — `compliance.py:104-128`

Top-level grouping within a framework (e.g. "1 — Cybersecurity Governance").

| Field | Type | Constraints |
|---|---|---|
| `framework` | FK → Framework | CASCADE, `related_name='domains'` |
| `code` | CharField(20) | — |
| `name_en`, `name_ar` | CharField(300) | bilingual |
| `order` | PositiveIntegerField | default 0 |

**Meta:** `unique_together=[['framework','code']]`, ordered by `(order, code)`.

### 3.4 `ComplianceSubdomain` — `compliance.py:130-154`

Nested grouping under a `ComplianceDomain` (e.g. "1-1 — Cybersecurity Strategy"). Same shape as `ComplianceDomain` but parented to `domain` instead of `framework`. `unique_together=[['domain','code']]`.

### 3.5 `ComplianceControl` — `compliance.py:156-217`

The modern, three-level hierarchical control. **Status (post-Phase 4):** canonical source of truth for ECC + ISO + SAMA + NIST + NCA-modern × 7. **1,376 rows total** (115 ECC after the Phase 4 migration: 108 spec + 7 drift `is_custom=True` rows). Legacy `SecurityControl` table retains 141 active rows (NIST 88 + SAMA 48 + 5 strays) plus 190 deprecated rows (93 ISO + 97 ECC, kept for FK history).

| Field | Type | Constraints | Purpose |
|---|---|---|---|
| `subdomain` | FK → Subdomain | CASCADE | Parent (always set) |
| `framework` | FK → Framework | CASCADE | Cached parent (denormalised for filtering) |
| `code` | CharField(20) | unique per framework | "1-1-1", "3-1-1-1-a", etc. |
| `name_en`, `name_ar` | CharField(500) | bilingual | Short title |
| `description_en`, `description_ar` | TextField | bilingual | Long control text |
| `guidance_en`, `guidance_ar` | TextField | blank | **Phase 4A** — verbatim regulatory guidance text (separate from `description_*`). Currently unexposed by the serializer; Phase 5 surfaces it. |
| `priority` | CharField(10) choices | `high`/`medium`/`low`, default `high` | UI badge driver |
| `compliance_status` | CharField(20) choices | `compliant`/`partial`/`not_compliant`, default `not_compliant` | Live status |
| `is_applicable` | BooleanField | default True | **Phase 3.5A SoA field** — mirrors SC for the ISO migration |
| `justification` | TextField | blank | **Phase 3.5A SoA field** — applicability reason |
| `is_custom` | BooleanField | default False | **Phase 4A** — True for organisation-specific drift rows (7 such rows for ECC). Exposed by the serializer since Phase 4D. |
| `classification_applicability` | JSONField | nullable | DCC-specific: per-classification levels (`{'public':…, 'restricted':…, 'confidential':…, 'top_secret':…}`) — `compliance.py:187-194` |
| `notes`, `evidence` | TextField | nullable | Free-text legacy fields (NOT the new evidence model) |
| `updated_by` | CharField(100) | nullable | Audit |
| `evidences` | M2M → Evidence | through `ControlEvidence` | **The new link** — see §3.9 |

**Meta:** `db_table='compliance_controls'`, `unique_together=[['framework','code']]`, ordered by `code`.

### 3.6 `SecurityControl` — `compliance.py:219-365` (legacy)

**Status:** Legacy. ISO 27001 migrated to `ComplianceControl` in Phase 3.5B (commit `828051c`); ECC migrated in Phase 4 (commits `2b3b490` + `39ea91d`).

| Bucket | Rows |
|---|---|
| Active (still authoritative for the framework) | **141** = NIST 88 orphans + SAMA 48 + 5 strays |
| Deprecated (canonical home is now CC; rows retained for FK history) | **190** = 93 ISO + 97 ECC |
| Total | **331** |

Per-framework breakdown:
- **NCA ECC** — 97 deprecated (canonical home: 115 CC rows, see §3.5)
- **ISO 27001** — 93 deprecated (canonical home: 93 CC rows from Phase 3.5B)
- **NIST 800-53** — 88 active orphans pending Phase 5 (CC has 22 modern rows — fragmented)
- **SAMA CSF** — 48 active pending Phase 5 (CC has 493 modern rows — also fragmented)

| Field | Type | Notes |
|---|---|---|
| `framework` | FK → Framework | CASCADE, `related_name='controls'` |
| `control_code` | CharField(20) | "A.5.1", "AC-1" |
| `title`, `description` | Char/Text | English |
| `name_ar`, `description_ar` | Char/Text | Arabic (added by `seed_iso_27001_2022`) |
| `domain` | CharField choices | Enum of 14 generic CONTROL_DOMAINS (`SECURITY_ASSESSMENT`, `MAINTENANCE`, …). **Not a real grouping — populated only by older seeders.** |
| `implementation_status` | CharField choices | `IMPLEMENTED` / `PARTIAL` / `PLANNED` / `NOT_APPLICABLE` (`compliance.py:243-248`) |
| `priority` | CharField | high/medium/low (`compliance.py:254-258` ⚠️ may use different choices than ComplianceControl — needs visual diff) |
| `parent_control` | self-FK | 0 rows in live DB (`docs/iso-migration-dependencies-audit.md` §1) |
| `is_applicable` | BooleanField | **SoA field**, default True (`compliance.py:333-337`) |
| `justification` | TextField | **SoA field** — reason for inclusion/exclusion (`compliance.py:338-343`) |
| `is_deprecated` | BooleanField | **Phase 3.5+** — `True` means row has a canonical replacement in `ComplianceControl`. Filter in Phase 4. |
| `deprecated_at` | DateTimeField | nullable — set when the row is marked deprecated |
| `deprecated_reason` | CharField(200) | e.g. "Migrated to ComplianceControl in Phase 3.5B (commit 828051c)" |

**Meta:** `db_table='security_controls'`, `unique_together=[['framework','control_code']]`, indexed on `(framework, implementation_status)`.

### 3.7 `SecurityControlEvidence` — `compliance.py:367-427` (legacy)

Per-`SecurityControl` evidence file. **0 rows in live DB.** Still registered at `/api/control-evidence/` for backward compat (`urls.py:96`). Renamed from `ControlEvidence` in migration 0054 to free the name for the new through-model.

| Field | Type |
|---|---|
| `control` | FK → SecurityControl, CASCADE, `related_name='evidences'` |
| `file` | FileField (`upload_to='control_evidence/%Y/%m/'`) |
| `file_name`, `description` | text |
| `uploaded_by` | FK → User, SET_NULL |
| `upload_date` | DateTimeField auto_now_add |

`ALLOWED_EXTENSIONS` and `MAX_FILE_SIZE=20MB` are exposed as class attributes (`compliance.py:374-379`) and **reused by the new `Evidence` model** via class reference (`compliance.py:439-440`).

### 3.8 `Evidence` — `compliance.py:435-528` (Phase 1, **production**)

The new repository entry. One row per file, linked to many `ComplianceControl`s via `ControlEvidence`.

| Field | Type | Notes |
|---|---|---|
| `file` | FileField (`upload_to='evidence/%Y/%m/'`) | |
| `file_name` | CharField(255) | Auto-filled from `file.name` in `save()` |
| `description` | TextField | |
| `uploaded_by` | FK → User, SET_NULL | `related_name='uploaded_evidence'` |
| `uploaded_at`, `updated_at` | DateTimeField | auto |
| `valid_until` | DateField | nullable — drives "expired" / "expiring_soon" |
| `last_reviewed_at` | DateTimeField | nullable — drives "needs_review" after 90d |
| `last_reviewed_by` | FK → User, SET_NULL | |
| `is_deleted` | BooleanField | default False — **soft delete** |
| `deleted_at` | DateTimeField | nullable |

**Class constants:**
- `FRESHNESS_FRESH='fresh'`, `FRESHNESS_EXPIRING='expiring_soon'`, `FRESHNESS_EXPIRED='expired'`, `FRESHNESS_NEEDS_REVIEW='needs_review'` (`compliance.py:444-447`).

**Managers** (`compliance.py:429-433` + `compliance.py:489-490`):
- `objects = ActiveEvidenceManager()` — default. Filters `is_deleted=False`.
- `all_objects = models.Manager()` — full table, including soft-deleted.

**Property:** `freshness_status` (`compliance.py:501-528`) — see §6.2 for full logic.

**Meta:** `db_table='evidence_repository'`, ordered by `-uploaded_at`.

### 3.9 `ControlEvidence` — `compliance.py:530-617` (Phase 1, **production**)

Through-model linking one `ComplianceControl` to one `Evidence`.

| Field | Type | Notes |
|---|---|---|
| `control` | FK → ComplianceControl, **PROTECT** | Cannot delete a control while links exist |
| `evidence` | FK → Evidence, CASCADE | Hard delete of evidence cascades the links (but `Evidence.delete()` is overridden as soft-delete in `EvidenceViewSet.perform_destroy`) |
| `linked_at` | DateTimeField | auto_now_add |
| `linked_by` | FK → User, SET_NULL | Audit |
| `is_primary` | BooleanField | At most one True per control |
| `notes` | TextField | Per-link annotation |

**Meta:** `db_table='control_evidence_links'`, `unique_together=[['control','evidence']]`, indexed on `(control, is_primary)`, ordered by `-linked_at`.

**Constraint:** `UniqueConstraint(fields=['control'], condition=Q(is_primary=True), name='uniq_primary_evidence_per_control')` — partial unique (`compliance.py:566-574`). Postgres/SQLite honour it natively; MariaDB ignores partial constraints (Django emits `W036`) — application-level fallback in `save()`:

```python
def save(self, *args, **kwargs):
    if self.is_primary and self.control_id:
        with transaction.atomic():
            ComplianceControl.objects.select_for_update().filter(
                pk=self.control_id).values_list('pk', flat=True).first()
            ControlEvidence.objects.filter(
                control_id=self.control_id, is_primary=True
            ).exclude(pk=self.pk).update(is_primary=False)
            super().save(*args, **kwargs)
```
(`compliance.py:582-617`). Parent-row lock chosen to dodge InnoDB gap-lock deadlocks — see `backend/risks/test_evidence_primary_race.py` for the 10-thread test that proves the fix.

### 3.10 `EvidenceFile` (risk-side) — `risks/models/risk.py:441-457`

Out of scope but mentioned for clarity. Attaches files to `RiskRegister`. Registered at `/api/evidence/` (note the name collision; see Tech Debt §9). Not consumed by any compliance UI.

### 3.11 ERD

```mermaid
erDiagram
  Legislator ||--o{ ComplianceFramework : issues
  ComplianceFramework ||--o{ ComplianceDomain : has
  ComplianceFramework ||--o{ ComplianceControl : "has (via subdomain.domain)"
  ComplianceFramework ||--o{ SecurityControl : "has (legacy)"
  ComplianceDomain ||--o{ ComplianceSubdomain : has
  ComplianceSubdomain ||--o{ ComplianceControl : has
  ComplianceControl ||--o{ ControlEvidence : "linked via"
  Evidence ||--o{ ControlEvidence : "linked via"
  User ||--o{ Evidence : uploaded
  User ||--o{ Evidence : reviewed
  User ||--o{ ControlEvidence : linked
  SecurityControl ||--o{ SecurityControlEvidence : "(legacy)"
  ComplianceControl ||--o{ AuditChecklistItem : "audited (via SC ref ⚠️)"
  SecurityControl ||--o{ AuditFinding : referenced
  SecurityControl }o--o{ StrategicObjective : "many-to-many"
```

### 3.12 Signals

`backend/risks/signals.py:285-310` registers one compliance-relevant signal:

```python
@receiver(post_save, sender='risks.Evidence')
def _bump_linked_controls_on_evidence_save(sender, instance, created, **kwargs):
    if created: return
    control_ids = list(ControlEvidence.objects
        .filter(evidence_id=instance.pk)
        .values_list('control_id', flat=True))
    if not control_ids: return
    ComplianceControl.objects.filter(pk__in=control_ids).update(updated_at=now())
```

Purpose: any time `Evidence` changes (file replaced, reviewed, validity extended) every linked `ComplianceControl` gets a fresh `updated_at` so caches/listings refresh. Skipped on create because a brand-new evidence has no links yet.

A generic `pre_save` + `post_save` audit-trail receiver (`signals.py:115-180`) also captures changes to any model in the `AUDITED_MODELS` registry (includes `SecurityControl`, `ComplianceFramework`, but **not** `Evidence` / `ControlEvidence` — ⚠️ inconsistency, see Tech Debt §9).

---

## 4. Backend Layer

### 4.1 Apps structure

Everything compliance lives inside the `risks` Django app (single app, no per-domain split):

```
backend/risks/
├── models/
│   ├── compliance.py          ← all compliance models (10 classes)
│   ├── audit.py               ← AuditFinding.control_ref → SecurityControl
│   ├── governance.py          ← StrategicObjective M2M → SecurityControl
│   └── risk.py                ← TreatmentPlan.security_control FK, EvidenceFile
├── views/
│   └── compliance_views.py    ← 16 view/viewset classes (see §4.2)
├── serializers/
│   └── compliance.py          ← 12 serializer classes (see §4.3)
├── permissions.py             ← CanManageEvidence + 6 role classes used here
├── signals.py                 ← post_save on Evidence
├── urls.py                    ← registers all compliance routes
└── management/commands/       ← 11 seed commands for frameworks + 1 for evidence
```

### 4.2 ViewSets & Endpoints

| Method | URL | View / ViewSet | Permissions | Notable filters / actions |
|---|---|---|---|---|
| GET, POST | `/api/legislators/` | `LegislatorViewSet` (`compliance_views.py:33`) | IsAuth + CanRead/Write Risk | — |
| GET, POST, PATCH, DEL | `/api/compliance-frameworks/` | `ComplianceFrameworkViewSet` (`compliance_views.py:51`) | IsAuth + CanRead/Write Risk | `?framework_type=`, `?is_active=`, `?legislator=` |
| GET, POST, PATCH, DEL | `/api/compliance-domains/` | `ComplianceDomainViewSet` (`compliance_views.py:621`) — read-only | IsAuth | `?framework=` |
| GET, POST, PATCH, DEL | `/api/compliance-subdomains/` | `ComplianceSubdomainViewSet` (`compliance_views.py:640`) — read-only | IsAuth | `?domain=` |
| GET | `/api/ecc-controls/` | `ControlListView` (`compliance_views.py:657`) | IsAuth | `?framework=`, `?subdomain=`, `?compliance_status=`, `?priority=`. Prefetches `evidence_links` |
| PATCH | `/api/ecc-controls/<pk>/` | `ControlUpdateView` (`compliance_views.py:693`) | IsAuth | Whitelists `compliance_status`, `priority`, `notes`, `evidence`, `updated_by` |
| GET | `/api/ecc-frameworks/<pk>/` | `FrameworkDetailView` (`compliance_views.py:718`) | IsAuth | Nested domains + subdomains |
| GET | `/api/ecc-stats/` | `ComplianceStatsView` (`compliance_views.py:733`) | IsAuth | Aggregates |
| GET | `/api/gap-analysis/` | `GapAnalysisView` (`compliance_views.py:761`) | IsAuth | `?framework=`. Cross-source (CC if seeded, SC fallback) |
| GET, POST, PATCH, DEL | `/api/security-controls/` | `SecurityControlViewSet` (`compliance_views.py:70`) | IsAuth + CanRead/Write Risk | `?framework=`, `?domain=`, `?implementation_status=`, `?priority=` |
| GET | `/api/security-controls/<id>/evidences/` | `@action` on SC viewset | IsAuth | Legacy SecurityControlEvidence list |
| GET | `/api/security-controls/soa/` | `@action soa` on SC viewset (`compliance_views.py:99-110`) | IsAuth | `?framework=` — SoA report |
| GET, POST, PATCH, DEL | `/api/control-evidence/` | `ControlEvidenceViewSet` (`compliance_views.py:190`) | IsAuth | Legacy CRUD; `?control=` filter; `@action download` |
| GET, POST (multipart), PATCH, DEL | `/api/compliance-evidence/` | `EvidenceViewSet` (`compliance_views.py:236`) | IsAuth on reads / **CanManageEvidence on writes** (`get_permissions`, line 262-268) | `?freshness=` CSV, `?has_controls=linked\|orphan`, `?framework=`, `?date_from=`, `?date_to=`, `?search=` (`compliance_views.py:270-330`) |
| GET | `/api/compliance-evidence/<pk>/usage/` | `@action usage` (`compliance_views.py:355-400`) | IsAuth | Framework→Control tree |
| POST | `/api/compliance-evidence/<pk>/review/` | `@action review` (`compliance_views.py:402-410`) | CanManageEvidence | One-click "mark reviewed" |
| POST | `/api/compliance-evidence/bulk-link/` | `@action bulk_link` (`compliance_views.py:412-466`) | CanManageEvidence + JSONParser | Body: `{control_ids:[], evidence_ids:[]}`. Uses `bulk_create(ignore_conflicts=True)` |
| GET | `/api/compliance-controls/<id>/evidence/` | `ComplianceControlEvidenceView` (`compliance_views.py:469`) | IsAuth | Per-control link list |
| POST | `/api/compliance-controls/<id>/evidence/link/` | `ComplianceControlEvidenceLinkView` (`compliance_views.py:509`) | CanManageEvidence | Body: `{evidence_ids:[], is_primary?, notes?}` |
| POST | `/api/compliance-controls/<id>/evidence/upload/` | `ComplianceControlEvidenceUploadView` (`compliance_views.py:552`) | CanManageEvidence + MultiPart | Uploads then links in one round-trip |
| DELETE | `/api/compliance-controls/<id>/evidence/<eid>/` | `ComplianceControlEvidenceUnlinkView` (`compliance_views.py:595`) | CanManageEvidence | Unlink only — evidence stays in repo |

### 4.3 Serializers (`backend/risks/serializers/compliance.py`)

| Serializer | Used by | Notable computed fields |
|---|---|---|
| `LegislatorSerializer` (L16) | LegislatorViewSet | `frameworks_count` |
| `ComplianceFrameworkSerializer` (L29) | ComplianceFrameworkViewSet | `framework_type_display`, `controls_count`, `legislator_name` |
| `SecurityControlSerializer` (L44) | SecurityControlViewSet | `framework_name`, `domain_display`, `evidence_count`, `has_evidence`, `subdomain_*`/`domain_*` (mostly empty strings on ISO — see "other other" bug in `docs/phase-3-audit.md` §3) |
| `SecurityControlEvidenceSerializer` (L97) | ControlEvidenceViewSet | `uploaded_by_name`, `file_size`, `file_type`, `download_url` |
| `EvidenceSerializer` (L160) | EvidenceViewSet (Phase 1+2) | `freshness_status` (passthrough), `linked_controls_count`, `usage_count`, `download_url`, `uploaded_by_name`, `last_reviewed_by_name` |
| `ControlEvidenceLinkSerializer` (L241) | `ComplianceControlEvidenceView.get` | Nests `EvidenceSerializer`; exposes `linked_by_name` |
| `ComplianceDomainSerializer` (L283), `ComplianceSubdomainSerializer` (L263) | Read-only viewsets | progress counters |
| `ControlSerializer` (L306, alias `ComplianceControlSerializer`) | ControlListView | `domain_*` / `subdomain_*` from `subdomain.domain`, `evidence_summary` annotated via `Count('control_links', distinct=True)` |
| `SubdomainWithControlsSerializer` (L369), `DomainWithSubdomainsSerializer` (L397), `FrameworkDetailSerializer` (L435) | FrameworkDetailView | Deep-nested framework export |

**Field of note — `ControlSerializer.evidence_summary`** (`serializers/compliance.py:312-355`):

```python
def get_evidence_summary(self, obj):
    links = getattr(obj, '_prefetched_objects_cache', {}).get('evidence_links')
    if links is None:
        links = list(obj.evidence_links.select_related('evidence').all())
    active_links = [l for l in links if l.evidence and not l.evidence.is_deleted]
    if not active_links:
        return {'count': 0, 'worst_freshness': 'none', 'items': []}
    rank = {'fresh':0,'needs_review':1,'expiring_soon':2,'expired':3}
    worst = 'fresh'
    for l in active_links:
        if rank.get(l.evidence.freshness_status, 0) > rank.get(worst, 0):
            worst = l.evidence.freshness_status
    return {'count': len(active_links), 'worst_freshness': worst, 'items': [...]}
```

This is what drives the Paperclip badge colour in the frontend. The annotation is prefetched in `ControlListView` so it's O(1) per row.

### 4.4 Permissions

| Class | File | Role check | Applied to |
|---|---|---|---|
| `IsAuthenticated` (DRF stock) | — | session/JWT | All reads on compliance |
| `CanReadRisk`, `CanWriteRisk` (`permissions.py:147,161`) | accepts any role except blocked | LegislatorViewSet, ComplianceFrameworkViewSet, SecurityControlViewSet — uses dynamic `get_permissions()` |
| `CanManageEvidence` (`permissions.py:95-115`) | admin / grc_manager / compliance_specialist (or `is_staff`/`is_superuser`) | EvidenceViewSet writes, ComplianceControlEvidenceLink/Upload/UnlinkView |
| `EvidencePermission` (`permissions.py:279`) | admin / grc_manager / auditor (full) · risk_owner (POST + delete own) · others (read-only) | `AuditEvidenceViewSet` in `audit_views.py:202` (audit findings evidence — NOT compliance) |

### 4.5 Migrations of note

| Migration | Purpose |
|---|---|
| `0027_add_compliance_control.py` | First introduction of `ComplianceControl` (modern hierarchy) |
| `0030_add_control_evidence.py` | Legacy `ControlEvidence` (now `SecurityControlEvidence`) |
| `0040_add_soa_fields_to_security_control.py` | SoA fields (`is_applicable`, `justification`) — **stayed on SC, never added to CC** |
| `0046–0053` (Rashid frameworks) | NCA-modern types: DCC/OTCC/CCC/CSCC/TCC/NCMICC/OSMACC + ISO bilingual upgrade |
| `0054_evidence_repo_phase1.py` | RenameModel ControlEvidence → SecurityControlEvidence + new Evidence + new ControlEvidence through-model + M2M on ComplianceControl |
| `0055_primary_evidence_unique.py` | Partial `UniqueConstraint(is_primary=True)`. **W036 on MariaDB — see §3.9** |

### 4.6 Seed commands (`backend/risks/management/commands/seed_*.py`)

11 framework seeders (one per type) + `seed_evidence_demo.py` (5 evidence × 10 controls). Idempotent (`update_or_create`). ECC has 2 seeders (legacy `seed_ecc_2024.py` for `SecurityControl`, plus what `seed_compliance.py` does — ⚠️ may overlap).

---

## 5. Frontend Layer

### 5.1 Routes & Pages (`frontend/src/routes/index.jsx:176-180`)

| Route | Component | Purpose | Status |
|---|---|---|---|
| `/compliance/ecc` | `NCACompliancePage` | Legacy alias → same page as `/compliance/frameworks` | redirect-ish |
| `/compliance/frameworks` | `NCACompliancePage` (`pages/NCACompliance.jsx`) | **Universal framework view** (post-Phase 3) | ✅ Production |
| `/compliance/controls` | `CompliancePage` (`pages/CompliancePage.jsx`) | Control library / upload | ⚠️ Older surface — uses `controlLibraryAPI`. Needs audit. |
| `/compliance/evidence` | `EvidenceRepositoryPage` (`pages/EvidenceRepository.jsx`) | Phase 2 DataTable with filters, bulk, modals | ✅ Production |
| `/compliance/audit` | `AuditPage` | Cross-module (not strictly compliance) | — |
| `/gap-analysis` | `GapAnalysisDashboard` (`pages/GapAnalysisDashboard.jsx`) | Cross-framework gap report — registered at `routes/index.jsx:208`, sidebar at `AppSidebar.jsx:105`. **Top-level path, not under `/compliance/*`.** | ✅ Production |
| `/soa` | `SoAPage` (`pages/SoAPage.jsx`) | Statement of Applicability — registered at `routes/index.jsx:216`, sidebar at `AppSidebar.jsx:106`. **Top-level path.** Uses `complianceAPI.getSoA` (SC-backed). | ⚠️ Legacy (SC-only) |

### 5.2 Reusable Components (`frontend/src/components/compliance/`)

| File | Props (key) | Used by |
|---|---|---|
| `AsyncState.jsx` + `SkeletonRows` | `loading, error, empty, onRetry, loadingComponent, emptyComponent, errorComponent, children` | Everywhere data is fetched |
| `FrameworkDomainView.jsx` (Phase 3) | `framework, shape, loading, error, onRetry, onControlChange, selectable, selectedIds, onSelectToggle, onOpenEvidence` | NCACompliance |
| `EvidenceSidePanel.jsx` | `controlId, controlCode, open, onClose, onLinksChanged` | NCACompliance |
| `EvidencePicker.jsx` | `open, onClose, onConfirm(ids, objects), alreadyLinkedIds` | EvidenceSidePanel, NCACompliance (bulk) |
| `EvidenceUploadModal.jsx` | `open, onClose, onUploaded` | EvidenceRepository |
| `UsageTreeModal.jsx` | `evidenceId, evidenceName, open, onClose` | EvidenceRepository |
| `ReviewButton.jsx` | `evidence, onOptimistic, onConfirmed, onError` | EvidenceRepository row |
| `ControlEvidencePanel.jsx` ⚠️ | Legacy SC evidence panel — imported nowhere active after Phase 3 cleanup | candidate for removal in Phase 4 |

Sub-folder `frontend/src/pages/nca-compliance/`:

| File | Exports | Notes |
|---|---|---|
| `NCAControlRow.jsx` | `ControlRow`, `SubdomainSection`, `DomainAccordion`, internal `EvidenceBadgeButton` | Row-level UI; Phase-1 Paperclip placeholder/guard lives here (line ~25-50 after Phase 3 hook fix) |
| `NCAHelpers.jsx` | `STATUS_CFG`, `LEG_CFG`, `normalizeControl`, `resolveStatus`, `buildDomainsFromControls` (deprecated marker), `isECCFramework`, `usesComplianceControlAPI`, `FRAMEWORK_SHORT_LABELS`, `getLegCfg`, `getFrameworkShortLabel`, `matchesFilters`, `UNCLASSIFIED_LABEL`, `Glass`, `ProgressBar`, `MiniProgressRing` | Mixed bag — should be split |

Sub-folder `frontend/src/components/nca-ecc/`:

| File | Status |
|---|---|
| `NCAECCData.js` | ✅ kept — adapter consumes `ECC_DOMAINS` + `MOCK` |
| `NCAECCWidgets.jsx` | ✅ kept — `<ProgressRing>` is framework-agnostic |
| ~~`NCAECCContent.jsx`~~ | ❌ deleted in Phase 3E |
| ~~`SubdomainAccordion.jsx`~~ | ❌ deleted in Phase 3E |
| ~~`ECCControlRow.jsx`~~ | ❌ deleted in Phase 3E |

### 5.3 State management

Plain React: `useState` + `useEffect` + `useMemo` + `useCallback`. No global store (no Redux / Zustand). The patterns in use:

- **Local state per page** — `NCACompliance.jsx` holds `frameworks`, `frameworkShape`, `selectedControlIds`, etc.
- **URL state** — `EvidenceRepository.jsx:53-65` rehydrates filters from `useSearchParams` and pushes back on change. Bookmarkable. ⚠️ No other page does this — inconsistent.
- **Optimistic UI** — `EvidenceSidePanel.handleUnlink` (snapshot → setLinks → API → rollback). `ReviewButton.handleClick` same pattern. **Never** used on bulk delete (server truth needed for count).
- **Adapter as data layer** — `lib/framework-adapter.js` is the single point that fetches + reshapes per framework family.

### 5.4 API service layer — `frontend/src/services/complianceAPI.js`

61 method definitions. Three exports:

| Export | Methods (subset) |
|---|---|
| `complianceAPI` (L6-112) | Frameworks: `getLegislators`, `getFrameworks`. Controls: `getControls` (SC), `updateControl`, `getECCControls` (CC), `updateECCControl`, `getECCStats`, `getDomains`, `getSubdomains`. Policies: 10+ methods. **Evidence repo (Phase 1+2):** `listEvidence`, `getEvidence`, `getEvidenceUsage`, `reviewEvidence`, `deleteEvidence`, `updateEvidence`, `uploadEvidence`, `downloadEvidenceUrl`. **Per-control linking:** `listControlEvidence`, `linkEvidenceToControl`, `uploadEvidenceToControl`, `unlinkEvidenceFromControl`, `bulkLinkEvidence`. **SoA:** `getSoA`, `updateControlSoA`. Versions: 4 methods. |
| `controlEvidenceAPI` (L113-124) | Legacy: `list(controlId)`, `upload(formData)`, `remove(id)`, `download(id)` — talks to `/api/control-evidence/`. **Not used after Phase 3 cleanup** (ControlEvidencePanel was the only consumer). ⚠️ candidate for removal. |
| `controlLibraryAPI` (L126-137) | Used by `CompliancePage` (controls library). Out of Phase-1-3 scope. |
| `gapAnalysisAPI` (L139-…) | `getData(params)`, `getByFramework(id)` — used by `GapAnalysisDashboard`. |

### 5.5 Design tokens (`frontend/src/lib/design-tokens.ts`)

Centralised semantic palette + `useSemanticColor(type, value)` hook (memoized). Exports:

- `semanticColors: Record<SemanticType, …>` where `SemanticType = 'status' | 'priority' | 'risk' | 'freshness'`.
- `useSemanticColor(type, value) → { badge, interactive, tokens }`.
- `aggregateFreshness(items[]) → FreshnessValue` — worst-case picker for row badges.
- `FRESHNESS_LABELS_AR` — Arabic display labels.

Used by NCAControlRow's `EvidenceBadgeButton`, `PriorityBadge`, `PrioritySelect`, `StatusSelect`; the new `FrameworkDomainView` KPI strip; and EvidenceRepository's filter chips. Strict regex hygiene rule enforces no inline non-dark colour classes — see Phase-3B report.

---

## 6. Business Logic & Rules

### 6.1 Compliance percentage calculation

**Per-domain / per-framework** (Phase-3 adapter, identical formula at three points):

- `lib/framework-adapter.js:50-60` — `computeKPIs(controls)`:
  ```js
  progress_pct = total ? round(((compliant * 100 + partial * 50) / total)) : 0
  ```
- `views/compliance_views.py:GapAnalysisView._analyze_compliance_controls` (~line 818) — same `(compliant + partial * 0.5) / total * 100` shape.
- Both treat `partial = 0.5 × compliant`. `not_compliant` contributes 0. `not_applicable` (SC only) — ⚠️ treated as `compliant` by `resolveStatus()` in `NCAHelpers.jsx:92-98`. **This is non-obvious; double-check with the user that this matches the SoA semantics.**

**At subdomain level:** same formula, scoped to that subdomain's control list — computed inline in `FrameworkDomainView`'s `ActiveDomainPanel`.

### 6.2 Evidence freshness

State machine defined in `Evidence.freshness_status` property (`compliance.py:501-528`). Priority order matters — first match wins:

1. `valid_until` is **in the past** → **`expired`**
2. `valid_until` is within **30 days** → **`expiring_soon`**
3. `last_reviewed_at` is set, **older than 90 days** → **`needs_review`**
4. `last_reviewed_at` is set, within 90 days → **`fresh`**
5. Neither date set (`last_reviewed_at IS NULL AND valid_until IS NULL`) → **`needs_review`** (worst-case default; compliance must not silently pass undated evidence as fresh).
6. Otherwise → `fresh`.

The aggregator `aggregateFreshness()` in `design-tokens.ts` picks the worst across a control's linked evidence; UI uses that for the Paperclip badge colour.

### 6.3 Soft delete behaviour

`Evidence.is_deleted` flips True on `DELETE /api/compliance-evidence/<id>/` (`EvidenceViewSet.perform_destroy`, `compliance_views.py:283-287`). Effects:

- `Evidence.objects.all()` → hides the row (via `ActiveEvidenceManager`).
- `Evidence.all_objects.all()` → still includes it (for admin/audit recovery).
- `ControlEvidence` rows referencing the deleted evidence **stay in DB** — `evidence_summary.items` filters them out via `not l.evidence.is_deleted` (`serializers/compliance.py:332`).
- Per-control evidence list (`ComplianceControlEvidenceView`) excludes soft-deleted: `filter(evidence__is_deleted=False)` (`compliance_views.py:491-497`).
- Hard delete is intentionally not exposed; admins can flip `is_deleted=False` in Django admin to restore.

### 6.4 Primary evidence

- **Intent:** every control may have at most one evidence flagged `is_primary=True` (the "main" proof).
- **Schema enforcement:** partial `UniqueConstraint` (`compliance.py:566-574`). Honoured by Postgres/SQLite; ignored by MariaDB with warning `W036`.
- **Application enforcement:** `ControlEvidence.save()` override (`compliance.py:582-617`) acquires a row lock on the parent `ComplianceControl` to serialise concurrent writes (chosen over locking child rows to avoid InnoDB gap-lock deadlocks). Existing primaries are cleared in the same transaction.
- **Bulk link (`bulk_link` action, `compliance_views.py:425`)** sets `is_primary=False` unconditionally — bulk operations cannot crown a primary.
- **Test:** `backend/risks/test_evidence_primary_race.py` runs 10 threads competing on the same control; assert exactly 1 primary remains. Passes 10/10 on MariaDB.

### 6.5 Other rules

- **`ControlEvidence.control` is `on_delete=PROTECT`** — you cannot delete a `ComplianceControl` that has links; the FK refuses. By contrast, `evidence` is `CASCADE` (rare — most code paths use soft delete instead).
- **File size cap:** `Evidence.MAX_FILE_SIZE = 20 MB` (inherited from `SecurityControlEvidence`). Validated in `EvidenceSerializer.validate_file()`.
- **Allowed extensions:** `pdf, doc, docx, xls, xlsx, ppt, pptx, png, jpg, jpeg, gif, svg, txt, csv, log, zip` (`compliance.py:374-379`).
- **`evidence_summary.worst_freshness='none'`** is a *frontend-facing* signal that no active links exist; the adapter treats it as "no evidence", and the Paperclip badge renders neutral slate (no false-red).

---

## 7. Integration Points

### 7.1 Risk Register

- `TreatmentPlan.security_control` — FK to **SecurityControl** (`risks/models/risk.py:386-387`). Lets a treatment cite a control as its target. **Population:** 0 rows in live DB (`docs/iso-migration-dependencies-audit.md` §1).
- `TreatmentPlansPage.jsx:99` calls `complianceAPI.getControls({page_size: 500})` to populate the "linked control" dropdown — pulls every SC across all frameworks; cross-framework by design.
- ⚠️ No equivalent FK to `ComplianceControl` exists — a treatment plan can only target the legacy table. Phase-3.5 candidate.

### 7.2 Audit module

- `AuditFinding.control_ref` — FK → SecurityControl (`risks/models/audit.py:233-234`). **Live count: 2 ISO references.**
- `AuditChecklistItem.control` — FK → SecurityControl (`audit.py:383`). 194 rows generated, 0 ISO. Built by `AuditExecutionViewSet` generate-checklist action (`views/audit_views.py:361`, marked with `# TODO(Phase-3.5)`).
- `AuditChecklistItem.control_ref` is a **different field on a different model** — `CharField(max_length=100)` at `audit.py:389` (inside class `AuditChecklistItem` starting line 364). Same name, different table — no collision, just a documentation footgun. Both fields verified live via `_meta.get_fields()`.

### 7.3 Executive Reports

- `executive_report_views.py:269,295` — compliance section groups `SecurityControl` by framework + by `domain`. **Misses CC-only frameworks entirely** (DCC/OTCC/etc.) until Phase-3.5 migration.
- `# TODO(Phase-3.5)` marker placed in this commit.

### 7.4 The four "dangerous" aggregation views

(Cross-reference [`docs/iso-migration-dependencies-audit.md`](iso-migration-dependencies-audit.md) §3. All four query `SecurityControl` directly and will silently lose ISO data once ISO migrates to `ComplianceControl`.)

| View | File:line | What it computes |
|---|---|---|
| Dashboard summary compliance KPI | `backend/risks/views/dashboard_summary_views.py:114-122` | `sc_total / sc_impl / sc_part` aggregate across all SC |
| Executive Report compliance section | `backend/risks/views/executive_report_views.py:269,295` | per-framework + per-domain SC stats |
| Audit checklist generator | `backend/risks/views/audit_views.py:361` | iterates `SecurityControl.objects.filter(framework_id=…)` to materialise `AuditChecklistItem` rows |
| Global search _search_controls | `backend/risks/views/search_views.py:121-123` | `SecurityControl.objects.filter(Q(title__icontains)|Q(description__icontains)|Q(control_code__icontains))` |

All four carry `# TODO(Phase-3.5):` markers placed during the framework-unification commit (`e45498d`).

### 7.5 Out-of-scope but adjacent

- **Vendor/TPRM** — independent module; no FK into compliance.
- **Policy/Governance** — `StrategicObjective.related_controls` is M2M → SC (0 rows). Documented in `iso-migration-dependencies-audit.md` §1.
- **Notifications** — generic mechanism, not compliance-aware (no signal subscribers on `Evidence` events for user notifications). ⚠️ Phase-4 candidate.

---

## 8. Current State Matrix

| Feature | Backend | Frontend | Status | Notes |
|---|---|---|---|---|
| Framework view (NCA-modern × 7) | ✅ CC + adapter | ✅ FrameworkDomainView | Production | Depth-3 hierarchy |
| Framework view (NIST 800-53) | ✅ CC | ✅ via adapter | Production | 22 CC rows; 88 orphan SC ignored with `console.warn` |
| Framework view (SAMA CSF) | ✅ CC | ✅ via adapter | Production | 493 controls |
| Framework view (ISO 27001) | ✅ ComplianceControl | ✅ via FrameworkDomainView (CC branch) | Production | Phase 3.5 migrated — depth-3 hierarchy, 93 controls across A.5/A.6/A.7/A.8 |
| Framework view (NCA ECC) | ✅ ComplianceControl | ✅ via FrameworkDomainView (CC branch) | Production | Phase 4 migrated — 115 controls = 108 spec + 7 drift `is_custom`. `adaptMockECC` removed in Phase 4C. |
| Evidence linking (ComplianceControl) | ✅ | ✅ Paperclip + SidePanel + Picker | Production | Phase 1 (now covers ECC after Phase 4) |
| Evidence linking (SecurityControl) | ❌ disabled | row guard returns null | Disabled | Phase 3.5C removed the placeholder. After Phase 4 only NIST orphans + SAMA SC retain this state (pending Phase 5 migration). |
| Evidence Repository page | ✅ | ✅ DataTable + filters + URL state | Production | Phase 2 |
| Bulk link (1 evidence × N controls) | ✅ `bulk-link` @action | ✅ NCACompliance bulk toolbar | Production | `bulk_create(ignore_conflicts=True)` |
| Bulk delete (soft) | ✅ | ✅ EvidenceRepository toolbar | Production | Confirmation modal |
| Bulk mark-reviewed | ✅ | ✅ EvidenceRepository toolbar | Production | Optimistic across rows |
| Freshness tracking | ✅ property + signal | ✅ aggregator + tokens | Production | 4-state machine — §6.2 |
| Primary evidence constraint | ✅ DB (partial UC) + app fallback | ⚠️ no UI to set primary yet | Partial | Constraint exists; UI toggle not built |
| Gap Analysis | ✅ (CC + SC dual-source) | ✅ GapAnalysisDashboard | Production | Cross-source aggregation |
| Statement of Applicability | ✅ both SC + CC | ✅ SoAPage | Production | SoA fields added to `ComplianceControl` in Phase 3.5A (migration 0057). SoA page still reads from SC for backward parity — Phase 4 will switch the read path. |
| RBAC on writes | ✅ CanManageEvidence | n/a | Production | admin / grc_manager / compliance_specialist |
| Audit-trail on Evidence | ⚠️ not in `AUDITED_MODELS` | n/a | Gap | Inconsistent with SecurityControl which IS audited |
| Frontend i18n (Arabic-first) | n/a | ✅ throughout Phase 3 surfaces | Production | RTL `dir="rtl"` on top-level wrappers; English fallback inside `pickTitle()` |
| Pagination on Evidence list | ✅ 50/page (`StandardResultsSetPagination`) | ✅ pager component (Phase 2) | Production | `?page_size=` override supported |

---

## 9. Known Technical Debt

| Item | Severity | Location | Phase candidate |
|---|---|---|---|
| ~~ECC entirely on frontend mock~~ | ✅ done (Phase 4) | `seed_ecc_2024` (commit `2b3b490`) + `migrate_ecc_audit_fks` (`39ea91d`) | n/a |
| ~~4 aggregation views TODO~~ — relabelled `TODO(Phase-5)` in Phase 4D. UX decision required on "total controls" semantics; tracked in `docs/phase-5-backlog.md` item #1. | 🟡 (deferred) | `dashboard_summary_views.py:115`, `executive_report_views.py:267`, `audit_views.py:361`, `search_views.py:121` | 5 |
| ECC AR descriptions paraphrased | 🟡 | seeder D1/D2/3-1-1 entries — 1/97 AR matches `ECC_VERBATIM` | 5 (item #2 in backlog) |
| Drop legacy SC ECC + ISO rows | 🟢 | DB — 190 rows currently `is_deprecated=True` | 5 (item #3 in backlog) |
| NIST 88 orphan SC rows + SAMA 48 SC rows | 🟡 | DB | 5 (item #4 in backlog) |
| `Evidence` / `ControlEvidence` not in `AUDITED_MODELS` | 🟡 | `signals.py:217-282` | 5 |
| MariaDB partial-UC limitation | 🟢 (covered by app code) | `compliance.py:566-617` | only if migrating to Postgres |
| `/api/evidence/` (risk) vs `/api/compliance-evidence/` URL collision | 🟡 | `urls.py:67,97` | 5 (URL cleanup) |
| ~~SoA fields live only on `SecurityControl`~~ | ✅ resolved (Phase 3.5A) | `compliance.py` — fields added on ComplianceControl in migration 0057 | n/a |
| ~~ISO migration to `ComplianceControl`~~ | ✅ done (Phase 3.5B) | Commits: `de049ee` (drift), `2130845` (SoA on CC), `828051c` (data), `b1032e6` (audit serializer), `51b4143` (adapter), `0ab5d3d` (docs/views), `b694339` (test coverage) | n/a |
| `AuditFinding.control_ref` + `AuditChecklistItem.control` drop | 🟢 | `audit.py:233`, `audit.py:398` | 5 (after all readers fully on `control_ref_cc` / `control_cc`) |
| UI badge for `is_custom` drift rows | 🟢 | NCAControlRow — backend now exposes the field (Phase 4D), UI to consume it | 5 (item #5 in backlog) |
| ~~`controlEvidenceAPI` legacy frontend service~~ | ✅ resolved | removed in Phase-C cleanup; replacement: `/api/evidence/` via `evidenceAPI` | n/a |
| ~~`ControlEvidencePanel.jsx` orphan~~ | ✅ resolved | deleted in Phase-C cleanup | n/a |
| `buildDomainsFromControls` deprecated but still exported | 🟢 | `pages/nca-compliance/NCAHelpers.jsx:109` (marked) | 3.5 (remove after one release) |
| ~~Naming collision: `AuditFinding.control_ref` is both an FK AND a CharField~~ — **false alarm in earlier audit**; two fields on *different models* (`AuditFinding` vs `AuditChecklistItem`). No fix needed. | ✅ resolved | `audit.py:233` (FK on AuditFinding) + `audit.py:389` (CharField on AuditChecklistItem) | n/a |
| ~~`EvidencePermission` defined but apparently unused~~ — **false alarm in earlier audit**; actually used by `AuditEvidenceViewSet` (`audit_views.py:202`) for audit-finding evidence uploads. Not a compliance-endpoint binding, which is why an earlier grep scoped to `compliance_views.py` missed it. | ✅ resolved | `permissions.py:279` (def) + `audit_views.py:25,202` (usage) | n/a |
| `NCAHelpers.jsx` is a kitchen sink (helpers + components + tokens) | 🟢 | `pages/nca-compliance/NCAHelpers.jsx` | 4 (split file) |
| ~~Two ECC seeders (`seed_ecc_2024` for SC + `seed_compliance`)~~ — **by design, not duplication**: `seed_compliance` fills legacy `SecurityControl` (flat, all 4 frameworks); `seed_ecc_2024` fills modern `ComplianceControl` hierarchy (Framework→Domain→Subdomain→Control, NCA-ECC only). Both stay until the legacy `SecurityControl`-backed UIs are retired in Phase 3.5. | ✅ resolved | `seed_compliance.py` (legacy) + `seed_ecc_2024.py` (modern) | n/a |
| `resolveStatus` treats `NOT_APPLICABLE` as `compliant` for KPI math | 🟡 | `NCAHelpers.jsx:92-98` | needs SoA-semantics sign-off |
| Only `EvidenceRepository` uses URL-state for filters | 🟢 (consistency) | other pages | 4 (consistency pass) |

---

## 10. Glossary

| Term | Meaning |
|---|---|
| **Framework** | A regulatory cyber-security standard (NCA ECC, ISO 27001, SAMA CSF, NIST CSF, …). Modelled as `ComplianceFramework`. |
| **Domain** | Top-level grouping of controls within a framework (e.g. "1 — Cybersecurity Governance"). Modelled as `ComplianceDomain`. |
| **Subdomain** | Sub-grouping under a domain (e.g. "1-1 — Cybersecurity Strategy"). Modelled as `ComplianceSubdomain`. |
| **Control** | A single requirement. Modern table = `ComplianceControl`; legacy = `SecurityControl`. The two have different schemas and PK spaces — **do not pass IDs between them** (lesson from `iso-migration-dependencies-audit.md`). |
| **Evidence** | A file (PDF/screenshot/log/…) that proves a control is implemented. Modern model = `Evidence` (repository entry, can be reused across many controls). |
| **ControlEvidence** | The through-model that links one `ComplianceControl` to one `Evidence`. Carries `linked_at`, `linked_by`, `is_primary`, `notes`. |
| **Compliance status** | One of `compliant` / `partial` / `not_compliant` on `ComplianceControl.compliance_status`. SC equivalent is `implementation_status` with values `IMPLEMENTED` / `PARTIAL` / `PLANNED` / `NOT_APPLICABLE`. |
| **Primary Evidence** | The `ControlEvidence` row with `is_primary=True` for a given control. At most one per control. |
| **Freshness** | Computed property `Evidence.freshness_status` — `fresh` / `expiring_soon` / `expired` / `needs_review`. Drives Paperclip badge colour. |
| **SoA (Statement of Applicability)** | Per-control applicability decision (`is_applicable` + `justification`). Standard requirement for ISO 27001 certification. **Currently stored only on `SecurityControl`.** |
| **Gap Analysis** | Cross-framework view of "what's missing" — % compliant per framework / domain + top gaps. `GapAnalysisView`. |
| **CC vs SC** | Shorthand throughout the audits and this doc. CC = `ComplianceControl` (modern); SC = `SecurityControl` (legacy). |
| **NCA** | National Cybersecurity Authority (Saudi Arabia). Issues ECC, DCC, OTCC, CCC, CSCC, TCC, NCMICC, OSMACC. |
| **ECC** | Essential Cybersecurity Controls — NCA's flagship framework. |
| **DCC** | Data Cybersecurity Controls (NCA, 2022). |
| **OTCC** | Operational Technology CS Controls (NCA, 2022). |
| **CCC** | Cloud Cybersecurity Controls (NCA, 2020). |
| **CSCC** | Critical Systems CS Controls (NCA, 2019). |
| **TCC** | Telework CS Controls (NCA, 2021). |
| **NCMICC** | CS Controls for Private Sector Entities Excluding Critical Infrastructure (NCA). |
| **OSMACC** | Organization's Social Media Accounts CS Controls (NCA). |
| **SAMA** | Saudi Arabian Monetary Authority (now SAMA). Issues SAMA CSF (banking sector). |
| **ISO 27001** | International standard for information security management. Themes A.5/A.6/A.7/A.8 — see Phase-3 adapter ISO theme map. |
| **NIST CSF** | NIST Cybersecurity Framework 2.0. |

---

**End of reference.** Open an issue or update this doc whenever a new compliance feature lands so it stays the single source of truth.
