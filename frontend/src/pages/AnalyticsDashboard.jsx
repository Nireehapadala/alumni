// src/pages/AnalyticsDashboard.jsx
// Comprehensive analytics and reporting dashboard for admin and faculty
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { analyticsAPI } from '../api/client';
import Spinner from '../components/Spinner';

export default function AnalyticsDashboard() {
  const { user } = useAuth();
  const { addToast } = useToast();
  
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  
  // Data states
  const [overview, setOverview] = useState(null);
  const [monthlySessions, setMonthlySessions] = useState([]);
  const [mentorshipTrends, setMentorshipTrends] = useState(null);
  const [studentEngagement, setStudentEngagement] = useState(null);
  const [alumniPerformance, setAlumniPerformance] = useState(null);
  const [feedbackAnalysis, setFeedbackAnalysis] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [
        overviewRes,
        monthlyRes,
        mentorshipRes,
        engagementRes,
        alumniRes,
        feedbackRes
      ] = await Promise.all([
        analyticsAPI.getOverview(),
        analyticsAPI.getMonthlySessions(),
        analyticsAPI.getMentorshipTrends(),
        analyticsAPI.getStudentEngagement(),
        analyticsAPI.getAlumniPerformance(),
        analyticsAPI.getFeedbackAnalysis()
      ]);

      setOverview(overviewRes.data);
      setMonthlySessions(monthlyRes.data || []);
      setMentorshipTrends(mentorshipRes.data);
      setStudentEngagement(engagementRes.data);
      setAlumniPerformance(alumniRes.data);
      setFeedbackAnalysis(feedbackRes.data);
    } catch (error) {
      addToast('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  const handleExportReport = async () => {
    try {
      const response = await analyticsAPI.exportReport();
      addToast('Report exported successfully');
      
      // Create download link for JSON data
      const dataStr = JSON.stringify(response.data, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
      
      const exportFileDefaultName = `analytics_report_${new Date().toISOString().split('T')[0]}.json`;
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
    } catch (error) {
      addToast('Failed to export report');
    }
  };

  const renderOverviewCards = () => {
    if (!overview) return null;

    const cards = [
      {
        title: 'Total Users',
        value: overview.users.total,
        breakdown: [
          { label: 'Students', value: overview.users.students },
          { label: 'Alumni', value: overview.users.alumni },
          { label: 'Faculty', value: overview.users.faculty }
        ],
        color: '#3b82f6'
      },
      {
        title: 'Alumni Records',
        value: overview.alumni_records.total,
        breakdown: [
          { label: 'Verified', value: overview.alumni_records.verified },
          { label: 'Verification Rate', value: `${overview.alumni_records.verification_rate}%` }
        ],
        color: '#10b981'
      },
      {
        title: 'Sessions',
        value: overview.sessions.total,
        breakdown: [
          { label: 'Completed', value: overview.sessions.completed },
          { label: 'Approved', value: overview.sessions.approved },
          { label: 'Completion Rate', value: `${overview.sessions.completion_rate}%` }
        ],
        color: '#8b5cf6'
      },
      {
        title: 'Mentorship',
        value: overview.mentorship.total_requests,
        breakdown: [
          { label: 'Completed', value: overview.mentorship.completed },
          { label: 'Accepted', value: overview.mentorship.accepted },
          { label: 'Completion Rate', value: `${overview.mentorship.completion_rate}%` }
        ],
        color: '#f59e0b'
      },
      {
        title: 'Engagement',
        value: overview.engagement.total_registrations,
        breakdown: [
          { label: 'Attended', value: overview.engagement.attended_sessions },
          { label: 'Attendance Rate', value: `${overview.engagement.attendance_rate}%` },
          { label: 'Avg Rating', value: overview.engagement.average_rating.toFixed(1) }
        ],
        color: '#ef4444'
      }
    ];

    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px', marginBottom: '30px' }}>
        {cards.map((card, index) => (
          <div key={index} style={{
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            padding: '20px',
            backgroundColor: '#ffffff',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)'
          }}>
            <h3 style={{ fontSize: '14px', color: '#6b7280', marginBottom: '8px', textTransform: 'uppercase' }}>
              {card.title}
            </h3>
            <div style={{ fontSize: '32px', fontWeight: 'bold', color: card.color, marginBottom: '12px' }}>
              {card.value.toLocaleString()}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {card.breakdown.map((item, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#4b5563' }}>
                  <span>{item.label}:</span>
                  <span style={{ fontWeight: '500' }}>{item.value.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderMonthlySessionsChart = () => {
    return (
      <div style={{ border: '1px solid #e5e7eb', borderRadius: '8px', padding: '20px', backgroundColor: '#ffffff' }}>
        <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '20px' }}>Monthly Session Trends</h3>
        {monthlySessions.length === 0 ? (
          <p style={{ color: '#6b7280', textAlign: 'center', padding: '40px' }}>No session data available</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {monthlySessions.map((month, index) => (
              <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '120px', fontSize: '14px', color: '#4b5563' }}>
                  {month.month_name}
                </div>
                <div style={{ flex: 1, height: '8px', backgroundColor: '#e5e7eb', borderRadius: '4px', overflow: 'hidden' }}>
                  <div 
                    style={{ 
                      height: '100%', 
                      backgroundColor: '#3b82f6', 
                      borderRadius: '4px',
                      width: `${(month.total_sessions / Math.max(...monthlySessions.map(m => m.total_sessions))) * 100}%`
                    }}
                  />
                </div>
                <div style={{ width: '80px', fontSize: '14px', fontWeight: '500', color: '#1f2937' }}>
                  {month.total_sessions}
                </div>
                <div style={{ width: '60px', fontSize: '12px', color: '#10b981' }}>
                  {month.completion_rate}%
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderMentorshipAnalytics = () => {
    if (!mentorshipTrends) return null;

    return (
      <div style={{ display: 'grid', gap: '20px' }}>
        <div style={{ border: '1px solid #e5e7eb', borderRadius: '8px', padding: '20px', backgroundColor: '#ffffff' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '20px' }}>Mentorship Trends</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '20px' }}>
            <div>
              <div style={{ fontSize: '14px', color: '#6b7280', marginBottom: '4px' }}>Total Requests</div>
              <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#f59e0b' }}>
                {mentorshipTrends.monthly_trends.reduce((sum, m) => sum + m.total_requests, 0)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '14px', color: '#6b7280', marginBottom: '4px' }}>Completed</div>
              <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#10b981' }}>
                {mentorshipTrends.monthly_trends.reduce((sum, m) => sum + m.completed, 0)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '14px', color: '#6b7280', marginBottom: '4px' }}>Avg Response Time</div>
              <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#3b82f6' }}>
                {mentorshipTrends.average_response_days} days
              </div>
            </div>
          </div>
          
          <div>
            <h4 style={{ fontSize: '16px', fontWeight: '500', marginBottom: '12px' }}>Popular Topics</h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {mentorshipTrends.popular_topics.map((topic, index) => (
                <span key={index} style={{
                  padding: '4px 8px',
                  backgroundColor: '#eff6ff',
                  color: '#3b82f6',
                  borderRadius: '12px',
                  fontSize: '12px',
                  fontWeight: '500'
                }}>
                  {topic.topic} ({topic.count})
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderStudentEngagement = () => {
    if (!studentEngagement) return null;

    return (
      <div style={{ display: 'grid', gap: '20px' }}>
        <div style={{ border: '1px solid #e5e7eb', borderRadius: '8px', padding: '20px', backgroundColor: '#ffffff' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '20px' }}>Student Engagement</h3>
          
          <div style={{ marginBottom: '24px' }}>
            <h4 style={{ fontSize: '16px', fontWeight: '500', marginBottom: '12px' }}>Most Active Students</h4>
            <div style={{ display: 'grid', gap: '8px' }}>
              {studentEngagement.most_active_students.slice(0, 5).map((student, index) => (
                <div key={index} style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 12px',
                  backgroundColor: '#f9fafb',
                  borderRadius: '6px'
                }}>
                  <div>
                    <div style={{ fontWeight: '500', color: '#1f2937' }}>{student.name}</div>
                    <div style={{ fontSize: '12px', color: '#6b7280' }}>{student.email}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '14px', fontWeight: '500', color: '#3b82f6' }}>
                      {student.registrations} registrations
                    </div>
                    <div style={{ fontSize: '12px', color: '#10b981' }}>
                      {student.attended} attended
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          
          <div>
            <h4 style={{ fontSize: '16px', fontWeight: '500', marginBottom: '12px' }}>Popular Sessions</h4>
            <div style={{ display: 'grid', gap: '8px' }}>
              {studentEngagement.popular_sessions.slice(0, 5).map((session, index) => (
                <div key={index} style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 12px',
                  backgroundColor: '#f9fafb',
                  borderRadius: '6px'
                }}>
                  <div style={{ fontWeight: '500', color: '#1f2937' }}>{session.topic}</div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '14px', fontWeight: '500', color: '#3b82f6' }}>
                      {session.registrations} registrations
                    </div>
                    <div style={{ fontSize: '12px', color: '#10b981' }}>
                      {session.attended} attended
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderAlumniPerformance = () => {
    if (!alumniPerformance) return null;

    return (
      <div style={{ display: 'grid', gap: '20px' }}>
        <div style={{ border: '1px solid #e5e7eb', borderRadius: '8px', padding: '20px', backgroundColor: '#ffffff' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '20px' }}>Alumni Performance</h3>
          
          <div style={{ marginBottom: '24px' }}>
            <h4 style={{ fontSize: '16px', fontWeight: '500', marginBottom: '12px' }}>Invitation Response Rates</h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
              {Object.entries(alumniPerformance.invitation_response_rates).map(([status, rate]) => (
                <div key={status} style={{ textAlign: 'center', padding: '12px', backgroundColor: '#f9fafb', borderRadius: '6px' }}>
                  <div style={{ fontSize: '14px', color: '#6b7280', marginBottom: '4px' }}>{status}</div>
                  <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#3b82f6' }}>{rate}%</div>
                </div>
              ))}
            </div>
          </div>
          
          <div style={{ marginBottom: '24px' }}>
            <h4 style={{ fontSize: '16px', fontWeight: '500', marginBottom: '12px' }}>Top Performing Alumni</h4>
            <div style={{ display: 'grid', gap: '8px' }}>
              {alumniPerformance.top_performing_alumni.slice(0, 5).map((alumni, index) => (
                <div key={index} style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 12px',
                  backgroundColor: '#f9fafb',
                  borderRadius: '6px'
                }}>
                  <div>
                    <div style={{ fontWeight: '500', color: '#1f2937' }}>{alumni.name}</div>
                    <div style={{ fontSize: '12px', color: '#6b7280' }}>
                      {alumni.company} - {alumni.job_role}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '14px', fontWeight: '500', color: '#3b82f6' }}>
                      {alumni.sessions_completed} sessions
                    </div>
                    <div style={{ fontSize: '12px', color: '#fbbf24' }}>
                      {'\u2605'.repeat(Math.round(alumni.average_rating))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderFeedbackAnalysis = () => {
    if (!feedbackAnalysis) return null;

    return (
      <div style={{ display: 'grid', gap: '20px' }}>
        <div style={{ border: '1px solid #e5e7eb', borderRadius: '8px', padding: '20px', backgroundColor: '#ffffff' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '20px' }}>Feedback Analysis</h3>
          
          <div style={{ marginBottom: '24px' }}>
            <h4 style={{ fontSize: '16px', fontWeight: '500', marginBottom: '12px' }}>Rating Distribution</h4>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-end' }}>
              {feedbackAnalysis.rating_distribution.map((rating) => (
                <div key={rating.rating} style={{ textAlign: 'center', flex: 1 }}>
                  <div style={{ height: '60px', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', marginBottom: '8px' }}>
                    <div style={{
                      width: '30px',
                      backgroundColor: '#fbbf24',
                      borderRadius: '4px 4px 0 0',
                      height: `${(rating.count / Math.max(...feedbackAnalysis.rating_distribution.map(r => r.count))) * 60}px`
                    }} />
                  </div>
                  <div style={{ fontSize: '12px', color: '#6b7280' }}>{rating.rating} \u2605</div>
                  <div style={{ fontSize: '14px', fontWeight: '500', color: '#1f2937' }}>{rating.count}</div>
                </div>
              ))}
            </div>
          </div>
          
          <div>
            <h4 style={{ fontSize: '16px', fontWeight: '500', marginBottom: '12px' }}>Highest Rated Sessions</h4>
            <div style={{ display: 'grid', gap: '8px' }}>
              {feedbackAnalysis.highest_rated.slice(0, 5).map((session, index) => (
                <div key={index} style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 12px',
                  backgroundColor: '#f9fafb',
                  borderRadius: '6px'
                }}>
                  <div>
                    <div style={{ fontWeight: '500', color: '#1f2937' }}>{session.topic}</div>
                    <div style={{ fontSize: '12px', color: '#6b7280' }}>{session.alumni_name}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '14px', fontWeight: '500', color: '#fbbf24' }}>
                      {'\u2605'.repeat(Math.round(session.average_rating))}
                    </div>
                    <div style={{ fontSize: '12px', color: '#6b7280' }}>
                      {session.feedback_count} reviews
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return <Spinner />;
  }

  return (
    <div style={{ padding: '20px', maxWidth: '1400px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: 'bold', color: '#1f2937', marginBottom: '8px' }}>
            Analytics Dashboard
          </h1>
          <p style={{ color: '#6b7280', margin: 0 }}>
            Comprehensive insights and reporting for the alumni engagement system
          </p>
        </div>
        <button
          onClick={handleExportReport}
          style={{
            padding: '10px 20px',
            backgroundColor: '#3b82f6',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: '500',
            fontSize: '14px'
          }}
        >
          Export Report
        </button>
      </div>

      {/* Tab Navigation */}
      <div style={{ 
        display: 'flex', 
        borderBottom: '1px solid #e5e7eb', 
        marginBottom: '30px',
        gap: '2px'
      }}>
        {['overview', 'sessions', 'mentorship', 'engagement', 'alumni', 'feedback'].map((tab) => (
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
      {activeTab === 'overview' && renderOverviewCards()}
      
      {activeTab === 'sessions' && renderMonthlySessionsChart()}
      
      {activeTab === 'mentorship' && renderMentorshipAnalytics()}
      
      {activeTab === 'engagement' && renderStudentEngagement()}
      
      {activeTab === 'alumni' && renderAlumniPerformance()}
      
      {activeTab === 'feedback' && renderFeedbackAnalysis()}
    </div>
  );
}
