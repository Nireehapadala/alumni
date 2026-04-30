// src/pages/Remuneration.jsx
// Admin-only: track honorarium payments for alumni speakers.
// Features: summary cards, list with status filter, create record, mark paid, update amount, delete.
import { useState, useEffect, useCallback } from 'react';
import { remunerationAPI, alumniAPI, sessionsAPI } from '../api/client';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import Modal, { FormGroup } from '../components/Modal';
import Spinner from '../components/Spinner';

export default function Remuneration() {
  const { addToast } = useToast();

  const [records, setRecords]     = useState([]);
  const [summary, setSummary]     = useState(null);
  const [alumniList, setAlumniList] = useState([]);
  const [sessionList, setSessionList] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [filterStatus, setFilterStatus] = useState('');

  const [createModal, setCreateModal] = useState(false);
  const [editModal, setEditModal]     = useState(false);
  const [selected, setSelected]       = useState(null);

  const [form, setForm]         = useState({ alumni_id: '', session_id: '', amount: '' });
  const [editAmount, setEditAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError]   = useState('');

  // ── Load ──────────────────────────────────────────────────────────────────
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const filters = filterStatus ? { status: filterStatus } : {};
      const [recRes, sumRes] = await Promise.all([
        remunerationAPI.list(filters),
        remunerationAPI.summary(),
      ]);
      setRecords(recRes.data);
      setSummary(sumRes.data);
    } catch {
      addToast('Failed to load remuneration data');
    } finally {
      setLoading(false);
    }
  }, [filterStatus, addToast]);

  useEffect(() => { load(); }, [load, addToast]);

  // Load alumni + completed sessions for create form
  useEffect(() => {
    alumniAPI.list().then(res => setAlumniList(res.data));
    sessionsAPI.list({ status: 'completed' }).then(res => setSessionList(res.data));
  }, []);

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleCreate = async () => {
    setFormError('');
    if (!form.alumni_id || !form.session_id) {
      setFormError('Alumni and session are required');
      return;
    }
    const amount = parseFloat(form.amount);
    if (isNaN(amount) || amount < 0) {
      setFormError('Amount must be a valid non-negative number');
      return;
    }
    setSubmitting(true);
    try {
      await remunerationAPI.create({
        alumni_id:  Number(form.alumni_id),
        session_id: Number(form.session_id),
        amount,
      });
      addToast('Payment record created');
      setCreateModal(false);
      setForm({ alumni_id: '', session_id: '', amount: '' });
      load();
    } catch (err) {
      setFormError(err.response?.data?.error || 'Failed to create record');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkPaid = async (id) => {
    try {
      await remunerationAPI.markPaid(id);
      addToast('Marked as paid');
      load();
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to mark paid');
    }
  };

  const handleUpdateAmount = async () => {
    const amount = parseFloat(editAmount);
    if (isNaN(amount) || amount < 0) { addToast('Invalid amount'); return; }
    setSubmitting(true);
    try {
      await remunerationAPI.updateAmount(selected.id, amount);
      addToast('Amount updated');
      setEditModal(false);
      load();
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to update');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this payment record? This cannot be undone.')) return;
    try {
      await remunerationAPI.delete(id);
      addToast('Record deleted');
      load();
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to delete');
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div>
      <div className="page-top">
        <div>
          <div className="page-header">Remuneration</div>
          <div className="page-sub">Track honorarium payments for alumni speakers</div>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => { setForm({ alumni_id: '', session_id: '', amount: '' }); setFormError(''); setCreateModal(true); }}
        >
          + Add Payment Record
        </button>
      </div>

      {/* Summary cards */}
      {summary && (
        <div className="stat-grid">
          <div className="stat-card">
            <div className="stat-label">Grand Total</div>
            <div className="stat-value" style={{ fontSize: 22 }}>₹{summary.grand_total.toLocaleString()}</div>
            <div className="stat-sub">{summary.count_paid + summary.count_pending} records</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Paid</div>
            <div className="stat-value" style={{ color: 'var(--c-success)', fontSize: 22 }}>
              ₹{summary.total_paid.toLocaleString()}
            </div>
            <div className="stat-sub">{summary.count_paid} records</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Pending</div>
            <div className="stat-value" style={{ color: 'var(--c-warning)', fontSize: 22 }}>
              ₹{summary.total_pending.toLocaleString()}
            </div>
            <div className="stat-sub">{summary.count_pending} records</div>
          </div>
        </div>
      )}

      {/* Filter */}
      <div className="filters">
        {['', 'pending', 'paid'].map(s => (
          <button
            key={s}
            className={`btn btn-sm ${filterStatus === s ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilterStatus(s)}
          >
            {s === '' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
        <span style={{ fontSize: 13, color: 'var(--c-gray-500)' }}>
          {records.length} records
        </span>
      </div>

      {/* Table */}
      {loading ? (
        <Spinner text="Loading payment records…" />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Alumni</th>
                <th>Session ID</th>
                <th>Amount (₹)</th>
                <th>Status</th>
                <th>Paid On</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {records.length === 0 && (
                <tr>
                  <td colSpan={7}>
                    <div className="empty">
                      <div className="empty-icon">◎</div>
                      No payment records found.
                    </div>
                  </td>
                </tr>
              )}
              {records.map((r, idx) => (
                <tr key={r.id}>
                  <td style={{ color: 'var(--c-gray-500)', fontSize: 12 }}>{idx + 1}</td>
                  <td style={{ fontWeight: 600 }}>{r.alumni_name}</td>
                  <td>
                    <span className="badge badge-gray">Session #{r.session_id}</span>
                  </td>
                  <td style={{ fontWeight: 700, fontSize: 15 }}>
                    ₹{Number(r.amount).toLocaleString()}
                  </td>
                  <td>
                    <StatusBadge status={r.status} type="remuneration" />
                  </td>
                  <td style={{ fontSize: 12, color: 'var(--c-gray-500)' }}>
                    {r.paid_at
                      ? new Date(r.paid_at).toLocaleDateString()
                      : '—'
                    }
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {r.status === 'pending' && (
                        <>
                          <button
                            className="btn btn-success btn-sm"
                            onClick={() => handleMarkPaid(r.id)}
                          >
                            Mark Paid
                          </button>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => { setSelected(r); setEditAmount(String(r.amount)); setEditModal(true); }}
                          >
                            Edit ₹
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(r.id)}
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Create Modal ── */}
      {createModal && (
        <Modal title="Add Payment Record" onClose={() => setCreateModal(false)}>
          {formError && <div className="alert alert-error">{formError}</div>}

          <FormGroup label="Alumni *">
            <select
              className="input select"
              value={form.alumni_id}
              onChange={e => setForm(p => ({ ...p, alumni_id: e.target.value }))}
            >
              <option value="">Select alumni</option>
              {alumniList.map(a => (
                <option key={a.id} value={a.id}>{a.name} ({a.batch})</option>
              ))}
            </select>
          </FormGroup>

          <FormGroup label="Completed Session *">
            <select
              className="input select"
              value={form.session_id}
              onChange={e => setForm(p => ({ ...p, session_id: e.target.value }))}
            >
              <option value="">Select session</option>
              {sessionList.map(s => (
                <option key={s.id} value={s.id}>
                  #{s.id} — {s.alumni_name} · {s.date} · {s.topic}
                </option>
              ))}
            </select>
            {sessionList.length === 0 && (
              <p className="form-error">No completed sessions found.</p>
            )}
          </FormGroup>

          <FormGroup label="Amount (₹) *">
            <input
              className="input"
              type="number"
              min="0"
              step="0.01"
              placeholder="e.g. 2500"
              value={form.amount}
              onChange={e => setForm(p => ({ ...p, amount: e.target.value }))}
            />
          </FormGroup>

          <button
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center' }}
            onClick={handleCreate}
            disabled={submitting}
          >
            {submitting ? 'Creating…' : 'Create Record'}
          </button>
        </Modal>
      )}

      {/* ── Edit Amount Modal ── */}
      {editModal && selected && (
        <Modal title={`Update Amount — ${selected.alumni_name}`} onClose={() => setEditModal(false)} width="360px">
          <FormGroup label="New Amount (₹)">
            <input
              className="input"
              type="number"
              min="0"
              value={editAmount}
              onChange={e => setEditAmount(e.target.value)}
              autoFocus
            />
          </FormGroup>
          <button
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center' }}
            onClick={handleUpdateAmount}
            disabled={submitting}
          >
            {submitting ? 'Saving…' : 'Update Amount'}
          </button>
        </Modal>
      )}
    </div>
  );
}