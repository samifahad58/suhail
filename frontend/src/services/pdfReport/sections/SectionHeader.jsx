import { colors, fontFamily, type } from '../theme';

/**
 * Banded section header — navy bar with gold underline.
 * Used to introduce a major section ("Executive Summary", "Domain
 * Breakdown", …) inside the report body.
 */
export default function SectionHeader({ title, subtitle = '', orgName = '' }) {
  return (
    <div
      // "header" kind tells the slicer this break opens a heading band
      // that must travel with its next sibling — useReportPDFExport
      // snaps the cut back so the SectionHeader doesn't orphan at the
      // bottom of a page.
      data-pdf-break="header"
      style={{ margin: '28px 0 12px', fontFamily, breakInside: 'avoid' }}
    >
      <div
        style={{
          background: colors.brand.navy,
          padding: '12px 22px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span
            style={{
              color: colors.text.onDark,
              fontSize: type.sectionHeader.size,
              fontWeight: type.sectionHeader.weight,
              letterSpacing: 0.3,
            }}
          >
            {title}
          </span>
          {subtitle && (
            <span
              style={{
                color: colors.text.onDarkMuted,
                fontSize: type.small.size,
                marginTop: 2,
              }}
            >
              {subtitle}
            </span>
          )}
        </div>
        {orgName && (
          <span style={{ color: colors.text.faint, fontSize: type.caption.size }}>{orgName}</span>
        )}
      </div>
      <div
        style={{
          height: 3,
          background: `linear-gradient(to right, ${colors.brand.gold}, ${colors.brand.gold}aa, ${colors.brand.gold})`,
        }}
      />
    </div>
  );
}
