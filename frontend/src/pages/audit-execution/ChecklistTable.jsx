import { Paperclip, Shield } from 'lucide-react';
import { PageCard } from '../../components/ui';

const STATUS_CFG = {
  not_assessed: {
    label: 'لم يُقيَّم',
    color: 'bg-gray-100 text-gray-700 dark:bg-gray-700/30 dark:text-gray-300',
  },
  compliant: {
    label: 'مطابق',
    color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  },
  non_compliant: {
    label: 'غير مطابق',
    color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  },
  partially_compliant: {
    label: 'مطابق جزئياً',
    color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300',
  },
  observation: {
    label: 'ملاحظة',
    color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  },
  not_applicable: {
    label: 'لا ينطبق',
    color: 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400',
  },
};

export default function ChecklistTable({
  items,
  filteredItems,
  handleStatusChange,
  handleNotesChange,
  handleNotesBlur,
  onRequestEvidence,
}) {
  if (items.length === 0) {
    return (
      <PageCard>
        <div className="text-center py-12">
          <Shield className="h-12 w-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <p className="text-sm text-slate-500 dark:text-slate-400">
            لا توجد بنود — اضغط &quot;توليد Checklist من الإطار&quot;
          </p>
        </div>
      </PageCard>
    );
  }

  return (
    <PageCard title={`Checklist (${filteredItems.length} بند)`}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] border-collapse text-right">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-300">
              <th className="px-3 py-3 w-24">الكود</th>
              <th className="px-3 py-3">اسم الضابط</th>
              <th className="px-3 py-3 w-32">المجال</th>
              <th className="px-3 py-3 w-40">الحالة</th>
              <th className="px-3 py-3 w-48">الملاحظات</th>
              <th className="px-3 py-3 w-16 text-center">أدلة</th>
            </tr>
          </thead>
          <tbody>
            {filteredItems.map((item) => (
              <tr
                key={item.id}
                className="border-b border-slate-100 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-200 transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
              >
                <td className="px-3 py-2 text-xs font-mono text-slate-600 dark:text-slate-300">
                  {item.control_ref}
                </td>
                <td className="px-3 py-2 text-sm">{item.control_name}</td>
                <td className="px-3 py-2 text-xs text-slate-500 dark:text-slate-400">
                  {item.domain}
                </td>
                <td className="px-3 py-2">
                  <select
                    value={item.status}
                    onChange={(e) => handleStatusChange(item.id, e.target.value)}
                    className={`text-xs px-2 py-1 rounded-full border-0 cursor-pointer ${STATUS_CFG[item.status]?.color || ''}`}
                  >
                    {Object.entries(STATUS_CFG).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-3 py-2">
                  <input
                    type="text"
                    value={item.notes || ''}
                    placeholder="ملاحظات..."
                    onChange={(e) => handleNotesChange(item.id, e.target.value)}
                    onBlur={() => handleNotesBlur(item.id)}
                    className="text-xs w-full bg-transparent border-b border-slate-200 dark:border-slate-700 focus:border-blue-500 outline-none py-1 dark:text-slate-200"
                  />
                </td>
                <td className="px-3 py-2 text-center">
                  <button
                    onClick={() => onRequestEvidence(item)}
                    className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                    aria-label="طلب دليل"
                    title="طلب دليل"
                  >
                    <Paperclip className="h-4 w-4 inline" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PageCard>
  );
}
