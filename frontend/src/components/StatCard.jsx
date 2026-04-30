/**
 * src/components/StatCard.jsx
 * Reusable metric card for dashboard summaries.
 *
 * Props:
 *   label    — short description (e.g. "Total Alumni")
 *   value    — main number or string to display
 *   sub      — optional subtitle line (e.g. "3 pending approval")
 *   color    — optional CSS color for the value (e.g. "#16a34a")
 */
export default function StatCard({ label, value, sub, color }) {
  return (
    <div style={{
      background: '#fff',
      border: '1px solid #e2e8f0',
      borderRadius: 10,
      padding: '16px 20px',
    }}>
      <div style={{
        fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
        letterSpacing: '.04em', color: '#64748b', marginBottom: 6,
      }}>
        {label}
      </div>
      <div style={{
        fontSize: 28, fontWeight: 700,
        color: color || '#0f172a',
      }}>
        {value}
      </div>
      {sub && (
        <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{sub}</div>
      )}
    </div>
  );
}