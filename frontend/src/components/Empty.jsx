export default function Empty({ title, hint, action }) {
  return (
    <div className="card center col" style={{ padding: '56px 24px', textAlign: 'center', gap: 10 }}>
      <div
        className="center"
        style={{ width: 64, height: 64, borderRadius: 20, background: 'var(--purple-100)', color: 'var(--purple)' }}
      >
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <rect x="3" y="4" width="18" height="16" rx="3" />
          <path d="M3 9h18M8 14h8" strokeLinecap="round" />
        </svg>
      </div>
      <h3 style={{ fontSize: 17 }}>{title}</h3>
      {hint && <p className="small muted" style={{ maxWidth: 380 }}>{hint}</p>}
      {action}
    </div>
  );
}
