import { colors, fontFamily, type } from '../theme';

/**
 * Wrapper for an embedded chart image. Consumers pre-render their
 * Recharts / SVG charts to a PNG/JPEG data URL (or canvas), then drop
 * the resulting `src` here.
 *
 * Why image-only: live <svg> inside the shell *does* rasterise through
 * html-to-image, but Recharts attaches refs after mount and the report
 * shell is rendered offscreen — by the time we snapshot, animation
 * frames may still be pending. A pre-rendered PNG is deterministic.
 */
export default function ChartBlock({ src, alt = '', caption = '', height = 220 }) {
  if (!src) return null;
  return (
    <div
      data-pdf-break
      style={{
        background: colors.surface.light,
        border: `1px solid ${colors.surface.border}`,
        borderRadius: 8,
        padding: 12,
        margin: '8px 0',
        fontFamily,
        breakInside: 'avoid',
      }}
    >
      {caption && (
        <div
          style={{
            fontSize: type.small.size,
            fontWeight: 700,
            color: colors.text.primary,
            marginBottom: 6,
            textAlign: 'center',
          }}
        >
          {caption}
        </div>
      )}
      <img
        src={src}
        alt={alt || caption}
        style={{
          width: '100%',
          display: 'block',
          maxHeight: height,
          objectFit: 'contain',
        }}
      />
    </div>
  );
}
