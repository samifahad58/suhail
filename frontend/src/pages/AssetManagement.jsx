import { useState, useMemo, useCallback } from 'react';
import { Search, Plus, Server, Database, Globe, Shield, AlertTriangle, Filter } from 'lucide-react';
import { PageCard } from '../components/ui';
import { ProtectedButton } from '../components/ui/ProtectedComponents';
import { useApp } from '../context/useApp';
import { useUI } from '../context/useUI';
import { useRBAC } from '../hooks/useRBAC';
import { assetAPI } from '../services/api';
import AssetModal from './asset-management/AssetModal';
import AssetsTable from './asset-management/AssetsTable';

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

const MOCK_ASSETS = [
  {
    id: 'AST-001',
    name: 'Core Banking Database Server',
    type: 'Server',
    criticality: 'Critical',
    owner: 'IT Infrastructure Team',
    location: 'Primary Data Center',
    description: 'Main database server for core banking operations',
    confidentiality: 'High',
    integrity: 'High',
    availability: 'Critical',
    lastUpdated: '2024-01-15',
    riskScore: 25,
    vulnerabilities: 3,
  },
  {
    id: 'AST-002',
    name: 'Online Banking Application',
    type: 'Application',
    criticality: 'Critical',
    owner: 'Development Team',
    location: 'Cloud Infrastructure',
    description: 'Web application for online banking services',
    confidentiality: 'Critical',
    integrity: 'High',
    availability: 'Critical',
    vulnerabilities: 5,
  },
  {
    id: 'AST-003',
    name: 'Customer Database',
    type: 'Database',
    criticality: 'High',
    owner: 'Database Team',
    location: 'Primary Data Center',
    description: 'Customer information and transaction database',
    confidentiality: 'Critical',
    integrity: 'High',
    availability: 'High',
    lastUpdated: '2024-01-16',
    riskScore: 16,
    vulnerabilities: 2,
  },
  {
    id: 'AST-004',
    name: 'Email Server',
    type: 'Server',
    criticality: 'Medium',
    owner: 'IT Support',
    location: 'Primary Data Center',
    description: 'Corporate email and communication server',
    confidentiality: 'Medium',
    integrity: 'Medium',
    availability: 'Medium',
    lastUpdated: '2024-01-13',
    riskScore: 9,
    vulnerabilities: 1,
  },
  {
    id: 'AST-005',
    name: 'File Storage System',
    type: 'Storage',
    criticality: 'Low',
    owner: 'IT Infrastructure',
    location: 'Primary Data Center',
    description: 'Network attached storage for file sharing',
    confidentiality: 'Low',
    integrity: 'Medium',
    availability: 'Low',
    lastUpdated: '2024-01-12',
    riskScore: 4,
    vulnerabilities: 0,
  },
];

export default function AssetManagement() {
  const { assets, fetchInitialData } = useApp();
  const { t } = useUI();
  useRBAC();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('All');
  const [selectedCriticality, setSelectedCriticality] = useState('All');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [toast, setToast] = useState(null);

  // Use real assets data if available, otherwise use mock data
  const assetsData = assets && assets.length > 0 ? assets : MOCK_ASSETS;

  const handleSave = useCallback(() => {
    fetchInitialData();
    setShowAddModal(false);
    setEditingAsset(null);
    setToast({ type: 'success', message: t('assetManagement.saveSuccess') });
    setTimeout(() => setToast(null), 3000);
  }, [fetchInitialData, t]);

  const handleDelete = useCallback(
    async (assetToDelete) => {
      if (!window.confirm(t('assetManagement.confirmDelete'))) return;
      try {
        await assetAPI.deleteAsset(assetToDelete.id);
        fetchInitialData();
        setToast({ type: 'success', message: t('assetManagement.deleteSuccess') });
        setTimeout(() => setToast(null), 3000);
      } catch (err) {
        setToast({
          type: 'error',
          message: err?.response?.data?.detail || t('assetManagement.deleteError'),
        });
        setTimeout(() => setToast(null), 4000);
      }
    },
    [fetchInitialData, t]
  );

  const filteredAssets = useMemo(() => {
    return assetsData.filter((asset) => {
      const matchesSearch =
        searchTerm === '' ||
        asset.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        asset.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        asset.owner.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesType = selectedType === 'All' || asset.type === selectedType;
      const matchesCriticality =
        selectedCriticality === 'All' || asset.criticality === selectedCriticality;

      return matchesSearch && matchesType && matchesCriticality;
    });
  }, [assetsData, searchTerm, selectedType, selectedCriticality]);

  const stats = useMemo(() => {
    const total = assetsData.length;
    const critical = assetsData.filter((a) => a.criticality === 'Critical').length;
    const high = assetsData.filter((a) => a.criticality === 'High').length;
    const totalVulnerabilities = assetsData.reduce(
      (sum, asset) => sum + (asset.vulnerabilities || 0),
      0
    );
    return { total, critical, high, totalVulnerabilities };
  }, [assetsData]);

  return (
    <div className="space-y-6">
      {toast && (
        <div
          className={`fixed top-4 right-4 z-[100] px-4 py-3 rounded-lg shadow-lg text-white ${toast.type === 'success' ? 'bg-green-600' : 'bg-red-600'}`}
        >
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('assetManagement.title')}</h1>
          <p className="mt-1 text-sm text-slate-500">{t('assetManagement.subtitle')}</p>
        </div>
        <ProtectedButton
          permission="assets.create"
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          {t('assetManagement.addAsset')}
        </ProtectedButton>
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <PageCard className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">{t('assetManagement.kpi.totalAssets')}</p>
              <p className="text-2xl font-bold text-slate-900">{stats.total}</p>
            </div>
            <Server className="h-8 w-8 text-blue-500" />
          </div>
        </PageCard>
        <PageCard className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">{t('assetManagement.kpi.criticalAssets')}</p>
              <p className="text-2xl font-bold text-red-600">{stats.critical}</p>
            </div>
            <AlertTriangle className="h-8 w-8 text-red-500" />
          </div>
        </PageCard>
        <PageCard className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">{t('assetManagement.kpi.highRiskAssets')}</p>
              <p className="text-2xl font-bold text-orange-600">{stats.high}</p>
            </div>
            <Shield className="h-8 w-8 text-orange-500" />
          </div>
        </PageCard>
        <PageCard className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">
                {t('assetManagement.kpi.totalVulnerabilities')}
              </p>
              <p className="text-2xl font-bold text-slate-900">{stats.totalVulnerabilities}</p>
            </div>
            <AlertTriangle className="h-8 w-8 text-yellow-500" />
          </div>
        </PageCard>
      </div>

      {/* Search and Filters */}
      <PageCard>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder={t('assetManagement.searchPlaceholder')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="All">{t('assetManagement.allTypes')}</option>
              {Object.keys(ASSET_TYPES).map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>

            <select
              value={selectedCriticality}
              onChange={(e) => setSelectedCriticality(e.target.value)}
              className="px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="All">{t('assetManagement.allCriticalities')}</option>
              {Object.keys(CRITICALITY_LEVELS).map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </div>
        </div>
      </PageCard>

      {/* Assets Table */}
      <AssetsTable
        filteredAssets={filteredAssets}
        assetsData={assetsData}
        t={t}
        onEdit={setEditingAsset}
        onDelete={handleDelete}
      />

      {/* Add/Edit Asset Modal */}
      {(showAddModal || editingAsset) && (
        <AssetModal
          asset={editingAsset}
          t={t}
          onSave={handleSave}
          onClose={() => {
            setShowAddModal(false);
            setEditingAsset(null);
          }}
        />
      )}
    </div>
  );
}
