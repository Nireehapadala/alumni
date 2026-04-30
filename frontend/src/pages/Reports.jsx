// src/pages/Reports.jsx
// Session reports: leads submit post-session reports; admin can view and delete.
// Lead sees only their sessions; admin sees all.
import { useState, useEffect, useCallback } from 'react';
import { reportsAPI, sessionsAPI } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Modal, { FormGroup } from '../components/Modal';
import Spinner from '../components/Spinner';

export default function Reports() {
  const { user }  = useAuth();
  const { addToast } = useToast();

  const [reports, setReports]         = useState([]);
  const [approvedSessions, setApprovedSessions] = useState([]); // sessions available to report on
  const [loading, setLoading]         = useState(true);
  const [submitModal, setSubmitModal] = useState(false);
  const [viewModal, setViewModal]     = useState(false);
  const [selected, setSelected]       = useState(null);
  const [submitting, setSubmitting]   = useState(false);
  const [formError, setFormError]     = useState('');

  const [form, setForm] = useState({
    session_id: '', attendance_count: '', feedback: '', photos_url: '',
  });

  // ── Load ──────────────────────────────────────────────────────────────────
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await reportsAPI.list();
      setReports(res.data);
    } catch {
      addToast('Failed to load reports');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => { load(); }, [load]);

  // Lead: load approved sessions without a report yet
  useEffect(() => {
    if (user?.role === 'lead') {
      sessionsAPI.list({ status: 'approved' }).then(res => {
        // Filter out sessions that already have a report
        setApprovedSessions(res.data.filter(s => !s.has_report));
      });
    }
  }, [user]);

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    setFormError('');
    const attendance = parseInt(form.attendance_count, 10);
    if (!form.session_id) { setFormError('Please select a session'); return; }
    if (isNaN(attendance) || attendance < 0) { setFormError('Enter a valid attendance count'); return; }
    if (!form.feedback.trim()) { setFormError('Feedback is required'); return; }

    setSubmitting(true);
    try {
      await reportsAPI.submit({
        session_id:       Number(form.session_id),
        attendance_count: attendance,
        feedback:         form.feedback.trim(),
        photos_url:       form.photos_url.trim(),
      });
      addToast('Report submitted successfully. Session marked as completed.');
      setSubmitModal(false);
      setForm({ session_id: '', attendance_count: '', feedback: '', photos_url: '' });
      load();
      // Refresh approved sessions list
      sessionsAPI.list({ status: 'approved' }).then(res =>
        setApprovedSessions(res.data.filter(s => !s.has_report))
      );
    } catch (err) {
      setFormError(err.response?.data?.error || 'Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this report? The session will be reset to approved status.')) return;
    try {
      await reportsAPI.delete(id);
      addToast('Report deleted. Session reset to approved.');
      load();
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to delete');
    }
  };

  const openView = async (reportId, fallbackData) => {
    console.log('=== OPEN VIEW DEBUG ===');
    console.log('Report ID clicked:', reportId);
    console.log('Fallback data:', fallbackData);
    
    // Simple test - show alert first
    alert(`View button clicked! Report ID: ${reportId}\nAlumni: ${fallbackData.alumni_name}\nAttendance: ${fallbackData.attendance_count}`);
    
    // Set the data and try to open modal
    setSelected(fallbackData);
    setViewModal(true);
    console.log('Modal should be open now - viewModal:', true);
    console.log('Selected data:', fallbackData);
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div>
      <div className="page-top">
        <div>
          <div className="page-header">Session Reports</div>
          <div className="page-sub">
            Post-session reports with attendance, feedback and photos
          </div>
        </div>
        {user.role === 'lead' && (
          <button
            className="btn btn-primary"
            onClick={() => { setFormError(''); setSubmitModal(true); }}
          >
            + Submit Report
          </button>
        )}
      </div>

      {/* Table */}
      {loading ? (
        <Spinner text="Loading reports…" />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Alumni</th>
                <th>Session Date</th>
                <th>Topic</th>
                <th>Team Lead</th>
                <th>Attendance</th>
                <th>Submitted</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {reports.length === 0 && (
                <tr>
                  <td colSpan={8}>
                    <div className="empty">
                      <div className="empty-icon">◑</div>
                      No session reports yet.
                      {user.role === 'lead' && ' Submit a report after completing an approved session.'}
                    </div>
                  </td>
                </tr>
              )}
              {reports.map((r, idx) => (
                <tr key={r.id}>
                  <td style={{ color: 'var(--c-gray-500)', fontSize: 12 }}>{idx + 1}</td>
                  <td style={{ fontWeight: 600 }}>{r.alumni_name || '—'}</td>
                  <td style={{ fontSize: 12 }}>{r.session_date || '—'}</td>
                  <td style={{ fontSize: 12, maxWidth: 180 }}>{r.session_topic || '—'}</td>
                  <td style={{ fontSize: 12 }}>{r.team_lead_name || '—'}</td>
                  <td>
                    <span style={{
                      fontWeight: 700, fontSize: 16,
                      color: r.attendance_count > 0 ? 'var(--c-success)' : 'var(--c-gray-500)',
                    }}>
                      {r.attendance_count}
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--c-gray-500)' }}> students</span>
                  </td>
                  <td style={{ fontSize: 12 }}>
                    {new Date(r.submitted_at).toLocaleDateString()}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          console.log('=== VIEW BUTTON CLICKED ===');
                          console.log('Report ID:', r.id);
                          console.log('Report data:', r);
                          openView(r.id, r);
                        }}
                      >
                        View
                      </button>
                      {user.role === 'admin' && (
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(r.id)}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Submit Report Modal ── */}
      {submitModal && (
        <Modal title="Submit Session Report" onClose={() => setSubmitModal(false)}>
          {formError && <div className="alert alert-error">{formError}</div>}

          <FormGroup label="Session *">
            <select
              className="input select"
              value={form.session_id}
              onChange={e => setForm(p => ({ ...p, session_id: e.target.value }))}
            >
              <option value="">Select approved session</option>
              {approvedSessions.map(s => (
                <option key={s.id} value={s.id}>
                  #{s.id} — {s.alumni_name} · {s.date} · {s.topic}
                </option>
              ))}
            </select>
            {approvedSessions.length === 0 && (
              <p className="form-error">
                No approved sessions without a report. Sessions must be approved by admin first.
              </p>
            )}
          </FormGroup>

          <FormGroup label="Student Attendance Count *">
            <input
              className="input"
              type="number"
              min="0"
              placeholder="e.g. 60"
              value={form.attendance_count}
              onChange={e => setForm(p => ({ ...p, attendance_count: e.target.value }))}
            />
          </FormGroup>

          <FormGroup label="Feedback / Summary *">
            <textarea
              className="input"
              rows={4}
              placeholder="Describe how the session went, student response, key takeaways…"
              value={form.feedback}
              onChange={e => setForm(p => ({ ...p, feedback: e.target.value }))}
            />
          </FormGroup>

          <FormGroup label="Photo Links (optional)">
            <input
              className="input"
              placeholder="Comma-separated URLs or drive links"
              value={form.photos_url}
              onChange={e => setForm(p => ({ ...p, photos_url: e.target.value }))}
            />
            <p style={{ fontSize: 11, color: 'var(--c-gray-500)', marginTop: 4 }}>
              Paste Google Drive or image URLs separated by commas.
            </p>
          </FormGroup>

          <div className="alert alert-info" style={{ marginBottom: 14 }}>
            Submitting this report will automatically mark the session as <strong>Completed</strong>.
          </div>

          <button
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center' }}
            onClick={handleSubmit}
            disabled={submitting}
          >
            {submitting ? 'Submitting…' : 'Submit Report'}
          </button>
        </Modal>
      )}

      {/* ── View Report Modal ── */}
      {viewModal && selected && (
        <Modal title="Session Report Details" onClose={() => setViewModal(false)} width="520px">
          {/* Session context */}
          <div style={{
            background: 'var(--c-gray-50)', borderRadius: 8,
            padding: '12px 16px', marginBottom: 20,
          }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 13 }}>
              <div><span style={{ color: 'var(--c-gray-500)' }}>Alumni:</span> <strong>{selected.alumni_name}</strong></div>
              <div><span style={{ color: 'var(--c-gray-500)' }}>Date:</span> <strong>{selected.session_date}</strong></div>
              <div><span style={{ color: 'var(--c-gray-500)' }}>Section:</span> <strong>{selected.section}</strong></div>
              <div><span style={{ color: 'var(--c-gray-500)' }}>Mode:</span> <strong>{selected.mode}</strong></div>
              <div style={{ gridColumn: '1 / -1' }}>
                <span style={{ color: 'var(--c-gray-500)' }}>Topic:</span> <strong>{selected.session_topic}</strong>
              </div>
              <div><span style={{ color: 'var(--c-gray-500)' }}>Lead:</span> <strong>{selected.team_lead_name}</strong></div>
            </div>
          </div>

          {/* Report content */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--c-gray-500)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '.04em' }}>
              Attendance
            </div>
            <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--c-success)' }}>
              {selected.attendance_count} <span style={{ fontSize: 14, color: 'var(--c-gray-500)', fontWeight: 400 }}>students</span>
            </div>
          </div>

          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--c-gray-500)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '.04em' }}>
              Feedback / Summary
            </div>
            <div style={{
              background: 'var(--c-gray-50)', borderRadius: 7, padding: '12px 14px',
              fontSize: 13, lineHeight: 1.6, color: 'var(--c-gray-700)',
              whiteSpace: 'pre-wrap',
            }}>
              {selected.feedback || '—'}
            </div>
          </div>

          {selected.photos_url && (
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--c-gray-500)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '.04em' }}>
                Photo Links
              </div>
              <div style={{ fontSize: 13 }}>
                {selected.photos_url.split(',').map((url, i) => (
                  <div key={i} style={{ marginBottom: 4 }}>
                    <a href={url.trim()} target="_blank" rel="noreferrer"
                      style={{ color: 'var(--c-accent)' }}>
                      📷 {url.trim()}
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{ marginTop: 16, fontSize: 11, color: 'var(--c-gray-400)' }}>
            Submitted on {new Date(selected.submitted_at).toLocaleString()}
          </div>
        </Modal>
      )}
    </div>
  );
}