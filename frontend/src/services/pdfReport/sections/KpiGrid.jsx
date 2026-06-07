import { colors, fontFamily, type } from '../theme';

/**
 * KPI card grid. Each item: { label, value, color?, bg?, sub? }.
 * `color` drives the vertical accent bar + the numeric value tint.
 *
 * Defaults to a 3-column grid; pass `columns` to override (e.g. 6 for
 * the SoA "stats strip" layout).
 */
export default function KpiGrid({ items = [], columns = 3 }) {
  if (!items.length) return null;
  return (
    <div
      data-pdf-break
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${columns}, 1fr)`,
        gap: 10,
        margin: '8px 0 16px',
        fontFamily,
        breakInside: 'avoid',
      }}
    >
      {items.map((c, i) => {
        const accent = c.color || colors.brand.navy;
        return (
          <div
            key={i}
            style={{
              background: c.bg || colors.surface.light,
              border: `1px solid ${colors.surface.border}`,
              borderRadius: 8,
              padding: '14px 16px',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: 4,
                height: '100%',
                background: accent,
              }}
            />
            <div
              style={{
                fontSize: 26,
                fontWeight: 800,
                color: accent,
                paddingLeft: 8,
                lineHeight: 1.1,
              }}
            >
              {c.value}
            </div>
            <div
              style={{
                fontSize: type.small.size,
                color: colors.text.primary,
                fontWeight: 600,
                paddingLeft: 8,
                marginTop: 4,
              }}
            >
              {c.label}
            </div>
            {c.sub && (
              <div
                style={{
                  fontSize: type.micro.size,
                  color: colors.text.muted,
                  paddingLeft: 8,
                  marginTop: 2,
                }}
              >
                {c.sub}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
