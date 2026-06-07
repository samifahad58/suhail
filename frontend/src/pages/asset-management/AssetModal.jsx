import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { assetAPI } from '../../services/api';

export default function AssetModal({ asset, t, onSave, onClose }) {
  const [formData, setFormData] = useState({
    name: asset?.name || '',
    environment: asset?.environment || 'On-Premises',
    classification: asset?.classification || 'Restricted',
    description: asset?.description || '',
    confidentiality: asset?.confidentiality ?? 3,
    integrity: asset?.integrity ?? 3,
    availability: asset?.availability ?? 3,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        name: formData.name,
        description: formData.description,
        environment: formData.environment,
        classification: formData.classification,
        confidentiality: Number(formData.confidentiality),
        integrity: Number(formData.integrity),
        availability: Number(formData.availability),
      };
      if (asset) {
        await assetAPI.updateAsset(asset.id, payload);
      } else {
        await assetAPI.createAsset(payload);
      }
      onSave();
    } catch (err) {
      setError(err?.response?.data?.detail || err?.message || t('assetManagement.saveError'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-bold text-slate-900 mb-4">
          {asset ? t('assetManagement.modal.editTitle') : t('assetManagement.modal.addTitle')}
        </h2>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('assetManagement.modal.assetName')}
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('assetManagement.modal.environment')}
              </label>
              <select
                value={formData.environment}
                onChange={(e) => setFormData({ ...formData, environment: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="On-Premises">{t('assetManagement.env.onPremises')}</option>
                <option value="Cloud">{t('assetManagement.env.cloud')}</option>
                <option value="Hybrid">{t('assetManagement.env.hybrid')}</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('assetManagement.modal.classification')}
              </label>
              <select
                value={formData.classification}
                onChange={(e) => setFormData({ ...formData, classification: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="Public">{t('assetManagement.cls.public')}</option>
                <option value="Restricted">{t('assetManagement.cls.restricted')}</option>
                <option value="Confidential">{t('assetManagement.cls.confidential')}</option>
                <option value="Top Secret">{t('assetManagement.cls.topSecret')}</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('assetManagement.modal.confidentiality')} (1-5)
              </label>
              <input
                type="number"
                min={1}
                max={5}
                value={formData.confidentiality}
                onChange={(e) => setFormData({ ...formData, confidentiality: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('assetManagement.modal.integrity')} (1-5)
              </label>
              <input
                type="number"
                min={1}
                max={5}
                value={formData.integrity}
                onChange={(e) => setFormData({ ...formData, integrity: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('assetManagement.modal.availability')} (1-5)
              </label>
              <input
                type="number"
                min={1}
                max={5}
                value={formData.availability}
                onChange={(e) => setFormData({ ...formData, availability: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              {t('assetManagement.modal.description')}
            </label>
            <textarea
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              {t('assetManagement.modal.cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {asset
                ? t('assetManagement.modal.updateButton')
                : t('assetManagement.modal.createButton')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
