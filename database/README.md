# 🗄️ Database Documentation | توثيق قاعدة البيانات

## 📌 Project Overview | نبذة عن المشروع
This database is the core of the **Cybersecurity Risk Management System (CRMS)**. It is designed following the **NCA (NFCRM)** standards to manage assets, assess risks (Inherent & Residual), and track treatment plans.

تم تصميم قاعدة البيانات هذه لتكون العمود الفقري لنظام إدارة مخاطر الأمن السيبراني (CRMS)، مع الالتزام بمعايير الهيئة الوطنية للأمن السيبراني (NCA) لإدارة الأصول وتقييم المخاطر ومتابعة خطط المعالجة.

---

## 🎯 SQL-First Approach | الاعتماد الكلي على SQL

**هذا المشروع يعتمد بشكل كلي على ملف SQL بدلاً من Django Migrations**

### ✅ لماذا SQL-First؟
- ⚡ **أسرع** في التثبيت والتحديث
- 🎯 **مصدر واحد** للتحكم في قاعدة البيانات
- 📊 **شفافية كاملة** - ترى كل الجداول والعلاقات
- 🛡️ **تحكم كامل** في الهيكل والبيانات
- 🚀 **سهولة** في النشر والنقل

---

## 🚀 Setup & Installation | طريقة التشغيل

### 🎯 الطريقة الموصى بها: SQL-First (خطوتين فقط)

#### الخطوة 1: تثبيت قاعدة البيانات
```bash
cd database
install_database.bat
```

#### الخطوة 2: تشغيل السيرفر
```bash
cd ../backend
python manage.py runserver
```

### 📋 التفاصيل الكاملة للخطوات:

#### 1. المتطلبات الأساسية
- ✅ **Python 3.8+**
- ✅ **XAMPP** مع MySQL و Apache
- ✅ **Git** (لنسخ المشروع)

#### 2. تثبيت الاعتماديات
```bash
cd backend
pip install -r requirements.txt
pip install mysqlclient
```

#### 3. تشغيل XAMPP
- شغل XAMPP Control Panel
- تأكد MySQL و Apache يعملان باللون الأخضر
- افتح phpMyAdmin من http://localhost/phpmyadmin

#### 4. تثبيت قاعدة البيانات (الخطوة الأهم)
```bash
cd database
install_database.bat
```

**ماذا يفعل هذا السكربت؟**
- 🗄️ ينشئ قاعدة البيانات `crms_db`
- 📊 ينشئ 28 جدول متكامل
- 🌱 يضيف بيانات أولية (معايير + أقسام)
- 🔧 يجعل SQL هو المصدر الرئيسي

#### 5. تشغيل المشروع
```bash
cd ../backend
python manage.py runserver
```

#### 6. التحقق من النجاح
- افتح http://127.0.0.1:8000/admin
- افتح http://127.0.0.1:8000/api

---

## 📊 هيكل قاعدة البيانات (28 جدول)

### جوال Django الأساسية (11 جدول)
1. `django_content_type` - أنواع المحتوى
2. `auth_permission` - الصلاحيات
3. `auth_group` - المجموعات
4. `auth_group_permissions` - صلاحيات المجموعات
5. `auth_user` - مستخدمي Django
6. `auth_user_groups` - مجموعات المستخدمين
7. `auth_user_user_permissions` - صلاحيات المستخدمين
8. `django_session` - جلسات المستخدمين
9. `django_admin_log` - سجلات الإدارة
10. `django_migrations` - سجل الـ migrations (للإشارة فقط)
11. `auth_user` - جدول المستخدمين الأساسي

### جوال CRMS الرئيسية (17 جدول)
12. `departments` - الأقسام الإدارية
13. `users` - المستخدمون الموسع (CRMS)
14. `likelihood_criteria` - معايير الاحتمالية
15. `impact_criteria` - معايير التأثير
16. `risk_matrix` - مصفوفة المخاطر
17. `assets` - سجل الأصول
18. `risk_library` - مكتبة المخاطر
19. `risk_register` - سجل المخاطر الرئيسي
20. `risk_register_excel` - سجل المخاطر الإضافي
21. `treatment_plan` - خطط المعالجة
22. `evidence_files` - ملفات الأدلة
23. `audit_logs` - سجلات التدقيق
24. `notifications` - الإشعارات
25. `risk_snapshots` - لقطات المخاطر

---

## 🔄 التحديثات المستقبلية

### ✅ كيفية التحديث:
1. **عدّل ملف** `database_schema_complete.sql`
2. **شغل السكربت:** `install_database.bat`
3. **أعد تشغيل** السيرفر

### 📋 أنواع التحديثات الممكنة:
- ➕ **إضافة جدول جديد**
- 🔧 **تعديل عمود موجود**
- 📝 **إضافة حقل جديد**
- 🔗 **إضافة علاقات جديدة**
- 🌱 **تحديث البيانات الأولية**

---

## 🛠️ Technical Specifications | المواصفات التقنية

* **Database Engine:** MySQL (RDBMS).
* **Character Set:** `utf8mb4` (Full Unicode support for Arabic).
* **Tables Count:** 28 tables (11 Django + 17 CRMS).
* **Primary Source:** SQL File (not Django Migrations).
* **Key Features:** 
  * Automated Risk Scoring (Likelihood x Impact).
  * CIA Triad Asset Valuation.
  * Relational Integrity with Foreign Keys.
  * SQL-First Architecture.

---

## 🏗️ Schema Highlights | أهم الجداول

* **`users` & `departments`:** Management of roles and organizational structure.
* **`assets`:** Inventory with CIA assessment (Confidentiality, Integrity, Availability).
* **`risk_register`:** The main table for tracking inherent and residual risks.
* **`treatment_plan` & `evidence_files`:** Action tracking and audit compliance.

---

## 🔒 Security Note | ملاحظة أمنية
The schema includes a `password_hash` column. **Never store plain-text passwords.** Always use hashing algorithms like BCrypt when interacting with the database through the Backend.

يتضمن الهيكل عموداً لكلمات المرور المشفرة. **لا تقم أبداً بتخزين كلمات المرور بصيغة نصية.**

---

## 🆘 Troubleshooting | حل المشاكل

### مشكلة: MySQL not found
```bash
# تأكد من تثبيت MySQL client
pip install mysqlclient
# أو استخدم phpMyAdmin مباشرة
```

### مشكلة: Access denied
```bash
# تحقق من إعدادات MySQL في XAMPP
# المستخدم: root
# كلمة المرور: فارغة
```

### مشكلة: Server doesn't start
```bash
# تحقق من إعدادات settings.py
# يجب أن يحتوي على:
MIGRATION_MODULES = DisableMigrations()
```

---

## 🎉 النتيجة النهائية

بعد اتباع هذه الخطوات:
- ✅ **قاعدة بيانات كاملة** بـ 28 جدول
- ✅ **نظام يعتمد على SQL** بشكل كلي
- ✅ **بيانات أولية جاهزة**
- ✅ **سيرفر يعمل بدون مشاكل**

**النظام جاهز للاستخدام والتطوير!** 🚀
