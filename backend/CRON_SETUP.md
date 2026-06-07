# إعداد Cron Job — فحص مراجعات السياسات

## الأمر

```bash
python manage.py check_policy_reviews
```

### الخيارات المتاحة

| الخيار | الوصف | القيمة الافتراضية |
|--------|-------|-----------------|
| `--dry-run` | عرض النتائج بدون تنفيذ تغييرات | — |
| `--days-before N` | إرسال تنبيه N يوم قبل الموعد | 30 |

---

## Railway

في Railway dashboard، أنشئ Cron Service جديد وأضف:

- **Command:** `python manage.py check_policy_reviews`
- **Schedule:** `0 8 * * *` (يومياً الساعة 8:00 صباحاً)

---

## Linux / Ubuntu Server

```bash
crontab -e
```

أضف السطر التالي:

```
0 8 * * * cd /path/to/backend && /path/to/.venv/bin/python manage.py check_policy_reviews >> /var/log/crms/policy_reviews.log 2>&1
```

أنشئ مجلد اللوج إذا لم يكن موجوداً:

```bash
mkdir -p /var/log/crms
```

---

## Docker / Docker Compose

أضف في `docker-compose.yml`:

```yaml
services:
  cron:
    build: ./backend
    command: >
      sh -c "echo '0 8 * * * python manage.py check_policy_reviews'
             | crontab - && crond -f"
    environment:
      - DATABASE_URL=${DATABASE_URL}
      - SECRET_KEY=${SECRET_KEY}
```

---

## تشغيل يدوي

```bash
# معاينة بدون تغييرات
python manage.py check_policy_reviews --dry-run

# تنفيذ كامل (30 يوم تنبيه مسبق)
python manage.py check_policy_reviews

# تنبيه قبل 14 يوم فقط
python manage.py check_policy_reviews --days-before 14

# تنبيه قبل أسبوع فقط
python manage.py check_policy_reviews --days-before 7
```

---

## ما يفعله الـ Command

1. **يُغيّر حالة السياسات المنتهية** (`published` / `approved` + `next_review_date < اليوم`) → `expired`
2. **يُنشئ Notifications** لصاحب السياسة ومنشئها ومديري GRC
3. **مضمون idempotency** — تشغيله عدة مرات لا يضاعف الإشعارات (`get_or_create`)
4. **يُنبّه على السياسات القاربة الموعد** (خلال N يوم — افتراضي 30)

---

## API Endpoint

```
GET /api/policies/review-alerts/
```

يرجع:

```json
{
  "expired":        [{ "id": 1, "title": "...", "next_review_date": "2025-01-01", "status": "expired" }],
  "upcoming":       [{ "id": 2, "title": "...", "next_review_date": "2025-03-15", "status": "published" }],
  "expired_count":  1,
  "upcoming_count": 1,
  "total_published": 12
}
```
