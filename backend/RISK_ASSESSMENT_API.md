# Risk Assessment API Documentation

## Overview
This document describes the REST API for the Risk Assessment module in the CRMS (Cyber Risk Management System). The API follows Django REST Framework conventions and provides comprehensive CRUD operations for risk assessments.

## Base URL
```
http://localhost:8000/api/
```

## Authentication
Currently, the API does not require authentication. In production, proper authentication should be implemented.

## Endpoints

### 1. Risk Assessment Endpoints

#### List All Assessments
```
GET /api/assessments/
```

**Query Parameters:**
- `status` - Filter by status (Draft, Assessed, Approved)
- `treatment_strategy` - Filter by treatment strategy (Accept, Mitigate, Avoid, Transfer)
- `risk_area` - Filter by risk area (exact or contains)
- `asset_owner` - Filter by asset owner (exact or contains)
- `assessment_date` - Filter by assessment date (exact, gte, lte)
- `inherent_score` - Filter by inherent score (gte, lte)
- `residual_score` - Filter by residual score (gte, lte)
- `date_from` - Filter assessments from this date
- `date_to` - Filter assessments to this date
- `risk_level` - Filter by risk level (high, medium, low)
- `search` - Search by risk_id, asset_name, or risk_area
- `ordering` - Order by field (assessment_date, created_at, updated_at, inherent_score, residual_score, risk_id)

**Response:**
```json
[
  {
    "id": 1,
    "risk_id": "RA-001",
    "asset_name": "Core Business Systems",
    "asset_owner": "CTO Office",
    "risk_area": "Cybersecurity Risk",
    "tactical_risk": "Infrastructure Related Risk",
    "threat_source": "External (Cybercriminal)",
    "vulnerability": "Weak access controls",
    "confidentiality": 5,
    "integrity": 5,
    "availability": 5,
    "likelihood": 4,
    "inherent_score": 20,
    "control_effectiveness": 60,
    "residual_score": 8,
    "treatment_strategy": "Mitigate",
    "status": "Assessed",
    "assessor_name": "Security Team",
    "assessment_date": "2025-02-13",
    "current_controls": "MFA, Firewalls",
    "suggested_controls": "Enhanced monitoring",
    "risk_scenario": "Detailed scenario...",
    "impact_category": "Financial",
    "document_version": "1.0",
    "reviewed_by": "John Doe",
    "approved_by": "Jane Smith",
    "approval_date": "2025-02-15",
    "created_at": "2025-02-13T10:00:00Z",
    "updated_at": "2025-02-13T11:00:00Z",
    "max_impact": 5,
    "inherent_risk_level": "High",
    "residual_risk_level": "Low"
  }
]
```

#### Create Assessment
```
POST /api/assessments/
```

**Request Body:**
```json
{
  "risk_id": "RA-002",
  "asset_name": "Digital Service Gateway",
  "asset_owner": "Digital Services Team",
  "risk_area": "Cybersecurity Risk",
  "tactical_risk": "Application Security Risk",
  "threat_source": "External (Cybercriminal)",
  "vulnerability": "SQL injection vulnerability",
  "confidentiality": 4,
  "integrity": 4,
  "availability": 5,
  "likelihood": 3,
  "inherent_score": 15,
  "control_effectiveness": 80,
  "residual_score": 3,
  "treatment_strategy": "Mitigate",
  "status": "Draft",
  "assessor_name": "Security Team",
  "current_controls": "WAF, Input validation",
  "suggested_controls": "Regular security testing",
  "risk_scenario": "Attackers exploit SQL injection...",
  "impact_category": "Financial",
  "document_version": "1.0"
}
```

#### Retrieve Assessment
```
GET /api/assessments/{id}/
```

**Response:** Same as list response with additional fields:
```json
{
  "...": "...",
  "risk_name": "RA-002 - Digital Service Gateway",
  "asset_department": "Unknown",
  "risk_level": "High",
  "residual_level": "Low"
}
```

#### Update Assessment
```
PUT /api/assessments/{id}/
PATCH /api/assessments/{id}/
```

**Request Body:** Same as create request (only include fields to update for PATCH)

#### Delete Assessment
```
DELETE /api/assessments/{id}/
```

### 2. Existing Endpoints

#### Assets
```
GET /api/assets/
POST /api/assets/
```

#### Risk Register
```
GET /api/risks/
POST /api/risks/
GET /api/risks/{pk}/
PATCH /api/risks/{pk}/
```

#### Risk Library
```
GET /api/library/
POST /api/library/
```

#### Treatment Plans
```
GET /api/treatments/
POST /api/treatments/
```

#### Dashboard KPIs
```
GET /api/dashboard/kpis/
```

**Response:**
```json
{
  "totalRisks": 25,
  "criticalRisks": 5,
  "overdueActions": 3,
  "assetsCount": 15,
  "libraryCount": 12,
  "controlMaturity": 82,
  "complianceScore": 78,
  "assessments": {
    "total": 10,
    "approved": 6,
    "pending": 4,
    "highRisk": 3,
    "mediumRisk": 4,
    "lowRisk": 3,
    "avgInherentScore": 12.5,
    "avgResidualScore": 5.2,
    "avgControlEffectiveness": 75.0
  }
}
```

## Data Models

### RiskAssessment Model

**Fields:**
- `risk_id` (string, unique): Unique identifier (e.g., "RA-001")
- `asset_name` (string): Name of the assessed asset
- `asset_owner` (string): Name of the asset owner
- `risk_area` (string): Taxonomy Level 2 - Risk Area
- `tactical_risk` (string): Taxonomy Level 3 - Tactical Risk
- `threat_source` (string): Source of the threat
- `vulnerability` (text): Description of vulnerability
- `confidentiality` (integer, 1-5): Confidentiality impact rating
- `integrity` (integer, 1-5): Integrity impact rating
- `availability` (integer, 1-5): Availability impact rating
- `likelihood` (integer, 1-5): Likelihood rating
- `inherent_score` (integer): Calculated inherent risk score
- `control_effectiveness` (integer, 0-100): Control effectiveness percentage
- `residual_score` (integer): Calculated residual risk score
- `treatment_strategy` (string): Risk treatment strategy
- `status` (string): Assessment status (Draft, Assessed, Approved)
- `assessor_name` (string): Name of the assessor
- `assessment_date` (date): Date when assessment was created
- `current_controls` (text, optional): Description of current controls
- `suggested_controls` (text, optional): Suggested controls to mitigate risk
- `risk_scenario` (text, optional): Detailed risk scenario description
- `impact_category` (string, optional): Category of impact
- `document_version` (string): Document version (default: "1.0")
- `reviewed_by` (string, optional): Name of reviewer
- `approved_by` (string, optional): Name of approver
- `approval_date` (date, optional): Date of approval
- `created_at` (datetime): Creation timestamp
- `updated_at` (datetime): Last update timestamp

**Computed Properties:**
- `max_impact`: Maximum of confidentiality, integrity, availability
- `inherent_risk_level`: Risk level based on inherent score
- `residual_risk_level`: Risk level based on residual score

## Validation Rules

### Risk ID Format
- Must follow pattern: `PREFIX-NUMBER` (e.g., "RA-001", "CSR-001")
- Must be unique across all assessments

### Score Validations
- Confidentiality, Integrity, Availability: 1-5
- Likelihood: 1-5
- Control Effectiveness: 0-100
- Inherent Score: Must equal likelihood × max_impact
- Residual Score: Must equal inherent_score × (1 - control_effectiveness/100)

### Status Validations
- When status is "Approved":
  - `approved_by` is required
  - `approval_date` is required

## Error Responses

**400 Bad Request:**
```json
{
  "field_name": ["Error message"],
  "non_field_errors": ["General error message"]
}
```

**404 Not Found:**
```json
{
  "detail": "Not found."
}
```

**500 Internal Server Error:**
```json
{
  "detail": "Internal server error"
}
```

## Usage Examples

### Create a New Assessment
```bash
curl -X POST http://localhost:8000/api/assessments/ \
  -H "Content-Type: application/json" \
  -d '{
    "asset_name": "Customer Database",
    "asset_owner": "Database Team",
    "risk_area": "Data Security Risk",
    "tactical_risk": "Data Leakage Risk",
    "threat_source": "Internal (Malicious Insider)",
    "vulnerability": "Insufficient access controls",
    "confidentiality": 5,
    "integrity": 4,
    "availability": 4,
    "likelihood": 3,
    "treatment_strategy": "Mitigate",
    "current_controls": "Basic access controls"
  }'
```

### Filter Assessments by Risk Level
```bash
curl "http://localhost:8000/api/assessments/?risk_level=high&ordering=-inherent_score"
```

### Search Assessments
```bash
curl "http://localhost:8000/api/assessments/?search=database"
```

### Get Dashboard KPIs
```bash
curl http://localhost:8000/api/dashboard/kpis/
```

## Database Schema

The RiskAssessment model creates a table named `risk_assessments` with the following structure:

```sql
CREATE TABLE risk_assessments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    risk_id VARCHAR(20) UNIQUE NOT NULL,
    asset_name VARCHAR(255) NOT NULL,
    asset_owner VARCHAR(255) NOT NULL,
    risk_area VARCHAR(255) NOT NULL,
    tactical_risk VARCHAR(255) NOT NULL,
    threat_source VARCHAR(255) NOT NULL,
    vulnerability TEXT NOT NULL,
    confidentiality INTEGER NOT NULL CHECK (confidentiality BETWEEN 1 AND 5),
    integrity INTEGER NOT NULL CHECK (integrity BETWEEN 1 AND 5),
    availability INTEGER NOT NULL CHECK (availability BETWEEN 1 AND 5),
    likelihood INTEGER NOT NULL CHECK (likelihood BETWEEN 1 AND 5),
    inherent_score INTEGER NOT NULL,
    control_effectiveness INTEGER NOT NULL CHECK (control_effectiveness BETWEEN 0 AND 100),
    residual_score INTEGER NOT NULL,
    treatment_strategy VARCHAR(20) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'Draft',
    assessor_name VARCHAR(255) NOT NULL,
    assessment_date DATE NOT NULL,
    current_controls TEXT,
    suggested_controls TEXT,
    risk_scenario TEXT,
    impact_category VARCHAR(100),
    document_version VARCHAR(10) DEFAULT '1.0',
    reviewed_by VARCHAR(255),
    approved_by VARCHAR(255),
    approval_date DATE,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL
);
```

## Next Steps

1. **Database Migration**: Run `python manage.py makemigrations` and `python manage.py migrate`
2. **Testing**: Create unit tests for the API endpoints
3. **Authentication**: Implement proper authentication and authorization
4. **Documentation**: Use drf-spectacular or drf-yasg for automatic API documentation
5. **Frontend Integration**: Update the React frontend to use the new API endpoints
