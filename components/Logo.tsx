export function Logo({ size = 44 }: { size?: number }) {
  return (
    <div className="logo" style={{ width: size, height: size, borderRadius: size * 0.3 }} aria-hidden="true">
      <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 26 26">
        <circle cx="13" cy="13" r="10" fill="none" stroke="#3a3a3a" strokeWidth="3" />
        <path d="M13 3a10 10 0 0 1 10 10" fill="none" stroke="#c6ff4d" strokeWidth="3" strokeLinecap="round" />
        <text x="13" y="17.5" textAnchor="middle" fontFamily="system-ui,sans-serif" fontWeight="800" fontSize="12" fill="#c6ff4d">$</text>
      </svg>
    </div>
  );
}
