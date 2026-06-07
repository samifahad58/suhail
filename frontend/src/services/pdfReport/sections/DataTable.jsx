import { colors, fontFamily, type } from '../theme';

/**
 * Striped data table with navy header.
 *
 * Props:
 *   - headers: array of strings (or { label, align?, width? } objects).
 *   - rows: array of row arrays. Each cell may be a string OR
 *           { value, align?, bg?, color?, badge? } where badge=true
 *           renders the value as a coloured pill.
 *   - caption: optional small caption above the table.
 *   - emptyMessage: text shown when rows is empty.
 *
 * Tables are split-friendly: each row gets `breakInside: 'avoid'` so
 * the canvas slicer doesn't cut a row in half across pages.
 */
export default function DataTable({ headers = [], rows = [], caption = '', emptyMessage = '' }) {
  const cols = headers.map((h) => (typeof h === 'string' ? { label: h } : h));
  return (
    <div data-pdf-break style={{ margin: '6px 0 14px', fontFamily }}>
      {caption && (
        <div
          style={{
            fontSize: type.caption.size,
            color: colors.text.muted,
            marginBottom: 6,
          }}
        >
          {caption}
        </div>
      )}
      {rows.length === 0 ? (
        <div
          style={{
            padding: '14px 16px',
            border: `1px dashed ${colors.surface.border}`,
            borderRadius: 6,
            background: colors.surface.light,
            color: colors.text.muted,
            fontSize: type.small.size,
            textAlign: 'center',
          }}
        >
          {emptyMessage || '—'}
        </div>
      ) : (
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: type.small.size,
            tableLayout: 'fixed',
            wordBreak: 'break-word',
          }}
        >
          <colgroup>
            {cols.map((c, i) => (
              <col key={i} style={c.width ? { width: c.width } : undefined} />
            ))}
          </colgroup>
          <thead>
            <tr style={{ background: colors.brand.navy }}>
              {cols.map((c, i) => (
                <th
                  key={i}
                  style={{
                    color: colors.text.onDark,
                    padding: '8px 10px',
                    textAlign: c.align || 'left',
                    fontWeight: 600,
                    fontSize: type.caption.size,
                    textTransform: 'uppercase',
                    letterSpacing: 0.4,
                    borderRight: `1px solid ${colors.brand.navy}`,
                  }}
                >
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, ri) => {
              const stripe = ri % 2 === 0 ? colors.surface.white : colors.surface.light;
              return (
                <tr key={ri} data-pdf-break style={{ background: stripe, breakInside: 'avoid' }}>
                  {row.map((cell, ci) => {
                    const c = typeof cell === 'object' && cell !== null ? cell : { value: cell };
                    const align = c.align || cols[ci]?.align || 'left';
                    if (c.badge) {
                      return (
                        <td
                          key={ci}
                          style={{
                            padding: '6px 8px',
                            border: `1px solid ${colors.surface.border}`,
                            textAlign: 'center',
                          }}
                        >
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '2px 8px',
                              borderRadius: 10,
                              background: c.bg || colors.surface.borderSoft,
                              color: c.color || colors.text.body,
                              fontSize: type.caption.size,
                              fontWeight: 600,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {c.value ?? '—'}
                          </span>
                        </td>
                      );
                    }
                    return (
                      <td
                        key={ci}
                        style={{
                          padding: '7px 10px',
                          border: `1px solid ${colors.surface.border}`,
                          color: c.color || colors.text.body,
                          textAlign: align,
                          overflow: 'hidden',
                        }}
                      >
                        {c.value ?? '—'}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
