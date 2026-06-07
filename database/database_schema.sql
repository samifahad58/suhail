-- ==========================================================
-- 1. إعداد قاعدة البيانات والبيئة
-- ==========================================================
CREATE DATABASE IF NOT EXISTS crms_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE crms_db;

-- إيقاف التحقق من المفاتيح مؤقتاً لتجنب أخطاء الترتيب عند الإنشاء
SET FOREIGN_KEY_CHECKS = 0;

-- ==========================================================
-- 2. جداول الهيكل الإداري والمستخدمين
-- ==========================================================

-- جدول الإدارات (Departments)
CREATE TABLE IF NOT EXISTS departments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(20) UNIQUE,
    manager_name VARCHAR(100)
);

-- جدول المستخدمين (Users)
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('Admin', 'RiskManager', 'RiskOwner', 'Auditor') DEFAULT 'RiskOwner',
    department_id INT,
    phone VARCHAR(20),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
);

-- ==========================================================
-- 3. جداول المعايير والثوابت (NCA NFCRM Standards)
-- ==========================================================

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

-- ==========================================================
-- 4. جدول الأصول (Assets Inventory)
-- ==========================================================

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
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE SET NULL
);

-- ==========================================================
-- 5. مكتبة المخاطر وسجل المخاطر (Risk Management)
-- ==========================================================

CREATE TABLE IF NOT EXISTS risk_library (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category VARCHAR(100),
    risk_title VARCHAR(255),
    vulnerability TEXT,
    scenario TEXT,
    suggested_control TEXT
);

CREATE TABLE IF NOT EXISTS risk_register (
    id INT AUTO_INCREMENT PRIMARY KEY,
    risk_unique_id VARCHAR(20) UNIQUE,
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
    treatment_strategy ENUM('Mitigate', 'Accept', 'Avoid', 'Transfer') DEFAULT 'Mitigate',
    status ENUM('Open', 'In Progress', 'Closed', 'Accepted') DEFAULT 'Open',
    due_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
    FOREIGN KEY (risk_owner_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (inherent_likelihood) REFERENCES likelihood_criteria(value),
    FOREIGN KEY (inherent_impact) REFERENCES impact_criteria(value),
    FOREIGN KEY (residual_likelihood) REFERENCES likelihood_criteria(value),
    FOREIGN KEY (residual_impact) REFERENCES impact_criteria(value)
);

-- ==========================================================
-- 6. خطة المعالجة والمرفقات
-- ==========================================================

CREATE TABLE IF NOT EXISTS treatment_plan (
    id INT AUTO_INCREMENT PRIMARY KEY,
    risk_id INT NOT NULL,
    action_item VARCHAR(255) NOT NULL,
    assigned_to INT,
    deadline DATE,
    status ENUM('Pending', 'In Progress', 'Completed') DEFAULT 'Pending',
    FOREIGN KEY (risk_id) REFERENCES risk_register(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS evidence_files (
    id INT AUTO_INCREMENT PRIMARY KEY,
    risk_id INT NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    description VARCHAR(255),
    uploaded_by INT,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (risk_id) REFERENCES risk_register(id) ON DELETE CASCADE
);

-- ==========================================================
-- 7. جداول الرقابة والمتابعة الاحترافية (الجديدة)
-- ==========================================================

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
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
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
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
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
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================================
-- 8. البيانات الأولية (Seeding Data)
-- ==========================================================

INSERT INTO likelihood_criteria (value, name, description) VALUES 
(1, 'Very Rare', 'Less than 10% - Once every 3 years'),
(2, 'Rare', '11% to 30% - Once every year'),
(3, 'Unlikely', '31% to 65% - Once every 6 months'),
(4, 'Likely', '66% to 89% - Once every 3 months'),
(5, 'Almost Certain', 'Over 90% - Once per month');

INSERT INTO impact_criteria (value, name, description) VALUES 
(1, 'Very Low', 'Insignificant financial loss (<1M SAR)'),
(2, 'Low', 'Low financial loss (1M - 10M SAR)'),
(3, 'Moderate', 'Huge financial loss (10M - 30M SAR)'),
(4, 'High', 'Significant financial loss (30M - 100M SAR)'),
(5, 'Catastrophic', 'Critical financial loss (>100M SAR)');

INSERT INTO departments (name, code) VALUES 
('Information Security', 'ISEC'),
('IT Infrastructure', 'IT-INFRA'),
('Human Resources', 'HR');

-- إعادة تفعيل التحقق من المفاتيح
SET FOREIGN_KEY_CHECKS = 1;