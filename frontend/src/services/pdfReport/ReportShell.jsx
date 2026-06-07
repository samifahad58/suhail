import { forwardRef } from 'react';
import ReportLogo from './ReportLogo';
import { colors, fontFamily, page, type } from './theme';

/**
 * Offscreen A4-sized container for a unified report.
 *
 * Layout:
 *   1. Cover panel (navy header w/ logo + title + classification + info card).
 *   2. Body — caller-supplied children (use the components in
 *      ./sections to keep visual consistency).
 *   3. Footer marker — sentinel `<div data-report-footer>` consumed by
 *      `useReportPDFExport` after slicing to stamp a navy footer bar +
 *      "Page i / N" via jsPDF.text(). We DON'T render a fixed-position
 *      footer here because the shell is one tall scrollable canvas; the
 *      hook draws the bar on each output page directly.
 *
 * Render this with `position: fixed; left: -9999px` so it's never
 * visible to the user — `useReportPDFExport` measures it for screenshot
 * dimensions and immediately discards.
 */
const ReportShell = forwardRef(function ReportShell(
  { cover, orgName = 'سهيل', confidentialLabel = 'سري — Confidential', children },
  ref
) {
  const {
    title = '',
    titleAr = '',
    subtitle = '',
    infoRows = [],
    reportDetailsLabel = 'Report Details',
  } = cover || {};

  return (
    <div
      ref={ref}
      // Force LTR rendering for the whole PDF. The host app may run in
      // RTL (Arabic UI), but the report body mixes Latin control codes,
      // English labels, dates, and "X / Y" compound numbers — all of
      // which the browser bidi algorithm flips under inherited dir=rtl.
      // Single Arabic strings (e.g. the bilingual cover title) keep
      // their natural RTL shaping inside this container without needing
      // a wrapping override.
      dir="ltr"
      style={{
        // A4 width; height grows to fit content. Single tall canvas is
        // then sliced into A4 pages by useReportPDFExport.
        width: page.widthPx,
        background: colors.surface.white,
        fontFamily,
        color: colors.text.body,
        boxSizing: 'border-box',
        // No overflow:hidden — children must be measurable.
      }}
    >
      {/* ── COVER ───────────────────────────────────────────────────── */}
      <div
        // useReportPDFExport looks for this marker to force the first
        // page break exactly at the cover's bottom edge — guarantees
        // the cover always sits on its own A4 page even if its content
        // happens to come up a few mm short.
        data-pdf-cover
        style={{
          width: page.widthPx,
          height: page.heightPx,
          background: colors.surface.white,
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          boxSizing: 'border-box',
        }}
      >
        {/* Navy header band */}
        <div
          style={{
            background: colors.brand.navy,
            padding: '54px 80px 40px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 18,
          }}
        >
          <ReportLogo size={108} />
          <div
            style={{
              color: colors.text.onDarkMuted,
              fontSize: type.coverSubtitle.size - 4,
              letterSpacing: 2,
              textTransform: 'uppercase',
            }}
          >
            {orgName}
          </div>
          {title && (
            <div
              style={{
                color: colors.text.onDark,
                fontSize: type.coverTitle.size,
                fontWeight: type.coverTitle.weight,
                textAlign: 'center',
                lineHeight: 1.2,
                maxWidth: 600,
              }}
            >
              {title}
            </div>
          )}
          {titleAr && (
            <div
              dir="rtl"
              style={{
                color: colors.text.onDark,
                fontSize: type.coverTitle.size - 8,
                fontWeight: 600,
                textAlign: 'center',
                lineHeight: 1.3,
              }}
            >
              {titleAr}
            </div>
          )}
          {subtitle && (
            <div
              style={{
                color: colors.brand.gold,
                fontSize: type.coverSubtitle.size,
                fontWeight: type.coverSubtitle.weight,
                textAlign: 'center',
                marginTop: 4,
              }}
            >
              {subtitle}
            </div>
          )}
          <div
            style={{
              width: 80,
              height: 3,
              background: colors.brand.gold,
              marginTop: 6,
            }}
          />
          <div
            style={{
              color: colors.brand.gold,
              fontSize: type.small.size,
              letterSpacing: 2,
              textTransform: 'uppercase',
            }}
          >
            {confidentialLabel}
          </div>
        </div>

        {/* Gold gradient divider */}
        <div
          style={{
            height: 4,
            background: `linear-gradient(to right, ${colors.brand.gold}, #f5d27a, ${colors.brand.gold})`,
          }}
        />

        {/* Info card — flex-grow wrapper centres it vertically in the
            remaining cover area (between the gold divider and the bottom
            navy strip), eliminating the big empty band that appeared
            when the card sat flush against the divider. */}
        {infoRows.length > 0 && (
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '24px 70px 90px', // bottom padding clears the absolute footer (70px) + gap
            }}
          >
            <div
              style={{
                width: '100%',
                background: colors.surface.light,
                border: `1px solid ${colors.surface.border}`,
                borderRadius: 10,
                padding: '24px 32px',
              }}
            >
              <div
                style={{
                  fontSize: type.subheader.size,
                  fontWeight: 700,
                  color: colors.brand.navy,
                  marginBottom: 18,
                  paddingBottom: 10,
                  borderBottom: `2px solid ${colors.brand.gold}`,
                }}
              >
                {reportDetailsLabel}
              </div>
              {infoRows.map(([label, value], i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    padding: '9px 0',
                    borderBottom:
                      i < infoRows.length - 1 ? `1px solid ${colors.surface.borderSoft}` : 'none',
                  }}
                >
                  <div
                    style={{
                      color: colors.text.muted,
                      fontSize: type.body.size,
                      minWidth: 230,
                      flexShrink: 0,
                    }}
                  >
                    {label}:
                  </div>
                  <div
                    style={{
                      color: colors.brand.navy,
                      fontSize: type.body.size,
                      fontWeight: 600,
                      flex: 1,
                    }}
                  >
                    {/* Wrap the value in bdi so "X / Y" or
                        "2026-05-24 02:00" compound strings render with
                        LTR ordering even if the host page is RTL. */}
                    <bdi>{value}</bdi>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Bottom navy strip with gold accent */}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: 70,
            background: colors.brand.navy,
            borderTop: `3px solid ${colors.brand.gold}`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 4,
          }}
        >
          <div style={{ color: colors.text.onDark, fontSize: type.body.size }}>
            {orgName} | Suhail GRC Platform
          </div>
        </div>
      </div>

      {/* ── BODY (caller-supplied sections) ────────────────────────── */}
      <div style={{ padding: '24px 36px 56px' }}>{children}</div>
    </div>
  );
});

export default ReportShell;
