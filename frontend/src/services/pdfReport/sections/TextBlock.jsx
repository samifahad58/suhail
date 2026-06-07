import { colors, fontFamily, type } from '../theme';

/**
 * Light-blue informational text block — used for narrative summaries
 * ("This report covers …", workflow notes, etc.).
 *
 * Props:
 *   - title?: optional small bold heading inside the block.
 *   - children: body text (string or JSX).
 *   - variant: 'info' (default, blue) | 'warning' (amber) | 'neutral' (slate).
 */
const VARIANT_BG = {
  info: '#eff6ff',
  warning: '#fffbeb',
  neutral: colors.surface.light,
};
const VARIANT_BORDER = {
  info: '#bae6fd',
  warning: '#fde68a',
  neutral: colors.surface.border,
};

export default function TextBlock({ title = '', children, variant = 'info' }) {
  return (
    <div
      data-pdf-break
      style={{
        background: VARIANT_BG[variant],
        border: `1px solid ${VARIANT_BORDER[variant]}`,
        borderRadius: 8,
        padding: '12px 14px',
        margin: '8px 0',
        fontFamily,
        breakInside: 'avoid',
      }}
    >
      {title && (
        <div
          style={{
            fontSize: type.small.size,
            fontWeight: 700,
            color: colors.text.primary,
            marginBottom: 4,
          }}
        >
          {title}
        </div>
      )}
      <div
        style={{
          fontSize: type.body.size,
          color: colors.text.body,
          lineHeight: 1.55,
        }}
      >
        {children}
      </div>
    </div>
  );
}
