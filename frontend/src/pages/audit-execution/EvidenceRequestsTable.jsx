import { PageCard } from '../../components/ui';

const PRIORITY_CFG = {
  high: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  medium: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300',
  low: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
};

const ER_STATUS_CFG = {
  pending: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30',
  submitted: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30',
  accepted: 'bg-green-100 text-green-700 dark:bg-green-900/30',
  rejected: 'bg-red-100 text-red-700 dark:bg-red-900/30',
};

export default function EvidenceRequestsTable({ evidenceReqs, handleRespondER }) {
  if (!evidenceReqs.length) return null;

  return (
    <PageCard title={`طلبات الأدلة (${evidenceReqs.length})`}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] border-collapse text-right">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-300">
              <th className="px-3 py-3">العنوان</th>
              <th className="px-3 py-3">مطلوب من</th>
              <th className="px-3 py-3 w-20">الأولوية</th>
              <th className="px-3 py-3 w-24">الحالة</th>
              <th className="px-3 py-3 w-28">الموعد النهائي</th>
              <th className="px-3 py-3 w-24 text-center">إجراء</th>
            </tr>
          </thead>
          <tbody>
            {evidenceReqs.map((req) => (
              <tr
                key={req.id}
                className="border-b border-slate-100 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/40"
              >
                <td className="px-3 py-2">
                  <p className="font-medium">{req.title}</p>
                  {req.description && (
                    <p className="text-xs text-slate-400 mt-0.5 truncate max-w-[300px]">
                      {req.description}
                    </p>
                  )}
                </td>
                <td className="px-3 py-2 text-xs">
                  {req.requested_from_name || '—'}
                  {req.department_name && (
                    <span className="block text-slate-400">{req.department_name}</span>
                  )}
                </td>
                <td className="px-3 py-2">
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${PRIORITY_CFG[req.priority] || ''}`}
                  >
                    {req.priority_display || req.priority}
                  </span>
                </td>
                <td className="px-3 py-2">
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${ER_STATUS_CFG[req.status] || ''}`}
                  >
                    {req.status_display || req.status}
                  </span>
                  {req.is_overdue && (
                    <span className="block text-xs text-red-500 font-bold mt-0.5">متأخر</span>
                  )}
                </td>
                <td className="px-3 py-2 text-xs" dir="ltr">
                  {req.due_date || '—'}
                </td>
                <td className="px-3 py-2 text-center">
                  {req.status === 'pending' && (
                    <button
                      onClick={() => handleRespondER(req.id, 'submitted')}
                      className="text-xs text-blue-600 hover:underline dark:text-blue-400"
                    >
                      تقديم
                    </button>
                  )}
                  {req.status === 'submitted' && (
                    <div className="flex justify-center gap-2">
                      <button
                        onClick={() => handleRespondER(req.id, 'accepted')}
                        className="text-xs text-green-600 hover:underline"
                      >
                        قبول
                      </button>
                      <button
                        onClick={() => handleRespondER(req.id, 'rejected')}
                        className="text-xs text-red-600 hover:underline"
                      >
                        رفض
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PageCard>
  );
}
