# GRC Platform — Frontend
# منصة GRC — الواجهة الأمامية

React 19 + Vite 7 + Tailwind CSS v4

---

## Tech Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| UI Framework | React | 19 |
| Build Tool | Vite | 7 |
| Styling | Tailwind CSS | v4 |
| Routing | React Router | v7 |
| HTTP Client | Axios | 1.x |
| Charts | Recharts | 3.x |
| Icons | Lucide React | 0.56x |
| PDF Export | jsPDF + html2canvas | 4.x / 1.x |

---

## Project Structure

```
frontend/src/
├── components/
│   ├── layout/
│   │   ├── AppNavbar.jsx        # Top navbar — fully i18n, page title auto-translates
│   │   ├── AppSidebar.jsx       # Side navigation — all labels via t(), RTL-aware
│   │   └── Sidebar.jsx
│   └── ui/
│       ├── ThemeLanguageToggle.jsx  # Standalone dark/light + AR/EN toggle
│       └── ...
├── context/
│   ├── useUI.js             # UIProvider — theme + language + i18n + RTL
│   ├── AppContext.jsx        # App data context (risks, assets, treatments…)
│   └── AuthContext.jsx       # JWT auth (login, logout, token refresh)
├── i18n/
│   └── locales/
│       ├── ar.json           # Arabic translations (~120 keys across 11 namespaces)
│       └── en.json           # English translations (same structure)
├── pages/
│   ├── DashboardPage.jsx     # KPI cards with click-through navigation + filters
│   ├── MyTasksPage.jsx       # Searchable tasks — dynamic row colors + URL params
│   ├── RiskRegister.jsx
│   ├── RisksPage.jsx
│   ├── AssetsPage.jsx
│   ├── AuditLogsPage.jsx
│   ├── SettingsPage.jsx
│   ├── admin/                # Admin panel pages
│   └── ...
├── services/
│   └── api.js               # Axios instance + all API calls
└── routes/
    └── index.jsx
```

---

## Features

### Multi-Language i18n (عربي / English)
- Arabic ↔ English switching with **instant RTL ↔ LTR** DOM toggle
- Translation function: `t('nav.dashboard')` — supports nested keys like `t('risk.level.critical')`
- Preference saved to `localStorage` (`crms_lang`) — persists across refreshes
- Flash-free: `index.html` applies language before React hydrates
- **No external i18n library** — fully self-contained in `useUI.js`
- Translation files: `src/i18n/locales/ar.json` + `en.json`
- 11 namespaces: `nav`, `dashboard`, `risk`, `task`, `asset`, `compliance`, `audit`, `auth`, `common`, `theme`, `language`

### Dark / Light Theme
- Tailwind `dark:` class strategy applied on `<html>` element
- Preference saved to `localStorage` (`crms_theme`) — persists across refreshes
- Flash-free on load
- Toggle via `ThemeLanguageToggle` component or AppNavbar dropdown

### AppSidebar — Fully Translated
- Groups: Workspace · Governance & Strategy · Risk Management · Compliance & Audit · Reports · System Admin
- All labels use `t(item.titleKey)` — switch language, sidebar updates instantly
- Collapsible groups, active-link highlight, RTL-aware borders
- Badge counters: open tasks, exceptions

### AppNavbar — Fully Translated
- Page title (`<h1>`) auto-translates based on current route via `PAGE_TITLE_KEYS` map
- Language dropdown, theme dropdown, notifications, user menu — all use `t()`
- System name subtitle translates: "منصة GRC" ↔ "GRC Platform"

### MyTasksPage (Treatment Plans)
- Dynamic row coloring: 🔴 overdue · 🟡 in-progress · 🟢 completed
- Search bar with 200ms debounce — filters by task ID or title
- URL param support: `?filter=overdue` / `?filter=open` (set by dashboard cards)
- Backend filter: `overdue=true` passed to API when URL has `?filter=overdue`

### Dashboard Integration
- "High Risks" card → `/risks/register?level=high`
- "Open Tasks" card → `/tasks?filter=open`
- Overdue alert → `/tasks?filter=overdue`

---

## i18n Usage Example

```jsx
import { useUI } from '../context/useUI';

function MyComponent() {
  const { t, lang, setLang, theme, toggleTheme, isRtl } = useUI();

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'}>
      <h1>{t('nav.dashboard')}</h1>
      {/* AR: "لوحة التحكم"   EN: "Dashboard" */}

      <span>{t('risk.level.critical')}</span>
      {/* AR: "حرجة"   EN: "Critical" */}
    </div>
  );
}
```

### Translation Namespaces

| Namespace | Example Keys |
|-----------|-------------|
| `nav.*` | dashboard, riskRegister, myTasks, systemAdmin… |
| `dashboard.*` | title, totalRisks, highRisks, openTasks… |
| `risk.*` | level.critical, status.open, strategy.mitigate… |
| `task.*` | status.overdue, priority.high, deadline… |
| `asset.*` | title, cia.confidentiality… |
| `compliance.*` | title, framework, nca, sama… |
| `audit.*` | title, action, timestamp… |
| `auth.*` | login, logout, username, password… |
| `common.*` | save, cancel, search, loading, noData… |
| `theme.*` | dark, light, toggle… |
| `language.*` | arabic, english, toggle… |

---

## Getting Started

```bash
# Install dependencies
npm install

# Start dev server (runs at http://localhost:5173)
npm run dev

# Build for production
npm run build
```

Backend must be running at `http://localhost:8000`.

---

## Notes

- No `.env` file required for development. API base URL is set in `src/services/api.js`.
- JSX must be in `.jsx` files — Vite does not process JSX in `.js` files.
- `useUI.js` uses `React.createElement` in its return (not JSX) because of the `.js` extension.
