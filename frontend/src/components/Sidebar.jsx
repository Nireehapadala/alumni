/**
 * src/components/Sidebar.jsx
 * Left navigation sidebar — role-aware menu items.
 */
import { useAuth } from '../context/AuthContext';

const NAV = {
  admin: [
    { section: 'Overview',    items: [{ id: 'dashboard',     icon: '▣', label: 'Dashboard' }] },
    { section: 'Management',  items: [
        { id: 'teams',        icon: '◈', label: 'Teams' },
        { id: 'alumni',       icon: '◉', label: 'Alumni Records' },
        { id: 'sessions',     icon: '◈', label: 'Sessions' },
        { id: 'remuneration', icon: '◎', label: 'Remuneration' },
        { id: 'users',        icon: '◐', label: 'Team & Users' },
    ]},
    { section: 'Reports',     items: [
        { id: 'reports',      icon: '◑', label: 'Session Reports' },
        { id: 'logs',         icon: '◔', label: 'Activity Logs' },
    ]},
  ],
  lead: [
    { section: 'Overview',  items: [{ id: 'dashboard', icon: '▣', label: 'Dashboard' }] },
    { section: 'My Team',   items: [
        { id: 'alumni',    icon: '◉', label: 'Alumni' },
        { id: 'sessions',  icon: '◈', label: 'Sessions' },
        { id: 'reports',   icon: '◑', label: 'Session Reports' },
    ]},
  ],
  member: [
    { section: 'My Work', items: [
        { id: 'dashboard', icon: '£', label: 'Dashboard' },
        { id: 'alumni',    icon: '©', label: 'My Alumni' },
        { id: 'verification', icon: '§', label: 'Send Verification' },
    ]},
  ]
};

export default function Sidebar({ page, setPage }) {
  const { user, logout } = useAuth();
  const groups = NAV[user?.role] || [];
  const initials = user?.name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  const roleLabel = { admin: 'Admin', lead: 'Team Lead', member: 'Team Member' }[user?.role] || '';

  return (
    <aside className="sidebar" style={{
      position: 'fixed', left: 0, top: 0, bottom: 0, width: 240,
      background: '#0f2942', display: 'flex', flexDirection: 'column', zIndex: 100,
    }}>
      {/* Logo */}
      <div className="sidebar-header" style={{ padding: '20px 20px 16px', borderBottom: '1px solid rgba(255,255,255,.08)' }}>
        <h1 className="sidebar-logo" style={{ color: '#fff', fontSize: 15, fontWeight: 700, lineHeight: 1.3, margin: 0 }}>
          Alumni Portal
        </h1>
        <p style={{ color: 'rgba(255,255,255,.4)', fontSize: 11, marginTop: 3 }}>
          Engagement System
        </p>
      </div>

      {/* Nav */}
      <nav className="sidebar-nav" style={{ flex: 1, padding: '12px 10px', overflowY: 'auto' }}>
        {groups.map(group => (
          <div key={group.section}>
            <div style={{
              fontSize: 10, fontWeight: 700, textTransform: 'uppercase',
              letterSpacing: '.08em', color: 'rgba(255,255,255,.3)',
              padding: '14px 10px 6px',
            }}>
              {group.section}
            </div>
            {group.items.map(item => (
              <button
                key={item.id}
                onClick={() => setPage(item.id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '9px 10px', borderRadius: 7, width: '100%',
                  textAlign: 'left', border: 'none', cursor: 'pointer',
                  fontSize: 13, transition: 'all .15s',
                  background: page === item.id ? '#2563eb' : 'none',
                  color: page === item.id ? '#fff' : 'rgba(255,255,255,.65)',
                }}
              >
                <span style={{ fontSize: 15, width: 20, textAlign: 'center' }}>{item.icon}</span>
                {item.label}
              </button>
            ))}
          </div>
        ))}
      </nav>

      {/* User footer */}
      <div style={{ padding: 14, borderTop: '1px solid rgba(255,255,255,.08)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 32, height: 32, borderRadius: '50%', background: '#2563eb',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 12, fontWeight: 700, color: '#fff', flexShrink: 0,
          }}>
            {initials}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.name}
            </div>
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,.45)' }}>{roleLabel}</div>
          </div>
          <button
            onClick={logout}
            title="Logout"
            style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,.4)', cursor: 'pointer', fontSize: 18 }}
          >
            ⏻
          </button>
        </div>
      </div>
    </aside>
  );
}