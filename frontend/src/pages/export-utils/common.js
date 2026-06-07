/**
 * export-utils/common.js
 * Shared bilingual text dictionary and label/format helpers.
 * Canvas chart renderers live in charts.js.
 */

// ─────────────────────────────────────────────────────────────────────────────
// Bilingual text dictionary
// ─────────────────────────────────────────────────────────────────────────────
export const TX = {
  ar: {
    // Sheet names
    sheet1: 'سجل الاستثناءات',
    sheet2: 'الإحصائيات والتحليل',
    sheet3: 'تفاصيل سير العمل',
    registerTitle: 'سجل استثناءات المخاطر',
    // Column headers — Sheet 1
    exceptionId: 'رقم الاستثناء',
    riskId: 'رقم الخطر',
    riskTitle: 'عنوان الخطر',
    riskLevel: 'مستوى الخطر',
    exceptionTitle: 'عنوان الاستثناء',
    priority: 'الأولوية',
    status: 'الحالة',
    requestedBy: 'مقدم الطلب',
    requestDate: 'تاريخ الطلب',
    analystName: 'اسم المحلل',
    analystDecisionCol: 'قرار المحلل',
    analystDate: 'تاريخ المحلل',
    grcManager: 'مدير GRC',
    grcDecision: 'قرار GRC',
    grcDate: 'تاريخ GRC',
    expiryDate: 'تاريخ الانتهاء',
    // Info row
    generated: 'تم الإنشاء',
    by: 'بواسطة',
    records: 'السجلات',
    scope: 'النطاق',
    // Statuses
    pendingAnalyst: 'بانتظار المحلل',
    pendingManager: 'بانتظار المدير',
    approved: 'موافق عليه',
    rejected: 'مرفوض',
    resolved: 'محلول',
    expired: 'منتهي',
    // Risk levels
    critical: 'حرج',
    high: 'عالي',
    medium: 'متوسط',
    low: 'منخفض',
    // Analyst decisions
    escalated: 'تمت الإحالة',
    reviewed: 'تمت المراجعة',
    decided: 'تم اتخاذ القرار',
    // Sheet 2
    statsReportTitle: 'تقرير الإحصائيات والتحليل',
    kpiSectionTitle: 'المؤشرات الرئيسية',
    metric: 'المؤشر',
    value: 'القيمة',
    description: 'الوصف',
    totalExceptions: 'إجمالي الاستثناءات',
    approvedActive: 'موافق عليها (نشطة)',
    rejectedKpi: 'مرفوضة',
    pendingReview: 'قيد المراجعة',
    resolvedByAnalyst: 'محسومة بالمحلل',
    expiredKpi: 'منتهية الصلاحية',
    approvalRate: 'نسبة الموافقة',
    avgResolution: 'متوسط الحل',
    expiringSoon: 'تنتهي خلال ٧ أيام',
    descAllRecords: 'جميع السجلات في هذا التصدير',
    descApproved: 'موافق عليها ولم تنتهِ بعد',
    descRejected: 'مرفوضة من مدير GRC',
    descPending: 'في انتظار المحلل أو المدير',
    descResolved: 'تم الإغلاق في مرحلة المحلل',
    descExpired: 'موافق عليها لكن تجاوزت تاريخ الانتهاء',
    descApprovalRate: 'موافق ÷ (موافق + مرفوض)',
    descAvgRes: 'من التقديم إلى قرار المدير',
    descExpiringSoon: 'استثناءات نشطة قريبة من الانتهاء',
    days: 'يوم',
    statusDistribution: 'توزيع الحالات',
    count: 'العدد',
    percentOfTotal: '% من الإجمالي',
    monthlyTrend: 'الاتجاه الشهري',
    month: 'الشهر',
    submitted: 'مقدمة',
    riskLevelDist: 'توزيع حسب مستوى الخطر',
    // Sheet 3
    workflowStepDetails: 'تفاصيل سير العمل',
    step: 'الخطوة',
    actionBy: 'بواسطة',
    role: 'الدور',
    actionTaken: 'الإجراء',
    commentNotes: 'الملاحظات',
    date: 'التاريخ',
    submission: 'التقديم',
    analystReview: 'مراجعة المحلل',
    managerDecision: 'قرار المدير',
    expiry: 'الانتهاء',
    riskOwner: 'مالك المخاطر',
    riskAnalyst: 'محلل المخاطر',
    grcManagerRole: 'مدير GRC',
    automatic: 'تلقائي',
    system: 'النظام',
    submittedAction: 'مُقدَّم',
    periodLapsed: 'انتهت فترة الاستثناء في',
    exceptionWord: 'استثناء',
    exceptionsWord: 'استثناء',
    // Chart legends
    approvedLegend: 'موافق',
    rejectedLegend: 'مرفوض',
    // PDF
    confidential: 'سري — للاستخدام الداخلي فقط',
    reportDate: 'تاريخ التقرير',
    generatedBy: 'أعده',
    totalRecords: 'إجمالي السجلات',
    scopeLabel: 'النطاق',
    classification: 'التصنيف',
    all: 'الكل',
    reportDetails: 'تفاصيل التقرير',
    coverTitle: 'تقرير سجل استثناءات المخاطر',
    execSummary: 'ملخص تنفيذي',
    kpiMetrics: 'المؤشرات الرئيسية',
    notAvailable: 'غير متاح',
    exceptionsDetail: 'تفاصيل الاستثناءات',
    continued: '(تابع)',
    excId: 'رقم الاستثناء',
    excRiskId: 'رقم الخطر',
    total: 'إجمالي',
    page: 'صفحة',
    of: 'من',
    workflowTimelines: 'سير العمل',
    workflowDesc: 'الاستثناءات التي اكتملت مراحل سير العمل الخاصة بها.',
    trendAnalysis: 'تحليل الاتجاهات',
    monthlySubmitted: 'الاتجاه الشهري — الاستثناءات المقدمة',
    monthlyApprVsRej: 'الموافقات مقابل الرفضات',
    riskLevelDistChart: 'توزيع مستوى المخاطر',
    analysisInsights: 'ملخص التحليل',
    monthsTracked: 'الأشهر المرصودة',
    topMonth: 'أعلى شهر تقديماً',
    footerPage: 'صفحة',
    footerOf: 'من',
    rems: 'نظام إدارة استثناءات المخاطر',
    filteredFrom: 'مُصفَّى من',
    workflowSummary: 'ملخص سير العمل',
    avgResLabel: 'متوسط الحل',
    expSoonLabel: 'تنتهي قريباً',
    resolvedLabel: 'محسومة بالمحلل',
    statusDistLabel: 'توزيع الحالات',
    riskLevelDistLabel: 'توزيع مستوى المخاطر',
  },
  en: {
    sheet1: 'Exceptions Register',
    sheet2: 'Statistics & Analysis',
    sheet3: 'Workflow Details',
    registerTitle: 'Risk Exceptions Register',
    exceptionId: 'Exception ID',
    riskId: 'Risk ID',
    riskTitle: 'Risk Title',
    riskLevel: 'Risk Level',
    exceptionTitle: 'Exception Title',
    priority: 'Priority',
    status: 'Status',
    requestedBy: 'Requested By',
    requestDate: 'Request Date',
    analystName: 'Analyst Name',
    analystDecisionCol: 'Analyst Decision',
    analystDate: 'Analyst Date',
    grcManager: 'GRC Manager',
    grcDecision: 'GRC Decision',
    grcDate: 'GRC Date',
    expiryDate: 'Expiry Date',
    generated: 'Generated',
    by: 'By',
    records: 'Records',
    scope: 'Scope',
    pendingAnalyst: 'Pending Analyst',
    pendingManager: 'Pending Manager',
    approved: 'Approved',
    rejected: 'Rejected',
    resolved: 'Resolved',
    expired: 'Expired',
    critical: 'Critical',
    high: 'High',
    medium: 'Medium',
    low: 'Low',
    escalated: 'Escalated',
    reviewed: 'Reviewed',
    decided: 'Decided',
    statsReportTitle: 'Statistics & Analysis Report',
    kpiSectionTitle: 'Key Performance Indicators',
    metric: 'Metric',
    value: 'Value',
    description: 'Description',
    totalExceptions: 'Total Exceptions',
    approvedActive: 'Approved (active)',
    rejectedKpi: 'Rejected',
    pendingReview: 'Pending Review',
    resolvedByAnalyst: 'Resolved by Analyst',
    expiredKpi: 'Expired',
    approvalRate: 'Approval Rate',
    avgResolution: 'Avg Resolution',
    expiringSoon: 'Expiring ≤ 7 days',
    descAllRecords: 'All records in this export',
    descApproved: 'Approved & not yet expired',
    descRejected: 'Rejected by GRC Manager',
    descPending: 'Awaiting analyst or manager',
    descResolved: 'Closed at analyst stage',
    descExpired: 'Approved but past expiry date',
    descApprovalRate: 'Approved ÷ (Approved + Rejected)',
    descAvgRes: 'Submission → manager decision',
    descExpiringSoon: 'Active exceptions near expiry',
    days: 'days',
    statusDistribution: 'Status Distribution',
    count: 'Count',
    percentOfTotal: '% of Total',
    monthlyTrend: 'Monthly Trend',
    month: 'Month',
    submitted: 'Submitted',
    riskLevelDist: 'Exceptions by Risk Level',
    workflowStepDetails: 'Workflow Step Details',
    step: 'Step',
    actionBy: 'Action By',
    role: 'Role',
    actionTaken: 'Action Taken',
    commentNotes: 'Comment / Notes',
    date: 'Date',
    submission: 'Submission',
    analystReview: 'Analyst Review',
    managerDecision: 'Manager Decision',
    expiry: 'Expiry',
    riskOwner: 'Risk Owner',
    riskAnalyst: 'Risk Analyst',
    grcManagerRole: 'GRC Manager',
    automatic: 'Automatic',
    system: 'System',
    submittedAction: 'Submitted',
    periodLapsed: 'Exception period lapsed on',
    exceptionWord: 'exception',
    exceptionsWord: 'exceptions',
    approvedLegend: 'Approved',
    rejectedLegend: 'Rejected',
    confidential: 'Confidential — Internal Use Only',
    reportDate: 'Report Date',
    generatedBy: 'Generated By',
    totalRecords: 'Total Records',
    scopeLabel: 'Scope',
    classification: 'Classification',
    all: 'All',
    reportDetails: 'Report Details',
    coverTitle: 'Risk Exceptions Register Report',
    execSummary: 'Executive Summary',
    kpiMetrics: 'Key Performance Metrics',
    notAvailable: 'N/A',
    exceptionsDetail: 'Exceptions Detail',
    continued: '(continued)',
    excId: 'Exc. ID',
    excRiskId: 'Risk ID',
    total: 'Total',
    page: 'Page',
    of: 'of',
    workflowTimelines: 'Workflow Timelines',
    workflowDesc: 'Exceptions with completed workflow stages.',
    trendAnalysis: 'Trend Analysis & Charts',
    monthlySubmitted: 'Monthly Exceptions Submitted',
    monthlyApprVsRej: 'Monthly Approvals vs Rejections',
    riskLevelDistChart: 'Exceptions by Risk Level',
    analysisInsights: 'Analysis Insights',
    monthsTracked: 'Months Tracked',
    topMonth: 'Top Month',
    footerPage: 'Page',
    footerOf: 'of',
    rems: 'Risk Exception Management System',
    filteredFrom: 'filtered from',
    workflowSummary: 'Workflow Summary',
    avgResLabel: 'Avg Resolution',
    expSoonLabel: 'Expiring Soon',
    resolvedLabel: 'Resolved by Analyst',
    statusDistLabel: 'Status Distribution',
    riskLevelDistLabel: 'Risk Level Distribution',
  },
};

export function tx(lang) {
  return TX[lang] || TX.en;
}

// ─────────────────────────────────────────────────────────────────────────────
// Shared helpers
// ─────────────────────────────────────────────────────────────────────────────

export function hexToRgb(hex) {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

export function fmtDate(d, lang = 'en') {
  if (!d) return '—';
  const loc = lang === 'ar' ? 'ar-EG' : 'en-GB';
  try {
    return new Date(d).toLocaleDateString(loc, { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return String(d);
  }
}

export function fmtDateTime(d, lang = 'en') {
  if (!d) return '—';
  const loc = lang === 'ar' ? 'ar-EG' : 'en-GB';
  try {
    return new Date(d).toLocaleString(loc, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(d);
  }
}

export function fmtDateLong(d, lang = 'en') {
  if (!d) return '—';
  const loc = lang === 'ar' ? 'ar-EG' : 'en-US';
  try {
    return new Date(d).toLocaleDateString(loc, { year: 'numeric', month: 'long', day: 'numeric' });
  } catch {
    return String(d);
  }
}

export function riskLevelLabel(exc, lang = 'en') {
  const t = tx(lang);
  const s = Number(exc.risk_inherent_score || 0);
  if (s >= 16) return t.critical;
  if (s >= 10) return t.high;
  if (s >= 5) return t.medium;
  if (s > 0) return t.low;
  return exc.risk_level || '—';
}

/** English-only risk level key for styling lookups */
export function riskLevelKey(exc) {
  const s = Number(exc.risk_inherent_score || 0);
  if (s >= 16) return 'Critical';
  if (s >= 10) return 'High';
  if (s >= 5) return 'Medium';
  if (s > 0) return 'Low';
  return exc.risk_level || '—';
}

export function analystDecision(exc, lang = 'en') {
  const t = tx(lang);
  if (!exc.analyst_reviewed_by_name) return '—';
  if (['approved', 'rejected', 'pending_manager'].includes(exc.status)) return t.escalated;
  if (exc.status === 'resolved') return t.resolved;
  return t.reviewed;
}

export function statusLabel(statusKey, lang = 'en') {
  const t = tx(lang);
  const map = {
    pending_analyst: t.pendingAnalyst,
    pending_manager: t.pendingManager,
    approved: t.approved,
    rejected: t.rejected,
    resolved: t.resolved,
    expired: t.expired,
  };
  return map[statusKey] || statusKey;
}

export function effectiveStatus(exc) {
  return exc.is_expired ? 'expired' : exc.status;
}

export function stripB64(dataUrl) {
  return dataUrl.replace(/^data:image\/\w+;base64,/, '');
}
