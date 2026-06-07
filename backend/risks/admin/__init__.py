"""
risks/admin/ package — Django admin registrations for the سهيل GRC Platform.
Auto-discovery will find this package because __init__.py exists here.
"""

from django.contrib import admin

from .risk_admin import *        # noqa: F401, F403 — risk & core model admins
from .compliance_admin import *  # noqa: F401, F403 — compliance/governance/audit admins
from .tprm_admin import *        # noqa: F401, F403 — TPRM (vendors, contracts, assessments)

# ==========================================
# ADMIN SITE CUSTOMIZATION
# ==========================================

admin.site.site_header = 'سهيل — منصة GRC'
admin.site.site_title = 'Suhail Administration'
admin.site.index_title = 'Suhail GRC Platform'
