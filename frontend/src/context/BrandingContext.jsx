/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect } from 'react';
import { settingsAPI } from '../services/systemAPI';
import { useAuth } from './AuthContext';

const BrandingContext = createContext();

export const useBranding = () => {
  const context = useContext(BrandingContext);
  if (!context) {
    throw new Error('useBranding must be used within a BrandingProvider');
  }
  return context;
};

export const BrandingProvider = ({ children }) => {
  const [branding, setBranding] = useState(() => {
    // Hydrate from localStorage (set by OrganizationSettings page)
    try {
      const raw = localStorage.getItem('crms_org_settings');
      const parsed = raw ? JSON.parse(raw) : {};
      const logo = localStorage.getItem('crms_org_logo') || null;
      return {
        organization_name: parsed.nameAr || parsed.nameEn || 'سهيل',
        organization_logo: logo,
        session_timeout: 30,
      };
    } catch {
      return { organization_name: 'سهيل', organization_logo: null, session_timeout: 30 };
    }
  });
  const { user } = useAuth();

  useEffect(() => {
    // Only load branding settings if user is authenticated
    if (user) {
      loadBrandingSettings();
    }
  }, [user]);

  const loadBrandingSettings = async () => {
    try {
      const response = await settingsAPI.getSettings();
      if (response.results) {
        const brandingData = {};
        response.results.forEach((setting) => {
          if (['organization_name', 'organization_logo', 'session_timeout'].includes(setting.key)) {
            brandingData[setting.key] = setting.get_typed_value || setting.value;
          }
        });
        setBranding((prev) => ({ ...prev, ...brandingData }));
      }
    } catch (error) {
      // Silently ignore 404 — settings endpoint not configured
      if (error?.response?.status !== 404) {
        console.error('Error loading branding settings:', error);
      }
    }
  };

  const updateBranding = (newBranding) => {
    setBranding((prev) => ({ ...prev, ...newBranding }));
  };

  // Make updateBranding available globally for sidebar updates
  useEffect(() => {
    window.updateBranding = updateBranding;
    return () => {
      delete window.updateBranding;
    };
  }, []);

  return (
    <BrandingContext.Provider value={{ branding, updateBranding, loadBrandingSettings }}>
      {children}
    </BrandingContext.Provider>
  );
};

export default BrandingContext;
