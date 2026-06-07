const SuhailLogo = ({ size = 40, onDark = false, className = '' }) => (
  <svg
    viewBox="0 0 160 160"
    width={size}
    height={size}
    className={className}
    aria-label="سهيل"
    role="img"
  >
    {!onDark && <rect width="160" height="160" rx="28" fill="#0F2440" />}
    {/* درع خارجي — ذهبي */}
    <path
      d="M80 20 L125 42 L125 88 Q125 122 80 138 Q35 122 35 88 L35 42 Z"
      fill="none"
      stroke="#D4A843"
      strokeWidth={onDark ? '2.8' : '1.8'}
      opacity={onDark ? '0.8' : '0.5'}
    />
    {/* درع داخلي — أزرق */}
    <path
      d="M80 28 L118 47 L118 85 Q118 115 80 130 Q42 115 42 85 L42 47 Z"
      fill="none"
      stroke="#3B7DD8"
      strokeWidth={onDark ? '2' : '1.4'}
      opacity={onDark ? '0.9' : '0.6'}
    />
    {/* نجمة ثمانية — أكبر */}
    <path
      d="M80 46 L85 58 L97 53 L91 64 L104 70 L91 76 L97 87 L85 82 L80 94 L75 82 L63 87 L69 76 L56 70 L69 64 L63 53 L75 58 Z"
      fill="#D4A843"
    />
  </svg>
);

export default SuhailLogo;
