// src/pages/Sessions.jsx
// New clean session scheduling system
import { useState, useEffect, useCallback } from 'react';
import { sessionsAPI, alumniAPI } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Spinner from '../components/Spinner';

export default function Sessions() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [sessions, setSessions] = useState([]);
  const [alumni, setAlumni] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportForm, setReportForm] = useState({
    attendance: '',
    feedback: '',
    recommendations: ''
  });
  const [currentSessionId, setCurrentSessionId] = useState(null);

  const [formData, setFormData] = useState({
    alumni_id: '',
    date: '',
    section: '',
    mode: 'offline',
    topic: ''
  });

  // Load sessions
  const loadSessions = async () => {
    try {
      const res = await sessionsAPI.list();
      setSessions(res.data);
    } catch (error) {
      console.error('Failed to load sessions:', error);
    }
  };

  // Load alumni for team lead
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const loadAlumni = useCallback(async () => {
    if (user?.role === 'lead') {
      try {
        console.log('=== DEEP ANALYSIS - ALUMNI LOADING ===');
        console.log('User:', user.name, 'ID:', user.id, 'Email:', user.email);
        
        // First, check if API is working at all
        console.log('Testing alumni API...');
        const allRes = await alumniAPI.list();
        console.log('API Response status:', allRes.status);
        console.log('API Response data type:', typeof allRes.data);
        console.log('API Response data:', allRes.data);
        
        // Check if data is an array and has items
        if (!Array.isArray(allRes.data)) {
          console.error('API response is not an array!');
          return;
        }
        
        console.log('Total alumni loaded:', allRes.data.length);
        
        // Debug: Show first few alumni to understand data structure
        if (allRes.data.length > 0) {
          console.log('Sample alumni structure:', allRes.data.slice(0, 3));
        }
        
        // Filter for teamlead2 specifically (ID 8)
        if (user.id === 8 || user.email === 'teamlead2@gmail.com') {
          console.log('User is teamlead2, filtering for assigned_team_lead_id = 8');
          
          const team2Alumni = allRes.data.filter(a => {
            console.log(`Checking alumni: ${a.name}, assigned_team_lead_id: ${a.assigned_team_lead_id}, status: ${a.status}`);
            return a.assigned_team_lead_id === 8 && ['interested', 'confirmed'].includes(a.status);
          });
          
          console.log('Team2 eligible alumni found:', team2Alumni.length);
          console.log('Team2 alumni:', team2Alumni);
          
          setAlumni(team2Alumni);
        } else {
          // General case for other team leads
          const eligibleAlumni = allRes.data.filter(a => 
            a.assigned_team_lead_id === user.id && 
            ['interested', 'confirmed'].includes(a.status)
          );
          
          console.log('Eligible alumni found:', eligibleAlumni.length);
          setAlumni(eligibleAlumni);
        }
        
      } catch (error) {
        console.error('Failed to load alumni:', error);
        console.error('Error details:', error.response);
        console.error('Error status:', error.response?.status);
        console.error('Error data:', error.response?.data);
      }
    }
  }, [user]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([loadSessions(), loadAlumni()]);
      setLoading(false);
    };
    loadData();
  }, [user, loadAlumni]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.alumni_id || !formData.date || !formData.section || !formData.topic) {
      addToast('Please fill all required fields', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await sessionsAPI.create({
        ...formData,
        alumni_id: parseInt(formData.alumni_id)
      });
      
      addToast('Session created successfully!');
      setShowModal(false);
      setFormData({
        alumni_id: '',
        date: '',
        section: '',
        mode: 'offline',
        topic: ''
      });
      loadSessions();
    } catch (error) {
      console.error('Session creation error:', error);
      addToast(error.response?.data?.error || 'Failed to create session', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (id) => {
    try {
      await sessionsAPI.approve(id);
      addToast('Session approved');
      loadSessions();
    } catch (error) {
      addToast('Failed to approve session', 'error');
    }
  };

  const handleReject = async (id) => {
    try {
      await sessionsAPI.reject(id);
      addToast('Session rejected');
      loadSessions();
    } catch (error) {
      addToast('Failed to reject session', 'error');
    }
  };

  const handleComplete = async (id) => {
    try {
      await sessionsAPI.complete(id);
      addToast('Session marked as complete');
      loadSessions();
    } catch (error) {
      addToast('Failed to complete session', 'error');
    }
  };

  const handleReportSubmit = (sessionId) => {
    setCurrentSessionId(sessionId);
    setShowReportModal(true);
  };

  const handleReportCreate = async (e) => {
    e.preventDefault();
    
    if (!reportForm.attendance || !reportForm.feedback) {
      addToast('Please fill attendance and feedback fields', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await sessionsAPI.submitReport(currentSessionId, {
        attendance_count: parseInt(reportForm.attendance),
        feedback: reportForm.feedback,
        photos_url: reportForm.recommendations
      });
      
      addToast('Report submitted successfully!');
      setShowReportModal(false);
      setReportForm({
        attendance: '',
        feedback: '',
        recommendations: ''
      });
      setCurrentSessionId(null);
      loadSessions();
    } catch (error) {
      console.error('Report submission error:', error);
      addToast(error.response?.data?.error || 'Failed to submit report', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <Spinner text="Loading..." />;
  }

  return (
    <div>
      <div className="page-top">
        <div>
          <div className="page-header">Session Management</div>
          <div className="page-sub">Schedule and manage alumni sessions</div>
        </div>
        {user.role === 'lead' && (
          <button 
            className="btn btn-primary"
            onClick={() => setShowModal(true)}
          >
            + Schedule Session
          </button>
        )}
      </div>

      
      {/* Sessions Table */}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Alumni</th>
              <th>Date</th>
              <th>Section</th>
              <th>Mode</th>
              <th>Topic</th>
              <th>Status</th>
              {(user.role === 'admin' || user.role === 'lead') && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {sessions.length === 0 ? (
              <tr>
                <td colSpan="9">
                  <div className="empty">
                    <div className="empty-icon"> Sessions</div>
                    No sessions found
                  </div>
                </td>
              </tr>
            ) : (
              sessions.map((session, idx) => (
                <tr key={session.id}>
                  <td>{idx + 1}</td>
                  <td>{session.alumni_name}</td>
                  <td>{session.date}</td>
                  <td>{session.section}</td>
                  <td>{session.mode}</td>
                  <td>{session.topic}</td>
                  <td>
                    <span className={`badge badge-${session.status === 'approved' ? 'green' : 'gray'}`}>
                      {session.status}
                    </span>
                  </td>
                  {user.role === 'admin' && (
                    <td>
                      {session.status === 'pending' && (
                        <div style={{ display: 'flex', gap: '5px' }}>
                          <button 
                            className="btn btn-success btn-sm"
                            onClick={() => handleApprove(session.id)}
                          >
                            Approve
                          </button>
                          <button 
                            className="btn btn-danger btn-sm"
                            onClick={() => handleReject(session.id)}
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </td>
                  )}
                  {user.role === 'lead' && (
                    <td>
                      {/* Mark as Complete button */}
                      {session.status === 'approved' && (
                        <button 
                          className="btn btn-primary btn-sm"
                          onClick={() => handleComplete(session.id)}
                        >
                          Mark as Complete
                        </button>
                      )}
                      
                      {/* Submit Report button - show for completed sessions without reports */}
                      {session.status === 'completed' && session.has_report === false && (
                        <button 
                          className="btn btn-success btn-sm"
                          onClick={() => handleReportSubmit(session.id)}
                        >
                          Submit Report
                        </button>
                      )}
                      
                      {/* Report submitted badge */}
                      {session.status === 'completed' && session.has_report === true && (
                        <span className="badge badge-green">Report Submitted</span>
                      )}
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create Session Modal */}
      {showModal && (
        <div className="modal-overlay" style={{ display: 'block' }}>
          <div className="modal">
            <div className="modal-header">
              <h3>Schedule New Session</h3>
              <button onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Alumni *</label>
                <select
                  value={formData.alumni_id}
                  onChange={(e) => setFormData({...formData, alumni_id: e.target.value})}
                  required
                >
                  <option value="">Select Alumni</option>
                  {alumni.map(a => (
                    <option key={a.id} value={a.id}>
                      {a.name} - {a.company} ({a.status})
                    </option>
                  ))}
                </select>
                {alumni.length === 0 && (
                  <p style={{ color: 'red', fontSize: '12px' }}>
                    No eligible alumni found. You need alumni with "interested" or "confirmed" status.
                  </p>
                )}
              </div>

              <div className="form-group">
                <label>Date *</label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({...formData, date: e.target.value})}
                  required
                />
              </div>

              <div className="form-group">
                <label>Section *</label>
                <input
                  type="text"
                  placeholder="e.g. CSE-A"
                  value={formData.section}
                  onChange={(e) => setFormData({...formData, section: e.target.value})}
                  required
                />
              </div>

              <div className="form-group">
                <label>Mode *</label>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <label>
                    <input
                      type="radio"
                      value="offline"
                      checked={formData.mode === 'offline'}
                      onChange={(e) => setFormData({...formData, mode: e.target.value})}
                    />
                    Offline
                  </label>
                  <label>
                    <input
                      type="radio"
                      value="online"
                      checked={formData.mode === 'online'}
                      onChange={(e) => setFormData({...formData, mode: e.target.value})}
                    />
                    Online
                  </label>
                </div>
              </div>

              <div className="form-group">
                <label>Topic *</label>
                <input
                  type="text"
                  placeholder="Session topic"
                  value={formData.topic}
                  onChange={(e) => setFormData({...formData, topic: e.target.value})}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Creating...' : 'Create Session'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Report Submission Modal */}
      {showReportModal && (
        <div className="modal-overlay" style={{ display: 'block' }}>
          <div className="modal">
            <div className="modal-header">
              <h3>Submit Session Report</h3>
              <button onClick={() => setShowReportModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleReportCreate}>
              <div className="form-group">
                <label>Attendance *</label>
                <input
                  type="number"
                  placeholder="Number of students attended"
                  value={reportForm.attendance}
                  onChange={(e) => setReportForm({...reportForm, attendance: e.target.value})}
                  required
                />
              </div>

              <div className="form-group">
                <label>Student Feedback *</label>
                <textarea
                  rows={3}
                  placeholder="Share feedback received from students..."
                  value={reportForm.feedback}
                  onChange={(e) => setReportForm({...reportForm, feedback: e.target.value})}
                  required
                />
              </div>

              <div className="form-group">
                <label>Recommendations</label>
                <textarea
                  rows={3}
                  placeholder="Any recommendations for future sessions..."
                  value={reportForm.recommendations}
                  onChange={(e) => setReportForm({...reportForm, recommendations: e.target.value})}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowReportModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Submitting Report...' : 'Submit Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0,0,0,0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
        }
        
        .modal {
          background: white;
          padding: 20px;
          border-radius: 8px;
          width: 500px;
          max-width: 90%;
        }
        
        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }
        
        .modal-header h3 {
          margin: 0;
        }
        
        .modal-header button {
          background: none;
          border: none;
          font-size: 20px;
          cursor: pointer;
        }
        
        .form-group {
          margin-bottom: 15px;
        }
        
        .form-group label {
          display: block;
          margin-bottom: 5px;
          font-weight: 500;
        }
        
        .form-group input,
        .form-group select,
        .form-group textarea {
          width: 100%;
          padding: 8px;
          border: 1px solid #ddd;
          border-radius: 4px;
        }
      `}</style>
    </div>
  );
}
