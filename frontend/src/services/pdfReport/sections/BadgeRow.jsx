import { colors, fontFamily, type } from '../theme';

/**
 * Inline row of coloured pills. Useful for compact status legends or
 * "tags" beneath a section header.
 *
 * Items: { label, bg?, color?, count? }.
 */
export default function BadgeRow({ items = [] }) {
  if (!items.length) return null;
  return (
    <div
      data-pdf-break
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 8,
        margin: '8px 0',
        fontFamily,
      }}
    >
      {items.map((b, i) => (
        <span
          key={i}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '4px 10px',
            borderRadius: 12,
            background: b.bg || colors.surface.borderSoft,
            color: b.color || colors.text.body,
            fontSize: type.caption.size,
            fontWeight: 600,
          }}
        >
          <span>{b.label}</span>
          {typeof b.count === 'number' && (
            <span
              style={{
                background: 'rgba(255,255,255,0.7)',
                color: colors.text.primary,
                borderRadius: 8,
                padding: '0 6px',
                fontSize: type.micro.size,
              }}
            >
              {b.count}
            </span>
          )}
        </span>
      ))}
    </div>
  );
}
