import { Server, AlertTriangle, Shield, Globe, Database, Edit, Trash2 } from 'lucide-react';
import { PageCard } from '../../components/ui';
import { ProtectedButton } from '../../components/ui/ProtectedComponents';

const CRITICALITY_LEVELS = {
  Critical: { color: 'red', icon: AlertTriangle, score: 5 },
  High: { color: 'orange', icon: Shield, score: 4 },
  Medium: { color: 'yellow', icon: Globe, score: 3 },
  Low: { color: 'blue', icon: Server, score: 2 },
  Minimal: { color: 'green', icon: Database, score: 1 },
};

const ASSET_TYPES = {
  Server: { icon: Server, color: 'blue' },
  Application: { icon: Globe, color: 'green' },
  Database: { icon: Database, color: 'purple' },
  Network: { icon: Globe, color: 'cyan' },
  Storage: { icon: Database, color: 'indigo' },
  Cloud: { icon: Globe, color: 'sky' },
};

function getCriticalityBadge(criticality) {
  const config = CRITICALITY_LEVELS[criticality];
  if (!config) return null;
  const Icon = config.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-${config.color}-100 text-${config.color}-800 dark:bg-${config.color}-900 dark:text-${config.color}-200`}
    >
      <Icon className="h-3 w-3" />
      {criticality}
    </span>
  );
}

function getTypeIcon(type) {
  const config = ASSET_TYPES[type];
  if (!config) return Server;
  return config.icon;
}

function getRiskLevelColor(score) {
  if (score >= 20) return 'text-red-600 bg-red-100';
  if (score >= 15) return 'text-orange-600 bg-orange-100';
  if (score >= 10) return 'text-yellow-600 bg-yellow-100';
  if (score >= 5) return 'text-blue-600 bg-blue-100';
  return 'text-green-600 bg-green-100';
}

export default function AssetsTable({ filteredAssets, assetsData, t, onEdit, onDelete }) {
  return (
    <PageCard>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1000px] border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-4 py-3 text-left">{t('assetManagement.table.assetId')}</th>
              <th className="px-4 py-3 text-left">{t('assetManagement.table.name')}</th>
              <th className="px-4 py-3 text-left">{t('assetManagement.table.type')}</th>
              <th className="px-4 py-3 text-left">{t('assetManagement.table.criticality')}</th>
              <th className="px-4 py-3 text-left">{t('assetManagement.table.owner')}</th>
              <th className="px-4 py-3 text-left">{t('assetManagement.table.location')}</th>
              <th className="px-4 py-3 text-left">{t('assetManagement.table.riskScore')}</th>
              <th className="px-4 py-3 text-left">{t('assetManagement.table.vulnerabilities')}</th>
              <th className="px-4 py-3 text-left">{t('assetManagement.table.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {filteredAssets.length === 0 ? (
              <tr>
                <td colSpan="9" className="px-4 py-8 text-center text-slate-500">
                  <div className="flex flex-col items-center gap-2">
                    <Server className="h-8 w-8 text-slate-300" />
                    <p>{t('assetManagement.noAssetsFound')}</p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredAssets.map((asset) => {
                const TypeIcon = getTypeIcon(asset.type);
                return (
                  <tr
                    key={asset.id}
                    className="border-b border-slate-100 text-sm text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs font-semibold text-blue-600">
                        {asset.id}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-medium text-slate-900">{asset.name}</p>
                        <p className="text-xs text-slate-500 mt-1">{asset.description}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <TypeIcon className="h-4 w-4 text-slate-400" />
                        <span>{asset.type}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">{getCriticalityBadge(asset.criticality)}</td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-slate-600">{asset.owner}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-slate-600">{asset.location}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getRiskLevelColor(asset.riskScore)}`}
                      >
                        {asset.riskScore}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          asset.vulnerabilities > 0
                            ? 'bg-red-100 text-red-800'
                            : 'bg-green-100 text-green-800'
                        }`}
                      >
                        {asset.vulnerabilities}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <ProtectedButton
                          permission="assets.edit"
                          onClick={() => onEdit(asset)}
                          className="p-1 text-slate-400 hover:text-blue-600 transition-colors"
                          title="Edit Asset"
                        >
                          <Edit className="h-4 w-4" />
                        </ProtectedButton>
                        <ProtectedButton
                          permission="assets.delete"
                          onClick={() => onDelete(asset)}
                          className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                          title="Delete Asset"
                        >
                          <Trash2 className="h-4 w-4" />
                        </ProtectedButton>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {filteredAssets.length > 0 && (
        <div className="border-t border-slate-200 px-4 py-3 mt-4">
          <p className="text-xs text-slate-500">
            {t('assetManagement.showingCount')
              .replace('{count}', filteredAssets.length)
              .replace('{total}', assetsData.length)}
          </p>
        </div>
      )}
    </PageCard>
  );
}
