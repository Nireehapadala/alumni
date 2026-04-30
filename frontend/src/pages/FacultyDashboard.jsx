// src/pages/FacultyDashboard.jsx
// Faculty dashboard for creating sessions, sending invitations, and managing alumni engagement
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { sessionsAPI, sessionInvitationsAPI, registrationsAPI, feedbackAPI, alumniAPI } from '../api/client';
import Spinner from '../components/Spinner';

export default function FacultyDashboard() {
  const { user } = useAuth();
  const { addToast } = useToast();
  
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('sessions');
  
  // Data states
  const [sessions, setSessions] = useState([]);
  const [alumni, setAlumni] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  
  // Modal states
  const [showCreateSessionModal, setShowCreateSessionModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [selectedSession, setSelectedSession] = useState(null);
  const [selectedAlumni, setSelectedAlumni] = useState([]);
  
  // Form states
  const [sessionForm, setSessionForm] = useState({
    alumni_id: '',
    date: '',
    section: '',
    mode: 'online',
    topic: ''
  });
  
  const [inviteForm, setInviteForm] = useState({
    session_id: '',
    alumni_ids: []
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [sessionsRes, alumniRes, invitationsRes, registrationsRes] = await Promise.all([
        sessionsAPI.list(),
        alumniAPI.list(),
        sessionInvitationsAPI.getSentInvitations(),
        registrationsAPI.getAvailableSessions()
      ]);

      setSessions(sessionsRes.data || []);
      setAlumni(alumniRes.data || []);
      setInvitations(invitationsRes.data || []);
      setRegistrations(registrationsRes.data || []);
    } catch (error) {
      addToast('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSession = async (e) => {
    e.preventDefault();
    try {
      await sessionsAPI.create(sessionForm);
      addToast('Session created successfully');
      setShowCreateSessionModal(false);
      setSessionForm({ alumni_id: '', date: '', section: '', mode: 'online', topic: '' });
      loadData();
    } catch (error) {
      addToast(error.response?.data?.error || 'Failed to create session');
    }
  };

  const handleSendInvitations = async () => {
    try {
      if (inviteForm.alumni_ids.length === 0) {
        addToast('Please select at least one alumni');
        return;
      }

      // Send invitations to selected alumni
      for (const alumniId of inviteForm.alumni_ids) {
        await sessionInvitationsAPI.create({
          session_id: inviteForm.session_id,
          alumni_id: alumniId
        });
      }
      
      addToast(`Invitations sent to ${inviteForm.alumni_ids.length} alumni`);
      setShowInviteModal(false);
      setInviteForm({ session_id: '', alumni_ids: [] });
      setSelectedAlumni([]);
      loadData();
    } catch (error) {
      addToast(error.response?.data?.error || 'Failed to send invitations');
    }
  };

  const handleAlumniSelection = (alumniId) => {
    setSelectedAlumni(prev => 
      prev.includes(alumniId) 
        ? prev.filter(id => id !== alumniId)
        : [...prev, alumniId]
    );
    
    setInviteForm(prev => ({
      ...prev,
      alumni_ids: prev.alumni_ids.includes(alumniId)
        ? prev.alumni_ids.filter(id => id !== alumniId)
        : [...prev.alumni_ids, alumniId]
    }));
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: '#f59e0b',
      approved: '#10b981',
      rejected: '#ef4444',
      completed: '#3b82f6',
      accepted: '#10b981',
      rejected_invitation: '#ef4444'
    };
    return colors[status] || '#6b7280';
  };

  const getStatusIcon = (status) => {
    const icons = {
      pending: 'â°',
      approved: 'â',
      rejected: 'â',
      completed: 'â',
      accepted: 'â',
      rejected_invitation: 'â'
    };
    return icons[status] || 'â°';
  };

  if (loading) {
    return <Spinner />;
  }

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ marginBottom: '30px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 'bold', color: '#1f2937', marginBottom: '8px' }}>
          Faculty Dashboard
        </h1>
        <p style={{ color: '#6b7280', margin: 0 }}>
          Welcome back, {user.name}! Create sessions and manage alumni engagement.
        </p>
      </div>

      {/* Tab Navigation */}
      <div style={{ 
        display: 'flex', 
        borderBottom: '1px solid #e5e7eb', 
        marginBottom: '30px',
        gap: '2px'
      }}>
        {['sessions', 'invitations', 'alumni'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '12px 24px',
              border: 'none',
              borderBottom: activeTab === tab ? '2px solid #3b82f6' : '2px solid transparent',
              backgroundColor: activeTab === tab ? '#eff6ff' : 'transparent',
              color: activeTab === tab ? '#3b82f6' : '#6b7280',
              fontWeight: activeTab === tab ? '600' : '500',
              cursor: 'pointer',
              borderRadius: '6px 6px 0 0',
              transition: 'all 0.2s'
            }}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'sessions' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: '600', color: '#1f2937' }}>
              My Sessions
            </h2>
            <button
              onClick={() => setShowCreateSessionModal(true)}
              style={{
                padding: '8px 16px',
                backgroundColor: '#3b82f6',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: '500',
                fontSize: '14px'
              }}
            >
              Create Session
            </button>
          </div>
          
          {sessions.length === 0 ? (
            <div style={{ 
              textAlign: 'center', 
              padding: '40px', 
              backgroundColor: '#f9fafb', 
              borderRadius: '8px',
              border: '1px solid #e5e7eb'
            }}>
              <p style={{ color: '#6b7280', margin: 0 }}>No sessions created yet</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '16px' }}>
              {sessions.map((session) => (
                <div key={session.id} style={{
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  padding: '20px',
                  backgroundColor: '#ffffff',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                        <span style={{ 
                          color: getStatusColor(session.status), 
                          fontSize: '18px'
                        }}>
                          {getStatusIcon(session.status)}
                        </span>
                        <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#1f2937', margin: 0 }}>
                          {session.topic}
                        </h3>
                      </div>
                      <div style={{ display: 'flex', gap: '20px', marginBottom: '12px' }}>
                        <span style={{ color: '#6b7280', fontSize: '14px' }}>
                          <strong>Alumni:</strong> {session.alumni_name}
                        </span>
                        <span style={{ color: '#6b7280', fontSize: '14px' }}>
                          <strong>Date:</strong> {new Date(session.date).toLocaleDateString()}
                        </span>
                        <span style={{ color: '#6b7280', fontSize: '14px' }}>
                          <strong>Section:</strong> {session.section}
                        </span>
                        <span style={{ color: '#6b7280', fontSize: '14px' }}>
                          <strong>Mode:</strong> {session.mode}
                        </span>
                        <span style={{ 
                          color: getStatusColor(session.status), 
                          fontSize: '14px',
                          fontWeight: '500'
                        }}>
                          <strong>Status:</strong> {session.status}
                        </span>
                      </div>
                      <p style={{ color: '#4b5563', fontSize: '14px', marginBottom: '12px' }}>
                        Created on {new Date(session.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {session.status === 'pending' && (
                        <button
                          onClick={() => {
                            setSelectedSession(session);
                            setShowInviteModal(true);
                          }}
                          style={{
                            padding: '8px 16px',
                            backgroundColor: '#10b981',
                            color: 'white',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontWeight: '500',
                            fontSize: '14px'
                          }}
                        >
                          Send Invitations
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'invitations' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: '600', color: '#1f2937' }}>
              Sent Invitations
            </h2>
            <span style={{ color: '#6b7280', fontSize: '14px' }}>
              {invitations.length} invitations sent
            </span>
          </div>
          
          {invitations.length === 0 ? (
            <div style={{ 
              textAlign: 'center', 
              padding: '40px', 
              backgroundColor: '#f9fafb', 
              borderRadius: '8px',
              border: '1px solid #e5e7eb'
            }}>
              <p style={{ color: '#6b7280', margin: 0 }}>No invitations sent yet</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '16px' }}>
              {invitations.map((invitation) => (
                <div key={invitation.id} style={{
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  padding: '20px',
                  backgroundColor: '#ffffff',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                        <span style={{ 
                          color: getStatusColor(invitation.status), 
                          fontSize: '18px'
                        }}>
                          {getStatusIcon(invitation.status)}
                        </span>
                        <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#1f2937', margin: 0 }}>
                          {invitation.session_topic}
                        </h3>
                      </div>
                      <div style={{ display: 'flex', gap: '20px', marginBottom: '12px' }}>
                        <span style={{ color: '#6b7280', fontSize: '14px' }}>
                          <strong>Alumni:</strong> {invitation.alumni_name}
                        </span>
                        <span style={{ color: '#6b7280', fontSize: '14px' }}>
                          <strong>Date:</strong> {new Date(invitation.session_date).toLocaleDateString()}
                        </span>
                        <span style={{ 
                          color: getStatusColor(invitation.status), 
                          fontSize: '14px',
                          fontWeight: '500'
                        }}>
                          <strong>Status:</strong> {invitation.status}
                        </span>
                      </div>
                      <p style={{ color: '#4b5563', fontSize: '14px', marginBottom: '8px' }}>
                        Sent on {new Date(invitation.created_at).toLocaleDateString()}
                      </p>
                      {invitation.response_message && (
                        <p style={{ color: '#059669', fontSize: '14px', fontStyle: 'italic' }}>
                          <strong>Response:</strong> {invitation.response_message}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'alumni' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: '600', color: '#1f2937' }}>
              Available Alumni
            </h2>
            <span style={{ color: '#6b7280', fontSize: '14px' }}>
              {alumni.length} alumni in database
            </span>
          </div>
          
          {alumni.length === 0 ? (
            <div style={{ 
              textAlign: 'center', 
              padding: '40px', 
              backgroundColor: '#f9fafb', 
              borderRadius: '8px',
              border: '1px solid #e5e7eb'
            }}>
              <p style={{ color: '#6b7280', margin: 0 }}>No alumni available</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '16px' }}>
              {alumni.map((alumni) => (
                <div key={alumni.id} style={{
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  padding: '20px',
                  backgroundColor: '#ffffff',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#1f2937', marginBottom: '8px' }}>
                        {alumni.name}
                      </h3>
                      <div style={{ display: 'flex', gap: '20px', marginBottom: '8px' }}>
                        <span style={{ color: '#6b7280', fontSize: '14px' }}>
                          <strong>Batch:</strong> {alumni.batch}
                        </span>
                        <span style={{ color: '#6b7280', fontSize: '14px' }}>
                          <strong>Company:</strong> {alumni.company}
                        </span>
                        <span style={{ color: '#6b7280', fontSize: '14px' }}>
                          <strong>Role:</strong> {alumni.job_role}
                        </span>
                      </div>
                      <p style={{ color: '#4b5563', fontSize: '14px', margin: 0 }}>
                        {alumni.email}
                      </p>
                    </div>
                    <div style={{ 
                      padding: '6px 12px',
                      borderRadius: '4px',
                      backgroundColor: getStatusColor(alumni.status) + '20',
                      color: getStatusColor(alumni.status),
                      fontSize: '12px',
                      fontWeight: '500'
                    }}>
                      {alumni.status}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create Session Modal */}
      {showCreateSessionModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '8px',
            padding: '24px',
            width: '500px',
            maxWidth: '90%'
          }}>
            <h3 style={{ fontSize: '20px', fontWeight: '600', marginBottom: '20px' }}>
              Create New Session
            </h3>
            
            <form onSubmit={handleCreateSession}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500', color: '#374151' }}>
                  Alumni
                </label>
                <select
                  value={sessionForm.alumni_id}
                  onChange={(e) => setSessionForm({...sessionForm, alumni_id: e.target.value})}
                  required
                  style={{
                    width: '100%',
                    padding: '8px',
                    border: '1px solid #d1d5db',
                    borderRadius: '4px',
                    fontSize: '14px'
                  }}
                >
                  <option value="">Select an alumni</option>
                  {alumni.map((alumni) => (
                    <option key={alumni.id} value={alumni.id}>
                      {alumni.name} - {alumni.company}
                    </option>
                  ))}
                </select>
              </div>
              
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500', color: '#374151' }}>
                  Topic
                </label>
                <input
                  type="text"
                  value={sessionForm.topic}
                  onChange={(e) => setSessionForm({...sessionForm, topic: e.target.value})}
                  required
                  placeholder="Session topic"
                  style={{
                    width: '100%',
                    padding: '8px',
                    border: '1px solid #d1d5db',
                    borderRadius: '4px',
                    fontSize: '14px'
                  }}
                />
              </div>
              
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500', color: '#374151' }}>
                  Date
                </label>
                <input
                  type="date"
                  value={sessionForm.date}
                  onChange={(e) => setSessionForm({...sessionForm, date: e.target.value})}
                  required
                  style={{
                    width: '100%',
                    padding: '8px',
                    border: '1px solid #d1d5db',
                    borderRadius: '4px',
                    fontSize: '14px'
                  }}
                />
              </div>
              
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500', color: '#374151' }}>
                  Section
                </label>
                <input
                  type="text"
                  value={sessionForm.section}
                  onChange={(e) => setSessionForm({...sessionForm, section: e.target.value})}
                  required
                  placeholder="e.g., CSE-A"
                  style={{
                    width: '100%',
                    padding: '8px',
                    border: '1px solid #d1d5db',
                    borderRadius: '4px',
                    fontSize: '14px'
                  }}
                />
              </div>
              
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500', color: '#374151' }}>
                  Mode
                </label>
                <select
                  value={sessionForm.mode}
                  onChange={(e) => setSessionForm({...sessionForm, mode: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '8px',
                    border: '1px solid #d1d5db',
                    borderRadius: '4px',
                    fontSize: '14px'
                  }}
                >
                  <option value="online">Online</option>
                  <option value="offline">Offline</option>
                </select>
              </div>
              
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateSessionModal(false);
                    setSessionForm({ alumni_id: '', date: '', section: '', mode: 'online', topic: '' });
                  }}
                  style={{
                    padding: '8px 16px',
                    border: '1px solid #d1d5db',
                    borderRadius: '4px',
                    backgroundColor: 'white',
                    cursor: 'pointer',
                    fontSize: '14px'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '8px 16px',
                    border: 'none',
                    borderRadius: '4px',
                    backgroundColor: '#3b82f6',
                    color: 'white',
                    cursor: 'pointer',
                    fontSize: '14px'
                  }}
                >
                  Create Session
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Send Invitations Modal */}
      {showInviteModal && selectedSession && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '8px',
            padding: '24px',
            width: '600px',
            maxWidth: '90%'
          }}>
            <h3 style={{ fontSize: '20px', fontWeight: '600', marginBottom: '20px' }}>
              Send Session Invitations
            </h3>
            
            <div style={{ marginBottom: '16px' }}>
              <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '12px' }}>
                <strong>Session:</strong> {selectedSession.topic}
              </p>
              <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '16px' }}>
                Select alumni to invite:
              </p>
              
              <div style={{ maxHeight: '300px', overflowY: 'auto', border: '1px solid #e5e7eb', borderRadius: '6px', padding: '12px' }}>
                {alumni.map((alumni) => (
                  <div key={alumni.id} style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    padding: '8px',
                    borderRadius: '4px',
                    backgroundColor: selectedAlumni.includes(alumni.id) ? '#eff6ff' : 'transparent',
                    cursor: 'pointer',
                    marginBottom: '4px'
                  }} onClick={() => handleAlumniSelection(alumni.id)}>
                    <input
                      type="checkbox"
                      checked={selectedAlumni.includes(alumni.id)}
                      onChange={() => handleAlumniSelection(alumni.id)}
                      style={{ marginRight: '12px' }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: '500', color: '#1f2937' }}>{alumni.name}</div>
                      <div style={{ fontSize: '12px', color: '#6b7280' }}>
                        {alumni.company} - {alumni.job_role}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => {
                  setShowInviteModal(false);
                  setSelectedSession(null);
                  setSelectedAlumni([]);
                  setInviteForm({ session_id: '', alumni_ids: [] });
                }}
                style={{
                  padding: '8px 16px',
                  border: '1px solid #d1d5db',
                  borderRadius: '4px',
                  backgroundColor: 'white',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setInviteForm({ session_id: selectedSession.id, alumni_ids: selectedAlumni });
                  handleSendInvitations();
                }}
                style={{
                  padding: '8px 16px',
                  border: 'none',
                  borderRadius: '4px',
                  backgroundColor: '#3b82f6',
                  color: 'white',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                Send Invitations
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
