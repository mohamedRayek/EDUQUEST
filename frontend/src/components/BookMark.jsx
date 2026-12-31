/** Open-book mark used next to the wordmark and as the big auth illustration. */
export function BookMark({ size = 30, color = '#876A9A', faint = '#6E4E85', className = '' }) {
  const h = size * (40 / 46);
  return (
    <svg width={size} height={h} viewBox="0 0 46 40" fill="none" className={className} aria-hidden="true" role="presentation">
      <g opacity="0.15" transform="translate(-0.9 0.7)">
        <path d="M1 4 L22 13 L22 34 L1 37 Z" stroke={faint} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M45 4 L24 13 L24 34 L45 37 Z" stroke={faint} strokeWidth="1.6" strokeLinejoin="round" />
      </g>
      <path d="M1 4 L22 13 L22 34 L1 37 Z" stroke={color} strokeWidth="2" strokeLinejoin="round" />
      <path d="M45 4 L24 13 L24 34 L45 37 Z" stroke={color} strokeWidth="2" strokeLinejoin="round" />
      <path d="M22 13 L22 34" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <path d="M24 13 L24 34" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export default BookMark;
