/**
 * GRCCalendarPage.jsx
 *
 * Unified GRC calendar — plots three event types:
 *   • Treatment Plan deadlines  (amber / red-if-overdue)
 *   • Policy Review dates        (blue  / red-if-overdue)
 *   • Risk Assessment timestamps (violet / red-if-overdue)
 *
 * Built on react-big-calendar + date-fns localizer.
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Calendar, dateFnsLocalizer, Views } from 'react-big-calendar';
import { format, parse, startOfWeek, getDay, isPast, isToday } from 'date-fns';
import { enUS } from 'date-fns/locale';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import '../styles/calendar-overrides.css';

import {
  CalendarDays,
  Clock,
  ClipboardList,
  AlertTriangle,
  Calendar as CalendarIcon,
  Loader2,
} from 'lucide-react';

import { useUI } from '../context/useUI';
import { treatmentAPI, complianceAPI, riskAPI } from '../services/api';
import { TYPES } from './grc-calendar/grcCalendarConfig';
import { GRCToolbar } from './grc-calendar/GRCToolbar';
import { EventDetailModal } from './grc-calendar/EventDetailModal';
import { FilterPill, KpiCard } from './grc-calendar/GRCCalendarWidgets';

// ─────────────────────────────────────────────────────────────
// date-fns localizer
// ─────────────────────────────────────────────────────────────
const locales = { 'en-US': enUS };
const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: () => startOfWeek(new Date(), { locale: enUS }),
  getDay,
  locales,
});

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────
function safeDate(val) {
  if (!val) return null;
  const d = new Date(val);
  return isNaN(d.getTime()) ? null : d;
}

// ─────────────────────────────────────────────────────────────
// Main page
// ─────────────────────────────────────────────────────────────
export default function GRCCalendarPage() {
  const { t, theme } = useUI();
  const isDark = theme === 'dark';

  const [allEvents, setAllEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [filters, setFilters] = useState({ treatment: true, policy: true, risk: true });
  const [calView, setCalView] = useState(Views.MONTH);
  const [calDate, setCalDate] = useState(new Date());

  // ── Fetch ─────────────────────────────────────────────────
  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [rawTreats, rawPols, rawRisks] = await Promise.all([
        treatmentAPI.getTreatments().catch(() => []),
        complianceAPI.getPolicies().catch(() => []),
        riskAPI.getRisks().catch(() => []),
      ]);

      const treats = Array.isArray(rawTreats)
        ? rawTreats
        : Array.isArray(rawTreats?.data)
          ? rawTreats.data
          : Array.isArray(rawTreats?.results)
            ? rawTreats.results
            : [];

      const pols = Array.isArray(rawPols)
        ? rawPols
        : Array.isArray(rawPols?.data)
          ? rawPols.data
          : Array.isArray(rawPols?.results)
            ? rawPols.results
            : [];

      const risks = Array.isArray(rawRisks)
        ? rawRisks
        : Array.isArray(rawRisks?.data)
          ? rawRisks.data
          : Array.isArray(rawRisks?.results)
            ? rawRisks.results
            : [];

      const treatEvents = treats
        .map((t) => {
          const start = safeDate(t.deadline || t.target_date);
          if (!start) return null;
          return {
            id: `treatment-${t.id}`,
            title: t.action_item || t.action_plan || 'Treatment Plan',
            start,
            end: start,
            allDay: true,
            type: 'treatment',
            data: t,
          };
        })
        .filter(Boolean);

      const polEvents = pols
        .map((p) => {
          const start = safeDate(p.next_review_date || p.next_review || p.review_date);
          if (!start) return null;
          return {
            id: `policy-${p.id}`,
            title: p.name || p.title || 'Policy Review',
            start,
            end: start,
            allDay: true,
            type: 'policy',
            data: p,
          };
        })
        .filter(Boolean);

      const riskEvents = risks
        .map((r) => {
          // Use review_date if set, otherwise fall back to updated_at / created_at
          const start = safeDate(r.review_date || r.updated_at || r.created_at);
          if (!start) return null;
          return {
            id: `risk-${r.id}`,
            title: r.title || r.name || 'Risk Assessment',
            start,
            end: start,
            allDay: true,
            type: 'risk',
            data: r,
          };
        })
        .filter(Boolean);

      setAllEvents([...treatEvents, ...polEvents, ...riskEvents]);
    } catch (err) {
      setError(err.message || 'Failed to load calendar events');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  // ── Filtered events ───────────────────────────────────────
  const visibleEvents = useMemo(
    () => allEvents.filter((e) => filters[e.type]),
    [allEvents, filters]
  );

  // ── Counts ────────────────────────────────────────────────
  const counts = useMemo(() => {
    const c = { treatment: 0, policy: 0, risk: 0, overdue: 0, upcoming: 0 };
    allEvents.forEach((e) => {
      c[e.type] = (c[e.type] || 0) + 1;
      const now = new Date();
      if (e.start && isPast(e.start) && !isToday(e.start)) c.overdue += 1;
      else if (e.start && e.start > now && e.start <= new Date(now.getTime() + 7 * 86_400_000))
        c.upcoming += 1;
    });
    return c;
  }, [allEvents]);

  // ── Event styling ─────────────────────────────────────────
  const eventPropGetter = useCallback(
    (event) => {
      const cfg = TYPES[event.type] ?? TYPES.treatment;
      const overdue = event.start && isPast(event.start) && !isToday(event.start);
      const bg = overdue ? '#ef4444' : isDark ? cfg.darkColor : cfg.color;
      return {
        style: {
          backgroundColor: bg,
          borderColor: bg,
          color: '#fff',
          borderRadius: '6px',
          border: 'none',
          fontSize: '11px',
          fontWeight: '500',
          boxShadow: '0 1px 3px rgba(0,0,0,0.18)',
        },
      };
    },
    [isDark]
  );

  // ── Toggle filter ─────────────────────────────────────────
  const toggleFilter = useCallback((key) => {
    setFilters((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  // ── Custom toolbar (bound) ────────────────────────────────
  const ToolbarComponent = useCallback(
    (props) => <GRCToolbar {...props} onRefresh={fetchEvents} loading={loading} t={t} />,
    [fetchEvents, loading, t]
  );

  // ─────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-5 p-6">
      {/* ── Page header ── */}
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
          <CalendarDays className="h-6 w-6 text-sky-500" />
          {t('calendar.title')}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t('calendar.subtitle')}</p>
      </div>

      {/* ── KPI row ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard
          label={t('calendar.kpi.total')}
          value={allEvents.length}
          icon={CalendarIcon}
          variant="default"
        />
        <KpiCard
          label={t('calendar.kpi.upcoming')}
          value={counts.upcoming}
          icon={Clock}
          variant="blue"
        />
        <KpiCard
          label={t('calendar.kpi.overdue')}
          value={counts.overdue}
          icon={AlertTriangle}
          variant={counts.overdue > 0 ? 'red' : 'default'}
        />
        <KpiCard
          label={t('calendar.kpi.treatments')}
          value={counts.treatment}
          icon={ClipboardList}
          variant="amber"
        />
      </div>

      {/* ── Filter pills ── */}
      <div className="flex flex-wrap gap-2">
        {Object.keys(TYPES).map((key) => (
          <FilterPill
            key={key}
            typeKey={key}
            active={filters[key]}
            count={counts[key] ?? 0}
            onToggle={toggleFilter}
            t={t}
          />
        ))}
        <span className="self-center ms-auto text-xs text-slate-400 dark:text-slate-500">
          {visibleEvents.length} {t('calendar.eventsShown')}
        </span>
      </div>

      {/* ── Error banner ── */}
      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
          <button type="button" onClick={fetchEvents} className="ms-auto font-semibold underline">
            {t('common.refresh')}
          </button>
        </div>
      )}

      {/* ── Calendar ── */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
        {loading && allEvents.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3 text-slate-400">
            <Loader2 className="h-8 w-8 animate-spin" />
            <span className="text-sm">{t('calendar.loading')}</span>
          </div>
        ) : (
          <Calendar
            localizer={localizer}
            events={visibleEvents}
            view={calView}
            date={calDate}
            onView={setCalView}
            onNavigate={setCalDate}
            onSelectEvent={setSelectedEvent}
            eventPropGetter={eventPropGetter}
            components={{ toolbar: ToolbarComponent }}
            style={{ height: 680 }}
            className="grc-calendar-wrapper"
            popup
          />
        )}
      </div>

      {/* ── Legend ── */}
      <div className="flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400">
        {Object.entries(TYPES).map(([key, cfg]) => (
          <span key={key} className="flex items-center gap-1.5">
            <span className={`inline-block h-2.5 w-2.5 rounded-full ${cfg.dot}`} />
            {t(`calendar.type.${key}`)}
          </span>
        ))}
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-red-400" />
          {t('calendar.overdue')}
        </span>
      </div>

      {/* ── Event detail modal ── */}
      {selectedEvent && (
        <EventDetailModal event={selectedEvent} onClose={() => setSelectedEvent(null)} t={t} />
      )}
    </div>
  );
}
