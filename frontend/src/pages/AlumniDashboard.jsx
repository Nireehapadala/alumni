// src/pages/AlumniDashboard.jsx
// Alumni dashboard for managing session invitations, mentorship requests, and availability
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { sessionInvitationsAPI, mentorshipAPI, feedbackAPI, verificationAPI } from '../api/client';
import Spinner from '../components/Spinner';

export default function AlumniDashboard() {
  const { user } = useAuth();
  const { addToast } = useToast();
  
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('invitations');
  
  // Data states
  const [invitations, setInvitations] = useState([]);
  const [mentorshipRequests, setMentorshipRequests] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [verificationStatus, setVerificationStatus] = useState(null);
  
  // Modal states
  const [showResponseModal, setShowResponseModal] = useState(false);
  const [selectedInvitation, setSelectedInvitation] = useState(null);
  const [selectedMentorshipRequest, setSelectedMentorshipRequest] = useState(null);
  
  // Form states
  const [responseForm, setResponseForm] = useState({
    status: 'accepted',
    response_message: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [invitationsRes, mentorshipRes, feedbackRes, verificationRes] = await Promise.all([
        sessionInvitationsAPI.getMyInvitations(),
        mentorshipAPI.getReceivedRequests(),
        feedbackAPI.getMyFeedback(),
        verificationAPI.getStatus('current') // This would need to be adjusted for alumni
      ]);

      setInvitations(invitationsRes.data || []);
      setMentorshipRequests(mentorshipRes.data || []);
      setFeedback(feedbackRes.data || []);
      setVerificationStatus(verificationRes.data || null);
    } catch (error) {
      addToast('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleInvitationResponse = async (invitationId) => {
    try {
      await sessionInvitationsAPI.respond(invitationId, responseForm);
      addToast(`Invitation ${responseForm.status} successfully`);
      setShowResponseModal(false);
      setSelectedInvitation(null);
      setResponseForm({ status: 'accepted', response_message: '' });
      loadData();
    } catch (error) {
      addToast(error.response?.data?.error || 'Failed to respond to invitation');
    }
  };

  const handleMentorshipResponse = async (requestId) => {
    try {
      const response = {
        status: responseForm.status,
        response_message: responseForm.response_message
      };
      
      if (responseForm.status === 'accepted') {
        response.scheduled_date = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(); // Schedule for next week
        response.mode = 'online';
      }
      
      await mentorshipAPI.respond(requestId, response);
      addToast(`Mentorship request ${responseForm.status}`);
      setShowResponseModal(false);
      setSelectedMentorshipRequest(null);
      setResponseForm({ status: 'accepted', response_message: '' });
      loadData();
    } catch (error) {
      addToast(error.response?.data?.error || 'Failed to respond to request');
    }
  };

  const handleCompleteMentorship = async (requestId) => {
    try {
      await mentorshipAPI.complete(requestId);
      addToast('Mentorship session marked as completed');
      loadData();
    } catch (error) {
      addToast(error.response?.data?.error || 'Failed to complete mentorship');
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: '#f59e0b',
      accepted: '#10b981',
      rejected: '#ef4444',
      completed: '#3b82f6',
      scheduled: '#8b5cf6'
    };
    return colors[status] || '#6b7280';
  };

  const getStatusIcon = (status) => {
    const icons = {
      pending: 'â°',
      accepted: 'â',
      rejected: 'â',
      completed: 'â',
      scheduled: 'â'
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
          Alumni Dashboard
        </h1>
        <p style={{ color: '#6b7280', margin: 0 }}>
          Welcome back, {user.name}! Manage your session invitations and mentorship requests.
        </p>
        
        {verificationStatus && (
          <div style={{
            marginTop: '12px',
            padding: '8px 12px',
            borderRadius: '6px',
            backgroundColor: verificationStatus.is_verified ? '#d1fae5' : '#fef3c7',
            border: `1px solid ${verificationStatus.is_verified ? '#10b981' : '#f59e0b'}`,
            fontSize: '14px',
            color: verificationStatus.is_verified ? '#065f46' : '#92400e'
          }}>
            <strong>Verification Status:</strong> {verificationStatus.is_verified ? 'Verified' : 'Pending'}
            {verificationStatus.preferred_time && (
              <span style={{ marginLeft: '8px' }}>
                | Preferred Time: {verificationStatus.preferred_time}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Tab Navigation */}
      <div style={{ 
        display: 'flex', 
        borderBottom: '1px solid #e5e7eb', 
        marginBottom: '30px',
        gap: '2px'
      }}>
        {['invitations', 'mentorship', 'feedback'].map((tab) => (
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
      {activeTab === 'invitations' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: '600', color: '#1f2937' }}>
              Session Invitations
            </h2>
            <span style={{ color: '#6b7280', fontSize: '14px' }}>
              {invitations.length} invitations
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
              <p style={{ color: '#6b7280', margin: 0 }}>No session invitations at the moment</p>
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
                          <strong>Faculty:</strong> {invitation.faculty_name}
                        </span>
                        <span style={{ color: '#6b7280', fontSize: '14px' }}>
                          <strong>Date:</strong> {new Date(invitation.session_date).toLocaleDateString()}
                        </span>
                        <span style={{ color: '#6b7280', fontSize: '14px' }}>
                          <strong>Section:</strong> {invitation.session_section}
                        </span>
                      </div>
                      <p style={{ color: '#4b5563', fontSize: '14px', marginBottom: '8px' }}>
                        Invited on {new Date(invitation.created_at).toLocaleDateString()}
                      </p>
                      {invitation.response_message && (
                        <p style={{ color: '#059669', fontSize: '14px', fontStyle: 'italic' }}>
                          <strong>Response:</strong> {invitation.response_message}
                        </p>
                      )}
                    </div>
                    {invitation.status === 'pending' && (
                      <button
                        onClick={() => {
                          setSelectedInvitation(invitation);
                          setShowResponseModal(true);
                        }}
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
                        Respond
                      </button>
                    )}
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
            <span style={{ color: '#6b7280', fontSize: '14px' }}>
              {mentorshipRequests.length} requests
            </span>
          </div>
          
          {mentorshipRequests.length === 0 ? (
            <div style={{ 
              textAlign: 'center', 
              padding: '40px', 
              backgroundColor: '#f9fafb', 
              borderRadius: '8px',
              border: '1px solid #e5e7eb'
            }}>
              <p style={{ color: '#6b7280', margin: 0 }}>No mentorship requests received</p>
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
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                        <span style={{ 
                          color: getStatusColor(request.status), 
                          fontSize: '18px'
                        }}>
                          {getStatusIcon(request.status)}
                        </span>
                        <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#1f2937', margin: 0 }}>
                          {request.topic}
                        </h3>
                      </div>
                      <div style={{ display: 'flex', gap: '20px', marginBottom: '12px' }}>
                        <span style={{ color: '#6b7280', fontSize: '14px' }}>
                          <strong>Student:</strong> {request.student_name}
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
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {request.status === 'pending' && (
                        <button
                          onClick={() => {
                            setSelectedMentorshipRequest(request);
                            setShowResponseModal(true);
                          }}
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
                          Respond
                        </button>
                      )}
                      {request.status === 'accepted' && (
                        <button
                          onClick={() => handleCompleteMentorship(request.id)}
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
                          Complete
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

      {activeTab === 'feedback' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: '600', color: '#1f2937' }}>
              Feedback Received
            </h2>
            <span style={{ color: '#6b7280', fontSize: '14px' }}>
              {feedback.length} feedback items
            </span>
          </div>
          
          {feedback.length === 0 ? (
            <div style={{ 
              textAlign: 'center', 
              padding: '40px', 
              backgroundColor: '#f9fafb', 
              borderRadius: '8px',
              border: '1px solid #e5e7eb'
            }}>
              <p style={{ color: '#6b7280', margin: 0 }}>No feedback received yet</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '16px' }}>
              {feedback.map((item) => (
                <div key={item.id} style={{
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  padding: '20px',
                  backgroundColor: '#ffffff',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#1f2937', marginBottom: '8px' }}>
                        {item.feedback_type === 'session' ? 'Session Feedback' : 'Mentorship Feedback'}
                      </h3>
                      <div style={{ display: 'flex', gap: '20px', marginBottom: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <span style={{ color: '#6b7280', fontSize: '14px' }}>Rating:</span>
                          {[...Array(5)].map((_, i) => (
                            <span key={i} style={{ color: i < item.rating ? '#fbbf24' : '#d1d5db' }}>
                              {'\u2605'}
                            </span>
                          ))}
                        </div>
                        <span style={{ color: '#6b7280', fontSize: '14px' }}>
                          {new Date(item.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      {item.comments && (
                        <p style={{ color: '#4b5563', fontSize: '14px', margin: 0 }}>
                          {item.comments}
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

      {/* Response Modal */}
      {(showResponseModal && (selectedInvitation || selectedMentorshipRequest)) && (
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
              {selectedInvitation ? 'Respond to Session Invitation' : 'Respond to Mentorship Request'}
            </h3>
            
            <div style={{ marginBottom: '16px' }}>
              <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '8px' }}>
                <strong>Topic:</strong> {selectedInvitation ? selectedInvitation.session_topic : selectedMentorshipRequest.topic}
              </p>
              <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '8px' }}>
                <strong>From:</strong> {selectedInvitation ? selectedInvitation.faculty_name : selectedMentorshipRequest.student_name}
              </p>
              {selectedMentorshipRequest && (
                <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '8px' }}>
                  <strong>Message:</strong> {selectedMentorshipRequest.message}
                </p>
              )}
            </div>
            
            <form onSubmit={(e) => {
              e.preventDefault();
              if (selectedInvitation) {
                handleInvitationResponse(selectedInvitation.id);
              } else {
                handleMentorshipResponse(selectedMentorshipRequest.id);
              }
            }}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500', color: '#374151' }}>
                  Response
                </label>
                <select
                  value={responseForm.status}
                  onChange={(e) => setResponseForm({...responseForm, status: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '8px',
                    border: '1px solid #d1d5db',
                    borderRadius: '4px',
                    fontSize: '14px'
                  }}
                >
                  <option value="accepted">Accept</option>
                  <option value="rejected">Decline</option>
                </select>
              </div>
              
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500', color: '#374151' }}>
                  Message (optional)
                </label>
                <textarea
                  value={responseForm.response_message}
                  onChange={(e) => setResponseForm({...responseForm, response_message: e.target.value})}
                  placeholder="Add a response message..."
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
                    setShowResponseModal(false);
                    setSelectedInvitation(null);
                    setSelectedMentorshipRequest(null);
                    setResponseForm({ status: 'accepted', response_message: '' });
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
                  Send Response
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
