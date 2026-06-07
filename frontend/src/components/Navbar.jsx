// NOTE: orphan component as of the Suhail rebrand audit — nothing imports
// this file. The live app uses `components/layout/AppNavbar.jsx` (auth'd
// pages) and `pages/landing/LandingNavbar.jsx` (marketing). Both are
// already Suhail-branded. This file is left in place for a Phase 5
// housekeeping pass to either restore or delete.
import { Shield } from 'lucide-react';

const Navbar = () => (
  <nav
    style={{
      display: 'flex',
      justifyContent: 'space-between',
      padding: '15px 50px',
      backgroundColor: 'white',
      boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
      position: 'sticky',
      top: 0,
      zIndex: 1000,
    }}
  >
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        fontWeight: 'bold',
        fontSize: '20px',
      }}
    >
      <Shield color="#1e40af" /> سهيل | Suhail
    </div>
    <div style={{ display: 'flex', gap: '25px', alignItems: 'center' }}>
      <span>لوحة التحكم</span>
      <span style={{ fontWeight: 'bold', color: '#1e40af', borderBottom: '2px solid #1e40af' }}>
        سجل المخاطر
      </span>
      <span>المكتبة</span>
      <span>التحليلات</span>
    </div>
    <button
      style={{
        backgroundColor: '#1e293b',
        color: 'white',
        border: 'none',
        padding: '8px 20px',
        borderRadius: '6px',
        cursor: 'pointer',
      }}
    >
      ابدأ الآن
    </button>
  </nav>
);
export default Navbar;
