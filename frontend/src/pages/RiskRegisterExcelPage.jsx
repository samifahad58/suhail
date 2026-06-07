import React, { useState, useEffect } from 'react';
import { useApp } from '../context/useApp';
import { useUI } from '../context/useUI';
import RiskRegisterExcelForm from '../components/RiskRegisterExcelForm';

const RiskRegisterExcelPage = () => {
  useApp();
  const { isRtl } = useUI();

  const [risks, setRisks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingRisk, setEditingRisk] = useState(null);

  useEffect(() => {
    fetchRisks();
  }, []);

  const fetchRisks = async () => {
    try {
      setLoading(true);
      // Mock API call - replace with actual API
      const response = await fetch('/api/excel-risks/');
      const data = await response.json();
      setRisks(data.results || data);
      setError(null);
    } catch (err) {
      setError('Failed to load risks');
      console.error('Error fetching risks:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = async (formData) => {
    try {
      if (editingRisk) {
        // Update existing risk
        await fetch(`/api/excel-risks/${editingRisk.id}/`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
      } else {
        // Create new risk
        await fetch('/api/excel-risks/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
      }

      await fetchRisks();
      setShowForm(false);
      setEditingRisk(null);
    } catch (err) {
      setError('Failed to save risk');
      console.error('Error saving risk:', err);
    }
  };

  const handleEdit = (risk) => {
    setEditingRisk(risk);
    setShowForm(true);
  };

  const handleDelete = async (risk) => {
    if (window.confirm(`Are you sure you want to delete risk "${risk.risk_title}"?`)) {
      try {
        await fetch(`/api/excel-risks/${risk.id}/`, {
          method: 'DELETE',
        });
        await fetchRisks();
      } catch (err) {
        setError('Failed to delete risk');
        console.error('Error deleting risk:', err);
      }
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingRisk(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600 dark:text-slate-400">Loading Excel Risk Register...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-slate-50 dark:bg-slate-900 ${isRtl ? 'rtl' : 'ltr'}`}>
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                Excel Risk Register
              </h1>
              <p className="text-slate-600 dark:text-slate-400 mt-1">
                Following exact Excel field order specification
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowForm(true)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
              >
                <span className="text-lg">+</span>
                New Risk
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 dark:bg-red-900/20 dark:border-red-800">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-red-800 font-medium dark:text-red-400">Error</h3>
                <p className="text-red-700 text-sm dark:text-red-300">{error}</p>
              </div>
              <button
                onClick={() => setError(null)}
                className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
              >
                ×
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Risk Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden">
            <div className="flex justify-between items-center p-6 border-b border-slate-200 dark:border-slate-700">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {editingRisk ? 'Edit Risk' : 'New Risk'}
              </h2>
              <button
                onClick={handleCancel}
                className="text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300"
              >
                ×
              </button>
            </div>

            <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
              <RiskRegisterExcelForm
                initialData={editingRisk}
                onSubmit={handleFormSubmit}
                onCancel={handleCancel}
              />
            </div>
          </div>
        </div>
      )}

      {/* Risk List */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
          {risks.length === 0 ? (
            <div className="p-12 text-center">
              <h3 className="text-lg font-medium text-slate-900 dark:text-white mb-2">
                No risks found
              </h3>
              <p className="text-slate-600 dark:text-slate-400">
                Create your first risk using the {'"'}New Risk{'"'} button
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                      Risk ID
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                      Risk Title
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                      Risk Area
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                      Inherent Score
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                      Residual Score
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                      Owner
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                      Due Date
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                  {risks.map((risk) => (
                    <tr key={risk.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/50">
                      <td className="px-4 py-3 text-sm text-slate-900 dark:text-white">
                        {risk.risk_id || '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-900 dark:text-white">
                        <div className="max-w-xs">
                          <div className="font-medium">{risk.risk_title}</div>
                          <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
                            {risk.risk_area}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-900 dark:text-white">
                        {risk.risk_area || '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-center">
                        {risk.inherent_score ? (
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-semibold ${
                              risk.inherent_score >= 15
                                ? 'bg-red-100 text-red-800'
                                : risk.inherent_score >= 10
                                  ? 'bg-orange-100 text-orange-800'
                                  : risk.inherent_score >= 5
                                    ? 'bg-yellow-100 text-yellow-800'
                                    : 'bg-green-100 text-green-800'
                            }`}
                          >
                            {risk.inherent_score}
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-center">
                        {risk.residual_score ? (
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-semibold ${
                              risk.residual_score >= 15
                                ? 'bg-red-100 text-red-800'
                                : risk.residual_score >= 10
                                  ? 'bg-orange-100 text-orange-800'
                                  : risk.residual_score >= 5
                                    ? 'bg-yellow-100 text-yellow-800'
                                    : 'bg-green-100 text-green-800'
                            }`}
                          >
                            {risk.residual_score}
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-900 dark:text-white">
                        {risk.owner_primary?.full_name || '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-900 dark:text-white">
                        {risk.due_date ? new Date(risk.due_date).toLocaleDateString() : '-'}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleEdit(risk)}
                            className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(risk)}
                            className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RiskRegisterExcelPage;
