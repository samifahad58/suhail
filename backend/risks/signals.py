"""
CRMS Audit Trail — Django Signals
==================================
يسجّل تلقائياً كل عمليات الإنشاء والتحديث والحذف
للجداول الحساسة في جدول tbl_audit_log.

التقنية المستخدمة:
  - post_save  → يُطلق بعد INSERT أو UPDATE
  - post_delete → يُطلق بعد DELETE
  - threading.local() → لتمرير بيانات الطلب (IP، User-Agent)
    من الـ middleware إلى الـ signal بأمان.
"""

import threading
import json
import logging

from django.db.models.signals import post_save, post_delete, pre_save
from django.dispatch import receiver

logger = logging.getLogger(__name__)

# ──────────────────────────────────────────────────────────
# Thread-local store: يملأه AuditMiddleware في كل طلب HTTP
# ──────────────────────────────────────────────────────────
_audit_local = threading.local()


def get_current_request_meta():
    """
    يُعيد (user, ip_address, user_agent) من thread-local.
    يُعيد (None, None, None) إذا لم يكن هناك طلب HTTP نشط
    (مثل الأوامر Management Commands).

    يستخدم القيم المستخرجة مسبقاً بواسطة AuditMiddleware
    (audit_client_ip, audit_user_agent) مع fallback للاستخراج المباشر.
    """
    request = getattr(_audit_local, 'request', None)
    if request is None:
        return None, None, None
    user = request.user if request.user.is_authenticated else None
    # استخدام القيم المحسوبة من الـ middleware، مع fallback
    ip = getattr(request, 'audit_client_ip', None)
    if ip is None:
        xff = request.META.get('HTTP_X_FORWARDED_FOR')
        if xff:
            ip = xff.split(',')[0].strip() or None
        if not ip:
            ip = request.META.get('REMOTE_ADDR')
    ua = getattr(request, 'audit_user_agent', None)
    if ua is None:
        ua = (request.META.get('HTTP_USER_AGENT') or '')[:500]
    return user, ip or None, ua or None


def _model_to_dict(instance, exclude=('password',)):
    """تحويل نموذج Django إلى dict قابل للتسجيل في JSON."""
    from django.forms.models import model_to_dict
    try:
        data = model_to_dict(instance)
        # استبعاد الحقول الحساسة
        for field in exclude:
            data.pop(field, None)
        # تحويل القيم غير-serializable إلى string
        for k, v in list(data.items()):
            try:
                json.dumps(v)
            except (TypeError, ValueError):
                data[k] = str(v)
        return data
    except Exception:
        return {}


def _write_audit(action_type, object_type, instance,
                 old_values=None, new_values=None, description=''):
    """
    يكتب سجلاً واحداً في tbl_audit_log.
    يُستدعى من داخل كل handler.
    مُحاط بـ try/except لضمان أن فشل التسجيل لا يوقف العملية الأصلية.
    """
    try:
        from .models import AuditLog   # import داخل الدالة لتجنب الـ circular import

        user, ip, ua = get_current_request_meta()

        # استخراج اسم الكائن بأمان
        try:
            obj_name = str(instance)[:255]
        except Exception:
            obj_name = f'{instance.__class__.__name__}:{instance.pk}'

        AuditLog.objects.create(
            user=user,
            action_type=action_type,
            object_type=object_type,
            object_id=str(instance.pk),
            object_name=obj_name,
            description=description or f'{action_type} on {object_type} #{instance.pk}',
            old_values=old_values,
            new_values=new_values,
            ip_address=ip,
            user_agent=ua,
        )
    except Exception as exc:
        # لا نوقف العملية الأصلية بسبب فشل التسجيل
        logger.warning('AuditLog write failed for %s #%s: %s',
                       object_type, getattr(instance, 'pk', '?'), exc)


# ══════════════════════════════════════════════════════════
# Snapshot قبل التحديث — pre_save يحفظ القيم القديمة
# ══════════════════════════════════════════════════════════

@receiver(pre_save)
def _capture_old_values(sender, instance, **kwargs):
    """
    قبل أي UPDATE، يجلب القيم القديمة من DB ويحفظها
    في instance.__audit_old__ لاستخدامها في post_save.
    """
    AUDITED = _AUDITED_MODELS()
    if sender not in AUDITED:
        return
    if instance.pk:
        try:
            old = sender.objects.get(pk=instance.pk)
            instance.__audit_old__ = _model_to_dict(old)
        except sender.DoesNotExist:
            instance.__audit_old__ = None
    else:
        instance.__audit_old__ = None


# ══════════════════════════════════════════════════════════
# post_save — يُطلق بعد INSERT أو UPDATE
# ══════════════════════════════════════════════════════════

@receiver(post_save)
def _handle_save(sender, instance, created, **kwargs):
    AUDITED = _AUDITED_MODELS()
    if sender not in AUDITED:
        return

    meta = AUDITED[sender]
    new_vals = _model_to_dict(instance)

    if created:
        _write_audit(
            action_type='create',
            object_type=meta['object_type'],
            instance=instance,
            old_values=None,
            new_values=new_vals,
            description=f'New {meta["label"]} created',
        )
    else:
        old_vals = getattr(instance, '__audit_old__', None)
        # احسب الحقول التي تغيّرت فعلياً
        changed = {}
        if old_vals:
            for field, new_v in new_vals.items():
                old_v = old_vals.get(field)
                if old_v != new_v:
                    changed[field] = {'from': old_v, 'to': new_v}

        if changed:   # لا تسجّل إذا لم يتغيّر شيء
            _write_audit(
                action_type='update',
                object_type=meta['object_type'],
                instance=instance,
                old_values=old_vals,
                new_values=new_vals,
                description=f'{meta["label"]} updated — changed fields: '
                            + ', '.join(changed.keys()),
            )


# ══════════════════════════════════════════════════════════
# post_delete — يُطلق بعد DELETE
# ══════════════════════════════════════════════════════════

@receiver(post_delete)
def _handle_delete(sender, instance, **kwargs):
    AUDITED = _AUDITED_MODELS()
    if sender not in AUDITED:
        return

    meta = AUDITED[sender]
    _write_audit(
        action_type='delete',
        object_type=meta['object_type'],
        instance=instance,
        old_values=_model_to_dict(instance),
        new_values=None,
        description=f'{meta["label"]} permanently deleted',
    )


# ══════════════════════════════════════════════════════════
# تعريف النماذج المراقبة
# (دالة بدلاً من dict ثابت لتجنب circular import عند load)
# ══════════════════════════════════════════════════════════

def _AUDITED_MODELS():
    """
    يُعيد dict: {ModelClass: {object_type, label}}
    لكل نموذج يجب أن يُراقَب في Audit Trail.
    """
    from .models import (
        RiskRegister, Asset, TreatmentPlan, CRMSUser, EvidenceFile, RiskException,
        PolicyDocument, PolicyApproval,
        ComplianceFramework,
        AuditPlan, AuditFinding,
        KeyRiskIndicator, RiskAppetite,
        Vendor, VendorAssessment,
    )
    return {
        RiskRegister: {
            'object_type': 'risk',
            'label': 'Risk Register',
        },
        Asset: {
            'object_type': 'asset',
            'label': 'Asset',
        },
        TreatmentPlan: {
            'object_type': 'treatment_plan',
            'label': 'Treatment Plan',
        },
        CRMSUser: {
            'object_type': 'user',
            'label': 'User',
        },
        EvidenceFile: {
            'object_type': 'evidence',
            'label': 'Evidence File',
        },
        RiskException: {
            'object_type': 'exception',
            'label': 'Risk Exception',
        },
        PolicyDocument: {
            'object_type': 'policy',
            'label': 'Policy Document',
        },
        PolicyApproval: {
            'object_type': 'policy_approval',
            'label': 'Policy Approval',
        },
        ComplianceFramework: {
            'object_type': 'compliance_framework',
            'label': 'Compliance Framework',
        },
        AuditPlan: {
            'object_type': 'audit_plan',
            'label': 'Audit Plan',
        },
        AuditFinding: {
            'object_type': 'audit_finding',
            'label': 'Audit Finding',
        },
        KeyRiskIndicator: {
            'object_type': 'kri',
            'label': 'Key Risk Indicator',
        },
        RiskAppetite: {
            'object_type': 'risk_appetite',
            'label': 'Risk Appetite',
        },
        Vendor: {
            'object_type': 'vendor',
            'label': 'Vendor',
        },
        VendorAssessment: {
            'object_type': 'vendor_assessment',
            'label': 'Vendor Assessment',
        },
    }


# ══════════════════════════════════════════════════════════
# Evidence freshness — bump linked controls on Evidence update
# ══════════════════════════════════════════════════════════


@receiver(post_save, sender='risks.Evidence')
def _bump_linked_controls_on_evidence_save(sender, instance, created, **kwargs):
    """
    When an Evidence row changes (file replaced, validity extended, marked
    reviewed, freshness flag flips, etc.) bump updated_at on every linked
    ComplianceControl so caches/listings refresh.

    Skipped on initial create — a brand-new evidence has no links yet.
    """
    if created:
        return
    # Use the through-model directly to avoid a second query through the M2M.
    from django.utils import timezone as _tz
    from .models import ComplianceControl, ControlEvidence as _CE
    control_ids = list(
        _CE.objects.filter(evidence_id=instance.pk)
        .values_list('control_id', flat=True)
    )
    if not control_ids:
        return
    ComplianceControl.objects.filter(pk__in=control_ids).update(updated_at=_tz.now())


# ══════════════════════════════════════════════════════════
# Middleware مساعد — ضعه في settings.py → MIDDLEWARE
# ══════════════════════════════════════════════════════════

class AuditMiddleware:
    """
    يُخزّن كل طلب HTTP في thread-local حتى تستطيع
    الـ signals قراءة بيانات المستخدم والـ IP.

    يستخرج عنوان IP العميل من:
      1. X-Forwarded-For (أول عنوان = العميل الأصلي خلف البروكسي)
      2. REMOTE_ADDR (الاتصال المباشر)

    الإضافة في settings.py:
        MIDDLEWARE = [
            ...
            'risks.signals.AuditMiddleware',
        ]
    """
    def __init__(self, get_response):
        self.get_response = get_response

    @staticmethod
    def _get_client_ip(request):
        """
        استخراج عنوان IP العميل الحقيقي.
        يتعامل مع X-Forwarded-For الذي قد يحتوي عدة عناوين
        مفصولة بفاصلة (client, proxy1, proxy2, ...).
        """
        xff = request.META.get('HTTP_X_FORWARDED_FOR')
        if xff:
            # أول عنوان هو العميل الأصلي
            ip = xff.split(',')[0].strip()
            if ip:
                return ip
        return request.META.get('REMOTE_ADDR')

    def __call__(self, request):
        # استخراج وتخزين IP و User-Agent مباشرة على الطلب
        request.audit_client_ip = self._get_client_ip(request)
        request.audit_user_agent = (request.META.get('HTTP_USER_AGENT') or '')[:500]
        _audit_local.request = request
        try:
            response = self.get_response(request)
        finally:
            # تنظيف بعد انتهاء الطلب
            _audit_local.request = None
        return response
