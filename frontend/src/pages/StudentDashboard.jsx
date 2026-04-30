// src/pages/StudentDashboard.jsx
// Student dashboard for viewing sessions, registering, mentorship requests, and feedback
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { sessionsAPI, registrationsAPI, mentorshipAPI, feedbackAPI } from '../api/client';
import Spinner from '../components/Spinner';

export default function StudentDashboard() {
  const { user } = useAuth();
  const { addToast } = useToast();
  
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('sessions');
  
  // Data states
  const [availableSessions, setAvailableSessions] = useState([]);
  const [myRegistrations, setMyRegistrations] = useState([]);
  const [mentorshipRequests, setMentorshipRequests] = useState([]);
  const [availableAlumni, setAvailableAlumni] = useState([]);
  const [myFeedback, setMyFeedback] = useState([]);
  
  // Modal states
  const [showMentorshipModal, setShowMentorshipModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [selectedSession, setSelectedSession] = useState(null);
  const [selectedAlumni, setSelectedAlumni] = useState(null);
  
  // Form states
  const [mentorshipForm, setMentorshipForm] = useState({
    alumni_id: '',
    topic: '',
    message: '',
    preferred_mode: 'online'
  });
  
  const [feedbackForm, setFeedbackForm] = useState({
    rating: 5,
    comments: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [sessionsRes, registrationsRes, mentorshipRes, alumniRes, feedbackRes] = await Promise.all([
        registrationsAPI.getAvailableSessions(),
        registrationsAPI.getMyRegistrations(),
        mentorshipAPI.getMyRequests(),
        mentorshipAPI.getAvailableAlumni(),
        feedbackAPI.getMyFeedback()
      ]);

      setAvailableSessions(sessionsRes.data || []);
      setMyRegistrations(registrationsRes.data || []);
      setMentorshipRequests(mentorshipRes.data || []);
      setAvailableAlumni(alumniRes.data || []);
      setMyFeedback(feedbackRes.data || []);
    } catch (error) {
      addToast('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterForSession = async (sessionId) => {
    try {
      await registrationsAPI.register({ session_id: sessionId });
      addToast('Successfully registered for session');
      loadData();
    } catch (error) {
      addToast(error.response?.data?.error || 'Failed to register');
    }
  };

  const handleCancelRegistration = async (registrationId) => {
    try {
      await registrationsAPI.cancel(registrationId);
      addToast('Registration cancelled');
      loadData();
    } catch (error) {
      addToast(error.response?.data?.error || 'Failed to cancel registration');
    }
  };

  const handleMentorshipRequest = async (e) => {
    e.preventDefault();
    try {
      await mentorshipAPI.createRequest(mentorshipForm);
      addToast('Mentorship request sent successfully');
      setShowMentorshipModal(false);
      setMentorshipForm({ alumni_id: '', topic: '', message: '', preferred_mode: 'online' });
      loadData();
    } catch (error) {
      addToast(error.response?.data?.error || 'Failed to send request');
    }
  };

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    try {
      if (selectedSession) {
        await feedbackAPI.submitSessionFeedback({
          session_id: selectedSession.id,
          rating: feedbackForm.rating,
          comments: feedbackForm.comments
        });
      }
      addToast('Feedback submitted successfully');
      setShowFeedbackModal(false);
      setFeedbackForm({ rating: 5, comments: '' });
      setSelectedSession(null);
      loadData();
    } catch (error) {
      addToast(error.response?.data?.error || 'Failed to submit feedback');
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: '#f59e0b',
      accepted: '#10b981',
      rejected: '#ef4444',
      completed: '#3b82f6',
      registered: '#8b5cf6',
      attended: '#06b6d4',
      cancelled: '#6b7280'
    };
    return colors[status] || '#6b7280';
  };

  if (loading) {
    return <Spinner />;
  }

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ marginBottom: '30px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 'bold', color: '#1f2937', marginBottom: '8px' }}>
          Student Dashboard
        </h1>
        <p style={{ color: '#6b7280', margin: 0 }}>
          Welcome back, {user.name}! Manage your sessions and mentorship requests.
        </p>
      </div>

      {/* Tab Navigation */}
      <div style={{ 
        display: 'flex', 
        borderBottom: '1px solid #e5e7eb', 
        marginBottom: '30px',
        gap: '2px'
      }}>
        {['sessions', 'registrations', 'mentorship', 'feedback'].map((tab) => (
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
              Available Sessions
            </h2>
            <span style={{ color: '#6b7280', fontSize: '14px' }}>
              {availableSessions.length} sessions available
            </span>
          </div>
          
          {availableSessions.length === 0 ? (
            <div style={{ 
              textAlign: 'center', 
              padding: '40px', 
              backgroundColor: '#f9fafb', 
              borderRadius: '8px',
              border: '1px solid #e5e7eb'
            }}>
              <p style={{ color: '#6b7280', margin: 0 }}>No sessions available at the moment</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '16px' }}>
              {availableSessions.map((session) => (
                <div key={session.id} style={{
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  padding: '20px',
                  backgroundColor: '#ffffff',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#1f2937', marginBottom: '8px' }}>
                        {session.topic}
                      </h3>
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
                      </div>
                      <p style={{ color: '#4b5563', fontSize: '14px', lineHeight: '1.5', marginBottom: '12px' }}>
                        {session.registration_count || 0} students registered
                      </p>
                    </div>
                    <button
                      onClick={() => handleRegisterForSession(session.id)}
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
                      Register
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'registrations' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: '600', color: '#1f2937' }}>
              My Session Registrations
            </h2>
            <span style={{ color: '#6b7280', fontSize: '14px' }}>
              {myRegistrations.length} registrations
            </span>
          </div>
          
          {myRegistrations.length === 0 ? (
            <div style={{ 
              textAlign: 'center', 
              padding: '40px', 
              backgroundColor: '#f9fafb', 
              borderRadius: '8px',
              border: '1px solid #e5e7eb'
            }}>
              <p style={{ color: '#6b7280', margin: 0 }}>You haven't registered for any sessions yet</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '16px' }}>
              {myRegistrations.map((registration) => (
                <div key={registration.id} style={{
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  padding: '20px',
                  backgroundColor: '#ffffff',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#1f2937', marginBottom: '8px' }}>
                        {registration.session_topic}
                      </h3>
                      <div style={{ display: 'flex', gap: '20px', marginBottom: '12px' }}>
                        <span style={{ color: '#6b7280', fontSize: '14px' }}>
                          <strong>Alumni:</strong> {registration.alumni_name}
                        </span>
                        <span style={{ color: '#6b7280', fontSize: '14px' }}>
                          <strong>Date:</strong> {new Date(registration.session_date).toLocaleDateString()}
                        </span>
                        <span style={{ 
                          color: getStatusColor(registration.status), 
                          fontSize: '14px',
                          fontWeight: '500'
                        }}>
                          <strong>Status:</strong> {registration.status}
                        </span>
                      </div>
                      <p style={{ color: '#4b5563', fontSize: '14px', marginBottom: '12px' }}>
                        Registered on {new Date(registration.registered_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {registration.status === 'registered' && (
                        <button
                          onClick={() => handleCancelRegistration(registration.id)}
                          style={{
                            padding: '8px 16px',
                            backgroundColor: '#ef4444',
                            color: 'white',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontWeight: '500',
                            fontSize: '14px'
                          }}
                        >
                          Cancel
                        </button>
                      )}
                      {registration.status === 'attended' && (
                        <button
                          onClick={() => {
                            setSelectedSession(registration);
                            setShowFeedbackModal(true);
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
                          Give Feedback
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

      {activeTab === 'mentorship' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: '600', color: '#1f2937' }}>
              Mentorship Requests
            </h2>
            <button
              onClick={() => setShowMentorshipModal(true)}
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
              New Request
            </button>
          </div>
          
          {mentorshipRequests.length === 0 ? (
            <div style={{ 
              textAlign: 'center', 
              padding: '40px', 
              backgroundColor: '#f9fafb', 
              borderRadius: '8px',
              border: '1px solid #e5e7eb'
            }}>
              <p style={{ color: '#6b7280', margin: 0 }}>No mentorship requests yet</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '16px' }}>
              {mentorshipRequests.map((request) => (
                <div key={request.id} style={{
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  padding: '20px',
                  backgroundColor: '#ffffff',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#1f2937', marginBottom: '8px' }}>
                        {request.topic}
                      </h3>
                      <div style={{ display: 'flex', gap: '20px', marginBottom: '12px' }}>
                        <span style={{ color: '#6b7280', fontSize: '14px' }}>
                          <strong>Alumni:</strong> {request.alumni_name}
                        </span>
                        <span style={{ 
                          color: getStatusColor(request.status), 
                          fontSize: '14px',
                          fontWeight: '500'
                        }}>
                          <strong>Status:</strong> {request.status}
                        </span>
                        {request.scheduled_date && (
                          <span style={{ color: '#6b7280', fontSize: '14px' }}>
                            <strong>Scheduled:</strong> {new Date(request.scheduled_date).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                      <p style={{ color: '#4b5563', fontSize: '14px', marginBottom: '8px' }}>
                        {request.message}
                      </p>
                      {request.response_message && (
                        <p style={{ color: '#059669', fontSize: '14px', fontStyle: 'italic' }}>
                          <strong>Response:</strong> {request.response_message}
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

      {activeTab === 'feedback' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: '600', color: '#1f2937' }}>
              My Feedback
            </h2>
            <span style={{ color: '#6b7280', fontSize: '14px' }}>
              {myFeedback.length} feedback submissions
            </span>
          </div>
          
          {myFeedback.length === 0 ? (
            <div style={{ 
              textAlign: 'center', 
              padding: '40px', 
              backgroundColor: '#f9fafb', 
              borderRadius: '8px',
              border: '1px solid #e5e7eb'
            }}>
              <p style={{ color: '#6b7280', margin: 0 }}>No feedback submitted yet</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '16px' }}>
              {myFeedback.map((feedback) => (
                <div key={feedback.id} style={{
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  padding: '20px',
                  backgroundColor: '#ffffff',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#1f2937', marginBottom: '8px' }}>
                        {feedback.feedback_type === 'session' ? 'Session Feedback' : 'Mentorship Feedback'}
                      </h3>
                      <div style={{ display: 'flex', gap: '20px', marginBottom: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <span style={{ color: '#6b7280', fontSize: '14px' }}>Rating:</span>
                          {[...Array(5)].map((_, i) => (
                            <span key={i} style={{ color: i < feedback.rating ? '#fbbf24' : '#d1d5db' }}>
                              {'\u2605'}
                            </span>
                          ))}
                        </div>
                        <span style={{ color: '#6b7280', fontSize: '14px' }}>
                          {new Date(feedback.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      {feedback.comments && (
                        <p style={{ color: '#4b5563', fontSize: '14px', margin: 0 }}>
                          {feedback.comments}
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

      {/* Mentorship Request Modal */}
      {showMentorshipModal && (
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
              Request Mentorship
            </h3>
            
            <form onSubmit={handleMentorshipRequest}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500', color: '#374151' }}>
                  Alumni
                </label>
                <select
                  value={mentorshipForm.alumni_id}
                  onChange={(e) => setMentorshipForm({...mentorshipForm, alumni_id: e.target.value})}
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
                  {availableAlumni.map((alumni) => (
                    <option key={alumni.id} value={alumni.id}>
                      {alumni.name} - {alumni.company} ({alumni.job_role})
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
                  value={mentorshipForm.topic}
                  onChange={(e) => setMentorshipForm({...mentorshipForm, topic: e.target.value})}
                  required
                  placeholder="What would you like to discuss?"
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
                  Message
                </label>
                <textarea
                  value={mentorshipForm.message}
                  onChange={(e) => setMentorshipForm({...mentorshipForm, message: e.target.value})}
                  required
                  placeholder="Describe what you'd like to learn or discuss..."
                  rows={4}
                  style={{
                    width: '100%',
                    padding: '8px',
                    border: '1px solid #d1d5db',
                    borderRadius: '4px',
                    fontSize: '14px',
                    resize: 'vertical'
                  }}
                />
              </div>
              
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500', color: '#374151' }}>
                  Preferred Mode
                </label>
                <select
                  value={mentorshipForm.preferred_mode}
                  onChange={(e) => setMentorshipForm({...mentorshipForm, preferred_mode: e.target.value})}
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
                  onClick={() => setShowMentorshipModal(false)}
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
                  Send Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Feedback Modal */}
      {showFeedbackModal && selectedSession && (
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
              Session Feedback
            </h3>
            
            <form onSubmit={handleSubmitFeedback}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500', color: '#374151' }}>
                  Session: {selectedSession.session_topic}
                </label>
              </div>
              
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', color: '#374151' }}>
                  Rating
                </label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <button
                      key={rating}
                      type="button"
                      onClick={() => setFeedbackForm({...feedbackForm, rating})}
                      style={{
                        fontSize: '24px',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: rating <= feedbackForm.rating ? '#fbbf24' : '#d1d5db'
                      }}
                    >
                      {'\u2605'}
                    </button>
                  ))}
                </div>
              </div>
              
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500', color: '#374151' }}>
                  Comments (optional)
                </label>
                <textarea
                  value={feedbackForm.comments}
                  onChange={(e) => setFeedbackForm({...feedbackForm, comments: e.target.value})}
                  placeholder="Share your thoughts about the session..."
                  rows={4}
                  style={{
                    width: '100%',
                    padding: '8px',
                    border: '1px solid #d1d5db',
                    borderRadius: '4px',
                    fontSize: '14px',
                    resize: 'vertical'
                  }}
                />
              </div>
              
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => {
                    setShowFeedbackModal(false);
                    setSelectedSession(null);
                    setFeedbackForm({ rating: 5, comments: '' });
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
                  Submit Feedback
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
