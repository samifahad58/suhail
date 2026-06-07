/* eslint-disable react-hooks/exhaustive-deps */
import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { RISK_STATUS } from '../utils/riskConstants';
import { riskAPI, assetAPI, libraryAPI, treatmentAPI, apiUtils } from '../services/api';
import { useAuth } from './AuthContext';
import AppContext from './AppContextBase';

export function AppProvider({ children }) {
  const [assets, setAssets] = useState([]);
  const [library, setLibrary] = useState([]);
  const [risks, setRisks] = useState([]);
  const [controls, setControls] = useState([]);
  const [treatments, setTreatments] = useState([]);
  const [apiConnected, setApiConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [newLibEntry, setNewLibEntry] = useState({
    threat: '',
    category: 'Infrastructure',
    control: '',
    impact: 3,
  });
  const [formData, setFormData] = useState({
    assetId: '',
    title: '',
    description: '',
    threat: '',
    vulnerability: '',
    riskArea: '',
    threatSource: '',
    likelihood: 3,
    impact: 3,
    residualLikelihood: 3,
    residualImpact: 3,
    currentControls: '',
    treatmentStrategy: 'Mitigate',
    treatmentControlType: '',
    startDate: '',
    dueDate: '',
    status: RISK_STATUS.DRAFT,
    actionPlan: '',
    owner: '',
    assessor: '',
  });

  const { user } = useAuth();

  const fetchInitialData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Initialize transformedRisks at the beginning to prevent ReferenceError
      let transformedRisks = [];

      const unwrapList = (payload) => {
        if (!payload) return [];
        if (Array.isArray(payload)) return payload;
        if (Array.isArray(payload.results)) return payload.results;
        if (Array.isArray(payload.value)) return payload.value;
        if (payload.data && Array.isArray(payload.data.results)) return payload.data.results;
        return [];
      };

      console.warn('Fetching initial data for dashboard...');

      // Fetch all data in parallel
      const [risksResponse, assetsResponse, libraryResponse, treatmentsResponse] =
        await Promise.allSettled([
          riskAPI.getRisks(),
          assetAPI.getAssets(),
          libraryAPI.getLibraryItems(),
          treatmentAPI.getTreatments().catch(() => []),
        ]);

      // Process risks data
      if (risksResponse.status === 'fulfilled') {
        const risksData = unwrapList(risksResponse.value);
        transformedRisks = risksData
          .map(apiUtils.transformRiskData)
          .filter((risk) => risk !== null);
        setRisks(transformedRisks);
        console.warn(`Loaded ${transformedRisks.length} risks for dashboard`);
      } else {
        console.warn('Risks fetch failed:', risksResponse.reason);
        setRisks([]);
      }

      // Process library data
      if (libraryResponse.status === 'fulfilled') {
        const libraryData = unwrapList(libraryResponse.value);
        setLibrary(libraryData);
        console.warn(`Loaded ${libraryData.length} library items for dashboard`);
      } else {
        console.warn('Library fetch failed:', libraryResponse.reason);
        setLibrary([]);
      }

      // Process assets data
      if (assetsResponse.status === 'fulfilled') {
        const assetsData = unwrapList(assetsResponse.value);
        const transformedAssets = assetsData
          .map(apiUtils.transformAssetData)
          .filter((asset) => asset !== null);
        setAssets(transformedAssets);
        console.warn(`Loaded ${transformedAssets.length} assets for dashboard`);
      } else {
        console.warn('Assets fetch failed, using empty array');
        setAssets([]);
      }

      // Set controls
      setControls([]);

      // Process treatments data
      if (treatmentsResponse.status === 'fulfilled') {
        const treatmentsData = unwrapList(treatmentsResponse.value);
        setTreatments(treatmentsData);
      } else {
        setTreatments([]);
      }

      setApiConnected(true);
      console.warn('Initial data fetched successfully for dashboard');

      setLoading(false);
    } catch (err) {
      console.error('Error fetching initial dashboard data:', err);
      setError('Failed to load dashboard data');
      setLoading(false);

      // Set empty data to prevent crashes
      setAssets([]);
      setLibrary([]);
      setRisks([]);
      setControls([]);
      setTreatments([]);
      setApiConnected(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchInitialData();
    } else {
      setAssets([]);
      setLibrary([]);
      setRisks([]);
      setControls([]);
      setTreatments([]);
      setApiConnected(false);
      setLoading(false);
    }
  }, [user, fetchInitialData]);

  const addToLibrary = useCallback(
    async (entry) => {
      const payload = entry ?? newLibEntry;
      if (!payload.threat?.trim() || !payload.control?.trim()) return;
      const created = await libraryAPI.createLibraryItem(payload);
      if (created) {
        setLibrary((prev) => [...prev, { ...created, id: created.id || `RL-0${prev.length + 1}` }]);
        setNewLibEntry({ threat: '', category: 'Infrastructure', control: '', impact: 3 });
      } else {
        const id = `RL-0${library.length + 1}`;
        setLibrary((prev) => [...prev, { ...payload, id }]);
        setNewLibEntry({ threat: '', category: 'Infrastructure', control: '', impact: 3 });
      }
    },
    [newLibEntry, library.length]
  );

  const addRiskToRegister = useCallback(async () => {
    if (!formData.assetId || !formData.title?.trim()) return;

    const asset = assets.find((a) => a.id === Number(formData.assetId));
    if (!asset) return;

    const score = formData.likelihood * formData.impact;
    const residualScore =
      (formData.residualLikelihood || formData.likelihood) *
      (formData.residualImpact || formData.impact);

    const payload = {
      asset_id: Number(formData.assetId),
      title: formData.title,
      description: formData.description || null,
      threat: formData.threat || null,
      vulnerability: formData.vulnerability || null,
      risk_area: formData.riskArea || null,
      threat_source: formData.threatSource || null,
      inherent_likelihood: formData.likelihood,
      inherent_impact: formData.impact,
      inherent_score: score,
      residual_likelihood: formData.residualLikelihood || formData.likelihood,
      residual_impact: formData.residualImpact || formData.impact,
      residual_score: residualScore,
      current_controls: formData.currentControls || null,
      treatment_strategy: formData.treatmentStrategy || 'Mitigate',
      treatment_control_type: formData.treatmentControlType || null,
      start_date: formData.startDate || null,
      due_date: formData.dueDate || null,
      status: formData.status || RISK_STATUS.DRAFT,
      action_plan: formData.actionPlan || null,
      risk_owner: formData.owner || null,
      assessor: formData.assessor || null,
    };

    const created = await riskAPI.createRisk(payload);
    if (created) {
      setRisks((prev) => [...prev, normalizeRiskFromApi(created)]);
    }

    // Reset form
    setFormData({
      assetId: '',
      title: '',
      description: '',
      threat: '',
      vulnerability: '',
      riskArea: '',
      threatSource: '',
      likelihood: 3,
      impact: 3,
      residualLikelihood: 3,
      residualImpact: 3,
      currentControls: '',
      treatmentStrategy: 'Mitigate',
      treatmentControlType: '',
      startDate: '',
      dueDate: '',
      status: RISK_STATUS.DRAFT,
      actionPlan: '',
      owner: '',
      assessor: '',
    });
  }, [formData, assets]);

  const onRiskStatusChange = useCallback(async (riskId, status) => {
    setRisks((prev) => prev.map((r) => (String(r.id) === String(riskId) ? { ...r, status } : r)));
  }, []);

  const updateRisk = useCallback(async (updatedRisk) => {
    const apiPayload = {
      risk_unique_id: updatedRisk.id,
      inherent_likelihood: updatedRisk.likelihood,
      inherent_impact: updatedRisk.impact,
      inherent_score: updatedRisk.inherentScore,
      residual_score: updatedRisk.residualScore,
      control_effectiveness: updatedRisk.controlEffectiveness,
      status: updatedRisk.status,
      assessment_date: updatedRisk.assessmentDate,
      requires_immediate_reporting: updatedRisk.requiresImmediateReporting,
      cia_confidentiality: updatedRisk.ciaImpacts.confidentiality,
      cia_integrity: updatedRisk.ciaImpacts.integrity,
      cia_availability: updatedRisk.ciaImpacts.availability,
    };

    await riskAPI.patchRisk(updatedRisk.id, apiPayload).catch(() => null);
    setRisks((prev) =>
      prev.map((r) => (String(r.id) === String(updatedRisk.id) ? { ...updatedRisk } : r))
    );
  }, []);

  const overdueCount = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return risks.filter((r) => r.dueDate && r.dueDate < today && r.status !== RISK_STATUS.CLOSED)
      .length;
  }, [risks]);

  // Context value is an object so named destructuring works in all consumers
  const value = useMemo(
    () => ({
      assets,
      library,
      risks,
      controls,
      treatments,
      newLibEntry,
      formData,
      addToLibrary,
      addRiskToRegister,
      onRiskStatusChange,
      updateRisk,
      overdueCount,
      apiConnected,
      loading,
      error,
      fetchInitialData,
      setAssets,
      setLibrary,
      setRisks,
      setControls,
      setTreatments,
      setFormData,
      setNewLibEntry,
      setLoading,
      setError,
    }),
    [
      assets,
      library,
      risks,
      controls,
      treatments,
      newLibEntry,
      formData,
      addToLibrary,
      addRiskToRegister,
      onRiskStatusChange,
      updateRisk,
      overdueCount,
      apiConnected,
      loading,
      error,
      fetchInitialData,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

function normalizeRiskFromApi(r) {
  return {
    id: r.risk_unique_id || r.id || r.pk,
    asset: r.asset_name || r.asset?.name || '',
    threat: r.threat || '',
    vulnerability: r.vulnerability ?? null,
    score: r.inherent_score ?? r.score,
    likelihood: r.inherent_likelihood ?? r.likelihood,
    impact: r.inherent_impact ?? r.impact,
    status: r.status || RISK_STATUS.DRAFT,
    owner: (r.owner || r.risk_owner_name) ?? null,
    dueDate: r.due_date ?? null,
  };
}
