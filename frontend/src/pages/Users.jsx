// src/pages/Users.jsx
// Admin-only: view all system users and create new team leads / members.
import { useState, useEffect, useCallback } from 'react';
import { authAPI } from '../api/client';
import { useToast } from '../context/ToastContext';
import Modal, { FormGroup } from '../components/Modal';
import Spinner from '../components/Spinner';

const ROLE_BADGE = {
  admin:  { label: 'Admin',       cls: 'badge-red' },
  lead:   { label: 'Team Lead',   cls: 'badge-purple' },
  member: { label: 'Team Member', cls: 'badge-blue' },
};

const EMPTY_FORM = { name: '', email: '', password: '', role: 'member' };

export default function Users() {
  const showToast = useToast();

  const [users, setUsers]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [filterRole, setFilterRole] = useState('');
  const [addModal, setAddModal]   = useState(false);
  const [form, setForm]           = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authAPI.listUsers(filterRole || undefined);
      setUsers(res.data);
    } catch {
      showToast('Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [filterRole, showToast]);

  useEffect(() => { load(); }, [filterRole, load]);

  const handleCreate = async () => {
    console.log('=== handleCreate START ===');
    console.log('Current formError:', formError);
    
    // Clear any existing error immediately
    setFormError('');
    console.log('formError cleared at start');
    
    if (!form.name.trim())     { setFormError('Name is required'); return; }
    if (!form.email.trim())    { setFormError('Email is required'); return; }
    if (!form.password.trim()) { setFormError('Password is required'); return; }
    if (form.password.length < 6) { setFormError('Password must be at least 6 characters'); return; }

    console.log('Validation passed, submitting...');
    setSubmitting(true);
    
    try {
      console.log('Attempting to create user:', form);
      const response = await authAPI.register(form);
      console.log('SUCCESS - User creation response:', response);
      console.log('Response status:', response.status);
      console.log('Response data:', response.data);
      
      // Clear error and close modal on success
      console.log('Clearing error and closing modal...');
      setFormError('');
      setAddModal(false);
      setForm(EMPTY_FORM);
      
      showToast(`User '${form.name}' created successfully`);
      
      // Reload users list
      console.log('Reloading users list...');
      load();
      
      console.log('=== handleCreate SUCCESS END ===');
    } catch (err) {
      console.error('=== handleCreate ERROR ===');
      console.error('User creation error:', err.response?.data || err);
      console.error('Error status:', err.response?.status);
      console.error('Full error object:', err);
      
      const errorMessage = err.response?.data?.error || err.response?.data?.message || 'Failed to create user';
      console.log('Setting formError to:', errorMessage);
      setFormError(errorMessage);
      
      console.log('=== handleCreate ERROR END ===');
    } finally {
      setSubmitting(false);
    }
  };

  // Counts by role
  const counts = users.reduce((acc, u) => {
    acc[u.role] = (acc[u.role] || 0) + 1;
    return acc;
  }, {});

  return (
    <div>
      <div className="page-top">
        <div>
          <div className="page-header">Team & Users</div>
          <div className="page-sub">Manage system users and role assignments</div>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => { setForm(EMPTY_FORM); setFormError(''); setAddModal(true); }}
        >
          + Add User
        </button>
      </div>

      {/* Summary cards */}
      <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', maxWidth: 440 }}>
        {['admin', 'lead', 'member'].map(r => (
          <div key={r} className="stat-card">
            <div className="stat-label">{ROLE_BADGE[r].label}s</div>
            <div className="stat-value">{counts[r] || 0}</div>
          </div>
        ))}
      </div>

      {/* Role filter */}
      <div className="filters">
        {['', 'admin', 'lead', 'member'].map(r => (
          <button
            key={r}
            className={`btn btn-sm ${filterRole === r ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilterRole(r)}
          >
            {r === '' ? 'All Roles' : ROLE_BADGE[r]?.label || r}
          </button>
        ))}
      </div>

      {/* Table */}
      {loading ? (
        <Spinner text="Loading users…" />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {users.length === 0 && (
                <tr>
                  <td colSpan={5}>
                    <div className="empty">
                      <div className="empty-icon">◐</div>
                      No users found.
                    </div>
                  </td>
                </tr>
              )}
              {users.map((u, idx) => {
                const rb = ROLE_BADGE[u.role] || { label: u.role, cls: 'badge-gray' };
                return (
                  <tr key={u.id}>
                    <td style={{ color: 'var(--c-gray-500)', fontSize: 12 }}>{idx + 1}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 32, height: 32, borderRadius: '50%',
                          background: u.role === 'admin' ? 'var(--c-danger-light)'
                            : u.role === 'lead' ? 'var(--c-purple-light)'
                            : 'var(--c-accent-light)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 12, fontWeight: 700,
                          color: u.role === 'admin' ? 'var(--c-danger)'
                            : u.role === 'lead' ? 'var(--c-purple)'
                            : 'var(--c-accent)',
                          flexShrink: 0,
                        }}>
                          {u.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                        </div>
                        <span style={{ fontWeight: 600 }}>{u.name}</span>
                      </div>
                    </td>
                    <td style={{ fontSize: 13, color: 'var(--c-gray-700)' }}>{u.email}</td>
                    <td>
                      <span className={`badge ${rb.cls}`}>{rb.label}</span>
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--c-gray-500)' }}>
                      {u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Add User Modal ── */}
      <Modal title="Add New User" isOpen={addModal} onClose={() => setAddModal(false)}>
        {formError && <div className="alert alert-error">{formError}</div>}

        <div className="form-row">
          <FormGroup label="Full Name *">
            <input
              className="input"
              value={form.name}
              onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Rahul Verma"
              autoFocus
            />
          </FormGroup>
          <FormGroup label="Role *">
            <select
              className="input select"
              value={form.role}
              onChange={e => setForm(p => ({ ...p, role: e.target.value }))}
            >
              <option value="member">Team Member</option>
              <option value="lead">Team Lead</option>
              <option value="admin">Admin</option>
            </select>
          </FormGroup>
        </div>

        <FormGroup label="Email Address *">
          <input
            className="input"
            type="email"
            value={form.email}
            onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
            placeholder="user@alumni.edu"
          />
        </FormGroup>

        <FormGroup label="Password *">
          <input
            className="input"
            type="password"
            value={form.password}
            onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
            placeholder="Minimum 6 characters"
          />
        </FormGroup>

        <div className="alert alert-info" style={{ marginBottom: 14 }}>
          The user will be able to log in immediately with these credentials. Ask them to change their password after first login.
        </div>

        <button
          className="btn btn-primary"
          style={{ width: '100%', justifyContent: 'center' }}
          onClick={handleCreate}
          disabled={submitting}
        >
          {submitting ? 'Creating…' : 'Create User'}
        </button>
      </Modal>
    </div>
  );
}