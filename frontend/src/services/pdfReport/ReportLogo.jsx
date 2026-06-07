/**
 * Official Suhail logo, inline SVG, sized for the report cover.
 *
 * Embedded as inline SVG (not <img src="...">) so html-to-image's
 * SVG foreignObject capture picks it up deterministically — no async
 * image loading, no caching surprises.
 *
 * Distinct from src/components/common/SuhailLogo.jsx (used in the app
 * shell — sidebar / admin layout). That variant omits the wordmark and
 * uses different stroke weights for screen rendering.
 */
export default function ReportLogo({ size = 96 }) {
  return (
    <svg
      viewBox="0 0 160 160"
      width={size}
      height={size}
      xmlns="http://www.w3.org/2000/svg"
      aria-label="سهيل"
      role="img"
    >
      <rect width="160" height="160" rx="28" fill="#0F2440" />
      <path
        d="M80 20 L125 42 L125 88 Q125 122 80 138 Q35 122 35 88 L35 42 Z"
        fill="none"
        stroke="#D4A843"
        strokeWidth="1"
        opacity="0.4"
      />
      <path
        d="M80 28 L118 47 L118 85 Q118 115 80 130 Q42 115 42 85 L42 47 Z"
        fill="none"
        stroke="#3B7DD8"
        strokeWidth="0.8"
        opacity="0.5"
      />
      <path
        d="M80 50 L82 55 L87 53.5 L84.5 57.5 L89 60 L84.5 62.5 L87 66.5 L82 65 L80 70 L78 65 L73 66.5 L75.5 62.5 L71 60 L75.5 57.5 L73 53.5 L78 55 Z"
        fill="#D4A843"
      />
      <text
        x="80"
        y="105"
        textAnchor="middle"
        fontFamily="Arial, sans-serif"
        fontSize="22"
        fontWeight="600"
        fill="white"
        letterSpacing="2"
      >
        سهيل
      </text>
      <text
        x="80"
        y="122"
        textAnchor="middle"
        fontFamily="Arial, sans-serif"
        fontSize="7.5"
        fill="#D4A843"
        letterSpacing="3"
        opacity="0.6"
      >
        SUHAIL
      </text>
    </svg>
  );
}
