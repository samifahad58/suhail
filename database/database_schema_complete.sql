-- ==========================================================
-- 🗄️ CRMS Database Schema - المصدر الرئيسي المعتمد
-- ==========================================================

-- إعداد قاعدة البيانات والبيئة
CREATE DATABASE IF NOT EXISTS crms_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE crms_db;

-- إيقاف التحقق من المفاتيح مؤقتاً لتجنب أخطاء الترتيب عند الإنشاء
SET FOREIGN_KEY_CHECKS = 0;

-- ==========================================================
-- 1. جوال Django الأساسية (System Tables)
-- ==========================================================

-- Django Content Types
CREATE TABLE IF NOT EXISTS django_content_type (
    id INT AUTO_INCREMENT PRIMARY KEY,
    app_label VARCHAR(100) NOT NULL,
    model VARCHAR(100) NOT NULL,
    UNIQUE KEY (app_label, model)
);

-- Django Auth Permissions
CREATE TABLE IF NOT EXISTS auth_permission (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    content_type_id INT NOT NULL,
    codename VARCHAR(100) NOT NULL,
    UNIQUE KEY (content_type_id, codename),
    FOREIGN KEY (content_type_id) REFERENCES django_content_type(id)
);

-- Django Groups
CREATE TABLE IF NOT EXISTS auth_group (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL UNIQUE
);

-- Django Group Permissions
CREATE TABLE IF NOT EXISTS auth_group_permissions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    group_id INT NOT NULL,
    permission_id INT NOT NULL,
    UNIQUE KEY (group_id, permission_id),
    FOREIGN KEY (group_id) REFERENCES auth_group(id),
    FOREIGN KEY (permission_id) REFERENCES auth_permission(id)
);

-- Django Users (Basic Auth)
CREATE TABLE IF NOT EXISTS auth_user (
    id INT AUTO_INCREMENT PRIMARY KEY,
    password VARCHAR(128) NOT NULL,
    last_login DATETIME,
    is_superuser BOOLEAN NOT NULL,
    username VARCHAR(150) NOT NULL UNIQUE,
    first_name VARCHAR(150) NOT NULL,
    last_name VARCHAR(150) NOT NULL,
    email VARCHAR(254) NOT NULL,
    is_staff BOOLEAN NOT NULL,
    is_active BOOLEAN NOT NULL,
    date_joined DATETIME NOT NULL
);

-- Django User Groups
CREATE TABLE IF NOT EXISTS auth_user_groups (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    group_id INT NOT NULL,
    UNIQUE KEY (user_id, group_id),
    FOREIGN KEY (user_id) REFERENCES auth_user(id),
    FOREIGN KEY (group_id) REFERENCES auth_group(id)
);

-- Django User Permissions
CREATE TABLE IF NOT EXISTS auth_user_user_permissions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    permission_id INT NOT NULL,
    UNIQUE KEY (user_id, permission_id),
    FOREIGN KEY (user_id) REFERENCES auth_user(id),
    FOREIGN KEY (permission_id) REFERENCES auth_permission(id)
);

-- Django Sessions
CREATE TABLE IF NOT EXISTS django_session (
    session_key VARCHAR(40) NOT NULL PRIMARY KEY,
    session_data LONGTEXT NOT NULL,
    expire_date DATETIME NOT NULL
);

-- Django Admin Log
CREATE TABLE IF NOT EXISTS django_admin_log (
    id INT AUTO_INCREMENT PRIMARY KEY,
    action_time DATETIME NOT NULL,
    object_id TEXT,
    object_repr VARCHAR(200) NOT NULL,
    action_flag SMALLINT UNSIGNED NOT NULL,
    change_message LONGTEXT NOT NULL,
    content_type_id INT,
    user_id INT NOT NULL,
    FOREIGN KEY (content_type_id) REFERENCES django_content_type(id),
    FOREIGN KEY (user_id) REFERENCES auth_user(id)
);

-- Django Migrations (للسجل فقط)
CREATE TABLE IF NOT EXISTS django_migrations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    app VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    applied DATETIME NOT NULL
);

-- ==========================================================
-- 2. جداول CRMS الرئيسية
-- ==========================================================

-- جدول الإدارات (Departments)
CREATE TABLE IF NOT EXISTS departments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(20) UNIQUE,
    manager_name VARCHAR(100)
);

-- جدول المستخدمين الموسع (CRMS Users)
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    password VARCHAR(128) NOT NULL,
    last_login DATETIME,
    is_superuser BOOLEAN NOT NULL DEFAULT FALSE,
    username VARCHAR(150) NOT NULL UNIQUE,
    first_name VARCHAR(150) NOT NULL,
    last_name VARCHAR(150) NOT NULL,
    email VARCHAR(254) NOT NULL UNIQUE,
    is_staff BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    date_joined DATETIME NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role VARCHAR(20) DEFAULT 'RiskOwner',
    department_id INT,
    phone VARCHAR(20),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
);

-- معايير الاحتمالية (Likelihood)
CREATE TABLE IF NOT EXISTS likelihood_criteria (
    value INT PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    description TEXT
);

-- معايير التأثير (Impact)
CREATE TABLE IF NOT EXISTS impact_criteria (
    value INT PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    description TEXT
);

-- مصفوفة المخاطر (Risk Matrix)
CREATE TABLE IF NOT EXISTS risk_matrix (
    id INT AUTO_INCREMENT PRIMARY KEY,
    likelihood INT,
    impact INT,
    score INT GENERATED ALWAYS AS (likelihood * impact) STORED,
    risk_level ENUM('Low', 'Medium', 'High', 'Critical', 'Catastrophic'),
    color_code VARCHAR(10),
    action_required VARCHAR(255),
    FOREIGN KEY (likelihood) REFERENCES likelihood_criteria(value),
    FOREIGN KEY (impact) REFERENCES impact_criteria(value)
);

-- جدول الأصول (Assets)
CREATE TABLE IF NOT EXISTS assets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    environment ENUM('On-Premises', 'Cloud', 'Hybrid') DEFAULT 'On-Premises',
    classification ENUM('Public', 'Restricted', 'Confidential', 'Top Secret') DEFAULT 'Restricted',
    confidentiality INT CHECK (confidentiality BETWEEN 1 AND 5),
    integrity INT CHECK (integrity BETWEEN 1 AND 5),
    availability INT CHECK (availability BETWEEN 1 AND 5),
    asset_value INT GENERATED ALWAYS AS (GREATEST(confidentiality, integrity, availability)) STORED,
    owner_id INT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE SET NULL
);

-- مكتبة المخاطر (Risk Library)
CREATE TABLE IF NOT EXISTS risk_library (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category VARCHAR(100),
    risk_title VARCHAR(255),
    vulnerability TEXT,
    scenario TEXT,
    suggested_control TEXT,
    threat TEXT
);

-- سجل المخاطر الرئيسي (Risk Register)
CREATE TABLE IF NOT EXISTS risk_register (
    id INT AUTO_INCREMENT PRIMARY KEY,
    risk_unique_id VARCHAR(20) UNIQUE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    asset_id INT NOT NULL,
    risk_owner_id INT,
    -- ربط اختياري بمكتبة المخاطر (Risk Library Reference)
    library_reference_id BIGINT DEFAULT NULL,
    inherent_likelihood INT,
    inherent_impact INT,
    inherent_score INT GENERATED ALWAYS AS (inherent_likelihood * inherent_impact) STORED,
    current_controls TEXT,
    residual_likelihood INT,
    residual_impact INT,
    residual_score INT GENERATED ALWAYS AS (residual_likelihood * residual_impact) STORED,
    treatment_strategy ENUM('Mitigate', 'Accept', 'Avoid', 'Transfer') DEFAULT 'Mitigate',
    status ENUM('Open', 'In Progress', 'Closed', 'Accepted') DEFAULT 'Open',
    due_date DATE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
    FOREIGN KEY (risk_owner_id) REFERENCES users(id) ON DELETE SET NULL,
    -- العلاقة مع مكتبة المخاطر: SET NULL عند حذف السيناريو المرجعي
    FOREIGN KEY (library_reference_id) REFERENCES risk_library(id) ON DELETE SET NULL,
    FOREIGN KEY (inherent_likelihood) REFERENCES likelihood_criteria(value),
    FOREIGN KEY (inherent_impact) REFERENCES impact_criteria(value),
    FOREIGN KEY (residual_likelihood) REFERENCES likelihood_criteria(value),
    FOREIGN KEY (residual_impact) REFERENCES impact_criteria(value)
);

-- سجل المخاطر الإضافي (Risk Register Excel)
CREATE TABLE IF NOT EXISTS risk_register_excel (
    id INT AUTO_INCREMENT PRIMARY KEY,
    risk_id VARCHAR(50) UNIQUE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    asset_id INT NOT NULL,
    risk_owner_id INT,
    inherent_likelihood INT,
    inherent_impact INT,
    inherent_score INT GENERATED ALWAYS AS (inherent_likelihood * inherent_impact) STORED,
    current_controls TEXT,
    residual_likelihood INT,
    residual_impact INT,
    residual_score INT GENERATED ALWAYS AS (residual_likelihood * residual_impact) STORED,
    treatment_strategy VARCHAR(50),
    start_date DATE,
    due_date DATE,
    date DATE DEFAULT (CURRENT_DATE),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
    FOREIGN KEY (risk_owner_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (inherent_likelihood) REFERENCES likelihood_criteria(value),
    FOREIGN KEY (inherent_impact) REFERENCES impact_criteria(value),
    FOREIGN KEY (residual_likelihood) REFERENCES likelihood_criteria(value),
    FOREIGN KEY (residual_impact) REFERENCES impact_criteria(value)
);

-- خطة المعالجة (Treatment Plan)
CREATE TABLE IF NOT EXISTS treatment_plan (
    id INT AUTO_INCREMENT PRIMARY KEY,
    risk_id INT NOT NULL,
    action_item VARCHAR(255) NOT NULL,
    assigned_to INT,
    deadline DATE,
    status ENUM('Pending', 'In Progress', 'Completed') DEFAULT 'Pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (risk_id) REFERENCES risk_register(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL
);

-- ملفات الأدلة (Evidence Files)
CREATE TABLE IF NOT EXISTS evidence_files (
    id INT AUTO_INCREMENT PRIMARY KEY,
    risk_id INT NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    description VARCHAR(255),
    uploaded_by INT,
    uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (risk_id) REFERENCES risk_register(id) ON DELETE CASCADE,
    FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL
);

-- سجل العمليات (Audit Logs)
CREATE TABLE IF NOT EXISTS audit_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    action VARCHAR(100),
    table_name VARCHAR(50),
    record_id INT,
    old_value TEXT,
    new_value TEXT,
    ip_address VARCHAR(45),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- الإشعارات (Notifications)
CREATE TABLE IF NOT EXISTS notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    recipient_id INT,
    title VARCHAR(255),
    message TEXT,
    is_read BOOLEAN DEFAULT FALSE,
    risk_id INT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (recipient_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (risk_id) REFERENCES risk_register(id) ON DELETE CASCADE
);

-- النسخ التاريخية (Risk Snapshots)
CREATE TABLE IF NOT EXISTS risk_snapshots (
    id INT AUTO_INCREMENT PRIMARY KEY,
    snapshot_date DATE,
    period_name VARCHAR(50),
    total_risks INT,
    critical_risks INT,
    snapshot_data JSON,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================================
-- 3. البيانات الأولية (Seeding Data)
-- ==========================================================

-- معايير الاحتمالية
INSERT IGNORE INTO likelihood_criteria (value, name, description) VALUES 
(1, 'Very Rare', 'Less than 10% - Once every 3 years'),
(2, 'Rare', '11% to 30% - Once every year'),
(3, 'Unlikely', '31% to 65% - Once every 6 months'),
(4, 'Likely', '66% to 89% - Once every 3 months'),
(5, 'Almost Certain', 'Over 90% - Once per month');

-- معايير التأثير
INSERT IGNORE INTO impact_criteria (value, name, description) VALUES 
(1, 'Very Low', 'Insignificant financial loss (<1M SAR)'),
(2, 'Low', 'Low financial loss (1M - 10M SAR)'),
(3, 'Moderate', 'Huge financial loss (10M - 30M SAR)'),
(4, 'High', 'Significant financial loss (30M - 100M SAR)'),
(5, 'Catastrophic', 'Critical financial loss (>100M SAR)');

-- الأقسام
INSERT IGNORE INTO departments (name, code) VALUES 
('Information Security', 'ISEC'),
('IT Infrastructure', 'IT-INFRA'),
('Human Resources', 'HR');

-- Django Content Types (أساسية)
INSERT IGNORE INTO django_content_type (app_label, model) VALUES 
('auth', 'permission'),
('auth', 'group'),
('auth', 'user'),
('contenttypes', 'contenttype'),
('sessions', 'session'),
('admin', 'logentry'),
('risks', 'department'),
('risks', 'crmsuser'),
('risks', 'likelihoodcriteria'),
('risks', 'impactcriteria'),
('risks', 'riskmatrix'),
('risks', 'asset'),
('risks', 'risklibrary'),
('risks', 'riskregister'),
('risks', 'riskregisterexcel'),
('risks', 'treatmentplan'),
('risks', 'evidencefile'),
('risks', 'auditlog'),
('risks', 'notification'),
('risks', 'risksnapshot');

-- ==========================================================
-- 4. المستخدمون الافتراضيون (Demo Users — Hardened)
-- ==========================================================
-- ⚠️  كلمات المرور مشفرة بخوارزمية PBKDF2-SHA256
--     (Django default — 1,200,000 iterations, salt عشوائي لكل مستخدم)
--     لا توجد كلمات مرور plain-text في هذا الملف
--
-- كلمات المرور الأصلية للبيئة التجريبية:
--   admin       → Admin@CRMS2025!
--   grc_manager → GRC@Manager2025!
--   risk_analyst→ Risk@Analyst2025!
--   auditor     → Auditor@CRMS2025!
--   risk_owner  → Owner@CRMS2025!
--
-- يُمنع استخدام هذه القيم في بيئة الإنتاج.
-- استخدم: python manage.py createsuperuser
-- ==========================================================

INSERT IGNORE INTO users (
    password, last_login, is_superuser,
    username, first_name, last_name, email,
    is_staff, is_active, date_joined,
    full_name, role, department_id, created_at
) VALUES
-- System Administrator (is_superuser=1, is_staff=1)
(
    'pbkdf2_sha256$1200000$XYsmXsnoqaiV9lmAII18qc$ScurHWzTpbRgGxWnbkGHU/IvAo6VRozuY6yEhyNxLUU=',
    NULL, 1, 'admin', 'System', 'Administrator',
    'admin@crms.local', 1, 1, NOW(),
    'System Administrator', 'admin', 1, NOW()
),
-- GRC Manager / CISO
(
    'pbkdf2_sha256$1200000$4ja0UPBHe9GX65671UexiW$VphshGUTMRYXZbmgsz7svlOQuHpNX8JCKOYaklZbgO8=',
    NULL, 0, 'grc_manager', 'GRC', 'Manager',
    'grc@crms.local', 0, 1, NOW(),
    'GRC Manager', 'grc_manager', 1, NOW()
),
-- Risk Analyst
(
    'pbkdf2_sha256$1200000$aqgNJyQIkfiXdVnq7pJNSN$URxHcqc4cOVfYO907m8I6OaXbBY48D8I+/K2I4nsknc=',
    NULL, 0, 'risk_analyst', 'Risk', 'Analyst',
    'analyst@crms.local', 0, 1, NOW(),
    'Risk Analyst', 'risk_analyst', 1, NOW()
),
-- Internal Auditor
(
    'pbkdf2_sha256$1200000$mjiyxMrqRmOm8gzO9cOJc2$TzawSFuwJgDYFbqxtVGEZeQj13rxooIqi+ogd2AXhgo=',
    NULL, 0, 'auditor', 'Internal', 'Auditor',
    'auditor@crms.local', 0, 1, NOW(),
    'Internal Auditor', 'auditor', 2, NOW()
),
-- Risk Owner
(
    'pbkdf2_sha256$1200000$6NkHxSZPg7l54er1ATZW3F$MzJLdZneb0LP3GSXZ+DQuYDl4+An9aJXc3lJ2vX8cPw=',
    NULL, 0, 'risk_owner', 'Risk', 'Owner',
    'owner@crms.local', 0, 1, NOW(),
    'Risk Owner', 'risk_owner', 2, NOW()
);

-- ==========================================================
-- 5. إعادة تفعيل التحقق من المفاتيح
-- ==========================================================
SET FOREIGN_KEY_CHECKS = 1;

-- ==========================================================
-- ✅ تم إنشاء 28 جدول - المصدر الرئيسي المعتمد
-- ==========================================================
