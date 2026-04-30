// src/components/Spinner.jsx
export default function Spinner({ text = 'Loading…' }) {
  return (
    <div className="spinner-wrap">
      <div style={{
        width: 32, height: 32, border: '3px solid var(--c-gray-200)',
        borderTopColor: 'var(--c-accent)', borderRadius: '50%',
        animation: 'spin .7s linear infinite', margin: '0 auto 12px',
      }} />
      <p style={{ fontSize: 13, color: 'var(--c-gray-500)' }}>{text}</p>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}