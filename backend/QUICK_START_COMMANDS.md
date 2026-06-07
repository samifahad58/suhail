# 🚀 أوامر سريعة للبدء

## 1. تثبيت المتطلبات
```bash
# تثبيت مكتبات MySQL
pip install mysqlclient pymysql

# أو إذا واجهت مشاكل مع mysqlclient
pip install pymysql
```

## 2. تشغيل inspectdb
```bash
# الانتقال إلى مجلد backend
cd backend

# توليد الموديلات من قاعدة البيانات
python manage.py inspectdb > risks/models_generated.py

# استبدال الموديلات الحالية
mv risks/models.py risks/models_backup.py
mv risks/models_generated.py risks/models.py
```

## 3. تعديل managed = False إلى True
```python
# في كل موديل، قم بتغيير:
class Meta:
    managed = False

# إلى:
class Meta:
    managed = True
```

## 4. اختبار الاتصال
```bash
# التحقق من الاتصال بقاعدة البيانات
python manage.py check

# تشغيل السيرفر
python manage.py runserver
```

## 5. اختبار API
```bash
# اختبار endpoint الجديد
curl http://localhost:8000/api/assessments/

# أو في PowerShell
Invoke-RestMethod -Uri "http://localhost:8000/api/assessments/" -Method GET
```

## 🔧 إذا واجهت مشاكل

### مشكلة MySQL connection
```bash
# تأكد من MySQL يعمل
# في XAMPP: ابدأ Apache و MySQL
# أو: net start mysql

# اختبار الاتصال
mysql -u root -p -e "SHOW DATABASES;"
```

### مشكلة pymysql
```bash
# إزالة mysqlclient وتثبيت pymysql
pip uninstall mysqlclient
pip install pymysql
```

### مشكلة permissions
```bash
# منح صلاحيات للمستخدم
mysql -u root -p -e "GRANT ALL PRIVILEGES ON crms_db.* TO 'root'@'localhost';"
mysql -u root -p -e "FLUSH PRIVILEGES;"
```

## 📋 قائمة التحقق
- [ ] MySQL يعمل
- [ ] قاعدة البيانات crms_db موجودة
- [ ] مكتبة mysqlclient أو pymysql مثبتة
- [ ] settings.py تم تحديثه
- [ ] inspectdb تم تشغيله
- [ ] managed = True في الموديلات
- [ ] python manage.py check يعمل بدون أخطاء
- [ ] السيرفر يعمل على localhost:8000
