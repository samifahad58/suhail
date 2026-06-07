import React, { useCallback } from 'react';
import { Download } from 'lucide-react';
import ThreatLibrary from '../components/library/ThreatLibrary';
import { useApp } from '../context/useApp';
import { useUI } from '../context/useUI';
import ErrorState from '../components/common/ErrorState';
import { LibrarySkeleton } from '../components/common/PageSkeletons';

export default function LibraryPage() {
  const { library, newLibEntry, setNewLibEntry, addToLibrary, loading, error, fetchInitialData } =
    useApp();
  const { t } = useUI();

  const handleExportExcel = useCallback(async () => {
    try {
      // xlsx: export-only. DO NOT add XLSX.read/parse APIs — see SECURITY.md (GHSA-4r6h/5pgg)
      const { utils, writeFile } = await import('xlsx');
      const data = (library || []).map((r) => ({
        'اسم التهديد': r.threat || r.name || r.title || '',
        الفئة: r.category || '',
        'مرجع الضابط': r.control || '',
        الوصف: r.description || '',
      }));
      const ws = utils.json_to_sheet(data);
      const wb = utils.book_new();
      utils.book_append_sheet(wb, ws, 'Threat Library');
      ws['!cols'] = [{ wch: 30 }, { wch: 20 }, { wch: 15 }, { wch: 50 }];
      writeFile(wb, `threat-library-${new Date().toISOString().split('T')[0]}.xlsx`);
    } catch (err) {
      console.error('Export failed:', err);
    }
  }, [library]);

  if (loading) return <LibrarySkeleton />;

  if (error) {
    return <ErrorState message={error} onRetry={fetchInitialData} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            {t('library.title')}
          </h2>
          <p className="mt-1 text-slate-500 dark:text-slate-400">{t('library.subtitle')}</p>
        </div>
        <button
          onClick={handleExportExcel}
          className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          aria-label="تصدير Excel"
        >
          <Download className="h-4 w-4" />
          <span>تصدير Excel</span>
        </button>
      </div>
      <ThreatLibrary
        library={library}
        newLibEntry={newLibEntry}
        onNewLibEntryChange={setNewLibEntry}
        onAddToLibrary={addToLibrary}
      />
    </div>
  );
}
