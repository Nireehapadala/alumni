// src/pages/AdminDashboard.jsx
// Full admin overview: stat cards, status pipeline, batch progress, remuneration, recent logs.
import { useState, useEffect } from 'react';
import { dashboardAPI, teamsAPI } from '../api/client';
import Spinner from '../components/Spinner';
import { ALUMNI_META } from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Bar, Pie } from 'react-chartjs-2';
import '../styles/Dashboard.css';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const STATUS_COLORS = {
  not_contacted: '#64748b',
  contacted:     '#2563eb',
  interested:    '#d97706',
  confirmed:     '#7c3aed',
  completed:     '#16a34a',
};

export default function AdminDashboard() {
  const { addToast } = useToast();
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState('');
  const [usersWithPasswords, setUsersWithPasswords] = useState([]);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        setLoading(true);
        setError('');
        console.log('Loading dashboard data...');
        const response = await dashboardAPI.admin();
        console.log('Dashboard API Response:', response.data);
        setData(response.data);
      } catch (error) {
        console.error('Dashboard API Error:', error);
        const errorMessage = error.response?.data?.error || error.message || 'Failed to load dashboard data.';
        setError(errorMessage);
        addToast(errorMessage, 'error');
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, [addToast]);

  if (loading) return <Spinner text="Loading dashboard..." />;
  if (error)   return <div className="alert alert-error">{error}</div>;
  if (!data) return <div className="alert alert-error">No data available</div>;

  // Safe destructuring with fallbacks
  const total_alumni = data?.total_alumni || 0;
  const total_sessions = data?.total_sessions || 0;
  const pending_sessions = data?.pending_sessions || 0;
  const completed_sessions = data?.completed_sessions || 0;
  const status_counts = data?.status_counts || {};
  const batch_breakdown = data?.batch_breakdown || [];
  const remuneration = data?.remuneration || { total: 0, paid: 0, pending: 0 };
  const recent_activity = data?.recent_activity || [];

  // Debug: Log original batch data
  console.log('Original batch_breakdown:', JSON.stringify(batch_breakdown, null, 2));

  // More aggressive batch deduplication
  const normalizeBatchName = (batchName) => {
    if (!batchName) return '';
    
    // Remove any whitespace and convert to uppercase for comparison
    let normalized = batchName.toString().trim().toUpperCase();
    
    // Handle various formats and convert to YYYY-YY
    if (normalized.includes('-')) {
      const parts = normalized.split('-');
      let startYear = parts[0];
      let endYear = parts[1];
      
      // Ensure start year is 4 digits
      if (startYear.length === 2) {
        startYear = '20' + startYear;
      }
      
      // Ensure end year is 2 digits
      if (endYear.length === 4) {
        endYear = endYear.slice(-2);
      }
      
      normalized = `${startYear}-${endYear}`;
    }
    
    return normalized;
  };

  // Create a comprehensive batch aggregation map
  const batchAggregation = {};
  
  batch_breakdown.forEach((batch, index) => {
    const originalBatch = batch.batch;
    const normalizedBatch = normalizeBatchName(originalBatch);
    
    console.log(`[${index}] Processing: "${originalBatch}" -> "${normalizedBatch}"`);
    console.log(`  Data: total=${batch.total}, completed=${batch.completed}`);
    
    if (!normalizedBatch) {
      console.warn(`Skipping invalid batch name: "${originalBatch}"`);
      return;
    }
    
    if (batchAggregation[normalizedBatch]) {
      // Aggregate with existing batch
      batchAggregation[normalizedBatch].total += Number(batch.total) || 0;
      batchAggregation[normalizedBatch].completed += Number(batch.completed) || 0;
      batchAggregation[normalizedBatch].originalEntries.push(originalBatch);
      
      console.log(`  Aggregated with existing: new total=${batchAggregation[normalizedBatch].total}, new completed=${batchAggregation[normalizedBatch].completed}`);
    } else {
      // Create new batch entry
      batchAggregation[normalizedBatch] = {
        batch: normalizedBatch,
        total: Number(batch.total) || 0,
        completed: Number(batch.completed) || 0,
        originalEntries: [originalBatch]
      };
      
      console.log(`  Created new batch entry`);
    }
  });

  // Convert aggregation object to array
  const combinedBatchData = Object.values(batchAggregation);
  
  console.log('Batch aggregation complete:');
  Object.entries(batchAggregation).forEach(([key, value]) => {
    console.log(`  ${key}: total=${value.total}, completed=${value.completed}, originals=[${value.originalEntries.join(', ')}]`);
  });
  
  console.log('Final combined batch data:', JSON.stringify(combinedBatchData, null, 2));

  // Sort batches chronologically (newest first)
  const sortedBatches = combinedBatchData.sort((a, b) => {
    const yearA = parseInt(a.batch.split('-')[0]);
    const yearB = parseInt(b.batch.split('-')[0]);
    return yearB - yearA;
  });

  const loadUsersWithPasswords = async () => {
    try {
      const response = await teamsAPI.getUsersWithPasswords();
      setUsersWithPasswords(response.data);
      addToast('User credentials loaded successfully');
    } catch (error) {
      console.error('Failed to load user credentials:', error);
      addToast('Failed to load user credentials', 'error');
    }
  };

  const handleResetPassword = async (userId, userName) => {
    if (!window.confirm(`Reset password for ${userName} to 'password123'?`)) return;
    
    try {
      const response = await teamsAPI.resetUserPassword(userId);
      addToast(response.data.message, 'success');
      
      // Reload the user credentials
      loadUsersWithPasswords();
    } catch (error) {
      console.error('Failed to reset password:', error);
      addToast(error.response?.data?.error || 'Failed to reset password', 'error');
    }
  };

  return (
    <div className="dashboard-container">
      {/* Header */}
      <div className="page-header" style={{ color: 'white', textShadow: '0 2px 4px rgba(0,0,0,0.3)' }}>Admin Dashboard</div>
      <div className="page-sub" style={{ color: 'rgba(255,255,255,0.9)', textShadow: '0 1px 2px rgba(0,0,0,0.3)' }}>Overall alumni engagement progress across all batches</div>

      {/* Enhanced Stat Cards */}
      <div className="stat-grid">
        <div className="stat-card floating">
          <div className="stat-label">Total Alumni</div>
          <div className="stat-value">{total_alumni}</div>
          <div className="stat-sub">In database</div>
        </div>
        <div className="stat-card floating" style={{ animationDelay: '0.2s' }}>
          <div className="stat-label">Sessions</div>
          <div className="stat-value">{total_sessions}</div>
          <div className="stat-sub">{pending_sessions} awaiting approval</div>
        </div>
        <div className="stat-card floating" style={{ animationDelay: '0.4s' }}>
          <div className="stat-label">Completed</div>
          <div className="stat-value" style={{ color: '#16a34a' }}>
            {completed_sessions}
          </div>
          <div className="stat-sub">Sessions done</div>
        </div>
        <div className="stat-card floating" style={{ animationDelay: '0.6s' }}>
          <div className="stat-label">Paid Out</div>
          <div className="stat-value" style={{ color: '#16a34a', fontSize: 22 }}>
            ¥{remuneration.paid.toLocaleString()}
          </div>
          <div className="stat-sub">¥{remuneration.pending.toLocaleString()} pending</div>
        </div>
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 30 }}>
        {/* Status Distribution Pie Chart */}
        <div className="chart-container">
          <div className="chart-title">Status Distribution</div>
          <Pie
            data={{
              labels: Object.keys(status_counts).map(s => ALUMNI_META[s]?.label || s),
              datasets: [{
                data: Object.values(status_counts),
                backgroundColor: Object.keys(status_counts).map(s => STATUS_COLORS[s]),
                borderColor: 'rgba(255, 255, 255, 0.8)',
                borderWidth: 2,
                hoverOffset: 10
              }]
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: {
                  position: 'bottom',
                  labels: {
                    padding: 8,
                    font: { size: 10, weight: '600' },
                    usePointStyle: true,
                    boxWidth: 10
                  }
                },
                tooltip: {
                  backgroundColor: 'rgba(0, 0, 0, 0.8)',
                  padding: 8,
                  cornerRadius: 6,
                  titleFont: { size: 12, weight: '600' },
                  bodyFont: { size: 11 }
                }
              },
              animation: {
                animateScale: true,
                animateRotate: true,
                duration: 1500,
                easing: 'easeInOutQuart'
              }
            }}
          />
        </div>

        {/* Batch Progress Bar Chart */}
        <div className="chart-container">
          <div className="chart-title">Batch Completion Progress</div>
          <Bar
            data={{
              labels: sortedBatches.map(b => `Batch ${b.batch}`),
              datasets: [
                {
                  label: 'Completed',
                  data: sortedBatches.map(b => b.completed),
                  backgroundColor: '#16a34a',
                  borderColor: '#15803d',
                  borderWidth: 2,
                  borderRadius: 8,
                  barPercentage: 0.7
                },
                {
                  label: 'Remaining',
                  data: sortedBatches.map(b => b.total - b.completed),
                  backgroundColor: '#e2e8f0',
                  borderColor: '#cbd5e1',
                  borderWidth: 2,
                  borderRadius: 8,
                  barPercentage: 0.7
                }
              ]
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: {
                  position: 'bottom',
                  labels: {
                    padding: 8,
                    font: { size: 10, weight: '600' },
                    usePointStyle: true,
                    boxWidth: 10
                  }
                },
                tooltip: {
                  backgroundColor: 'rgba(0, 0, 0, 0.8)',
                  padding: 8,
                  cornerRadius: 6,
                  titleFont: { size: 12, weight: '600' },
                  bodyFont: { size: 11 }
                }
              },
              scales: {
                x: {
                  grid: { display: false },
                  ticks: { font: { size: 10, weight: '500' } }
                },
                y: {
                  grid: {
                    color: 'rgba(0, 0, 0, 0.05)',
                    drawBorder: false
                  },
                  ticks: { font: { size: 10 } },
                  beginAtZero: true
                }
              },
              animation: {
                duration: 1500,
                easing: 'easeInOutQuart',
                delay: (context) => context.dataIndex * 100
              }
            }}
          />
        </div>
      </div>

      {/* Status Pipeline */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 14, color: 'white' }}>
          Alumni Status Pipeline
        </div>
        <div className="pipeline">
          {Object.entries(status_counts).map(([s, count]) => (
            <div
              key={s}
              className="pipeline-step"
              style={{ borderTop: `3px solid ${STATUS_COLORS[s]}` }}
            >
              <div className="count" style={{ color: STATUS_COLORS[s] }}>{count}</div>
              <div className="label">{ALUMNI_META[s]?.label || s}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Two-column: batch progress + recent activity */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

        {/* Enhanced Batch-wise Progress */}
        <div className="card">
          <div style={{ fontWeight: 600, marginBottom: 16, color: '#1e293b' }}>Batch-wise Progress</div>
          {sortedBatches.length === 0 && (
            <p style={{ color: '#94a3b8', fontSize: 13 }}>No batch data yet.</p>
          )}
          {sortedBatches.map((b, index) => {
            const pct = b.total > 0 ? Math.round((b.completed / b.total) * 100) : 0;
            return (
              <div key={b.batch} style={{ marginBottom: 16, animation: `slideIn 0.5s ease-out ${index * 0.1}s both` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#1e293b' }}>Batch {b.batch}</span>
                  <span style={{ fontSize: 12, color: '#64748b', fontWeight: '500' }}>
                    {b.completed}/{b.total} completed ({pct}%)
                  </span>
                </div>
                <div className="progress-bar">
                  <div 
                    className="progress-fill" 
                    style={{ 
                      width: `${pct}%`,
                      background: pct >= 75 ? 'linear-gradient(90deg, #16a34a, #22c55e)' : 
                                 pct >= 50 ? 'linear-gradient(90deg, #2563eb, #3b82f6)' : 
                                 'linear-gradient(90deg, #d97706, #f59e0b)'
                    }} 
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Team Performance Analytics */}
        <div className="card">
          <div style={{ fontWeight: 600, marginBottom: 16, color: '#1e293b' }}>Team Performance</div>
          {data.team_performance && data.team_performance.length === 0 && (
            <p style={{ color: '#94a3b8', fontSize: 13 }}>No team performance data yet.</p>
          )}
          {data.team_performance && data.team_performance.map((team, index) => (
            <div key={index} style={{ 
              marginBottom: 16, 
              padding: 12, 
              border: '1px solid #e2e8f0', 
              borderRadius: 8,
              backgroundColor: '#f8fafc'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 14, fontWeight: 600, color: '#1e293b' }}>
                  {team.team_lead_name}
                </span>
                <span style={{ fontSize: 12, color: '#16a34a', fontWeight: '500' }}>
                  {team.completion_rate}% completion
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 12 }}>
                <div>
                  <span style={{ color: '#64748b' }}>Alumni: </span>
                  <span style={{ fontWeight: 500 }}>{team.completed_alumni}/{team.assigned_alumni}</span>
                </div>
                <div>
                  <span style={{ color: '#64748b' }}>Sessions: </span>
                  <span style={{ fontWeight: 500 }}>{team.completed_sessions}/{team.total_sessions}</span>
                </div>
                <div>
                  <span style={{ color: '#64748b' }}>Interested: </span>
                  <span style={{ fontWeight: 500, color: '#d97706' }}>{team.interested_alumni}</span>
                </div>
                <div>
                  <span style={{ color: '#64748b' }}>Completed: </span>
                  <span style={{ fontWeight: 500, color: '#16a34a' }}>{team.completed_alumni}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

      </div>

      {/* User Credentials Section */}
      <div style={{ marginTop: 30, padding: 20, backgroundColor: '#f8f9fa', borderRadius: 8 }}>
        <h3 style={{ marginBottom: 20, color: '#1e293b' }}>Team & User Credentials (Admin Only)</h3>
        
        <button
          onClick={loadUsersWithPasswords}
          style={{
            backgroundColor: '#007bff',
            color: 'white',
            padding: '8px 16px',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '14px',
            marginBottom: 20
          }}
        >
          Load User Credentials
        </button>

        {usersWithPasswords.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            {/* Team Leads */}
            <div>
              <h4 style={{ marginBottom: 15, color: '#495057' }}>Team Leads</h4>
              {usersWithPasswords
                .filter(user => user.role === 'lead')
                .map(user => (
                  <div key={user.id} style={{
                    padding: '12px',
                    marginBottom: '10px',
                    backgroundColor: 'white',
                    border: '1px solid #dee2e6',
                    borderRadius: '4px',
                    fontSize: '13px'
                  }}>
                    <div style={{ fontWeight: 'bold', color: '#495057', marginBottom: '5px' }}>{user.name}</div>
                    <div style={{ color: '#6c757d', marginBottom: '5px' }}>{user.email}</div>
                    <div style={{ color: '#28a745', fontWeight: 'bold', marginBottom: '5px' }}>
                      Login: {user.email}
                    </div>
                    <div style={{ color: '#dc3545', fontWeight: 'bold', marginBottom: '8px' }}>
                      Password: {user.default_password}
                    </div>
                    <button
                      onClick={() => handleResetPassword(user.id, user.name)}
                      style={{
                        backgroundColor: '#ffc107',
                        color: '#212529',
                        padding: '4px 8px',
                        border: 'none',
                        borderRadius: '3px',
                        cursor: 'pointer',
                        fontSize: '11px',
                        fontWeight: 'bold'
                      }}
                    >
                      Reset Password
                    </button>
                  </div>
                ))}
            </div>

            {/* Team Members */}
            <div>
              <h4 style={{ marginBottom: 15, color: '#495057' }}>Team Members</h4>
              {usersWithPasswords
                .filter(user => user.role === 'member')
                .map(user => (
                  <div key={user.id} style={{
                    padding: '12px',
                    marginBottom: '10px',
                    backgroundColor: 'white',
                    border: '1px solid #dee2e6',
                    borderRadius: '4px',
                    fontSize: '13px'
                  }}>
                    <div style={{ fontWeight: 'bold', color: '#495057', marginBottom: '5px' }}>{user.name}</div>
                    <div style={{ color: '#6c757d', marginBottom: '5px' }}>{user.email}</div>
                    <div style={{ color: '#28a745', fontWeight: 'bold', marginBottom: '5px' }}>
                      Login: {user.email}
                    </div>
                    <div style={{ color: '#dc3545', fontWeight: 'bold', marginBottom: '8px' }}>
                      Password: {user.default_password}
                    </div>
                    <button
                      onClick={() => handleResetPassword(user.id, user.name)}
                      style={{
                        backgroundColor: '#ffc107',
                        color: '#212529',
                        padding: '4px 8px',
                        border: 'none',
                        borderRadius: '3px',
                        cursor: 'pointer',
                        fontSize: '11px',
                        fontWeight: 'bold'
                      }}
                    >
                      Reset Password
                    </button>
                  </div>
                ))}
            </div>
          </div>
        )}
        
        {usersWithPasswords.length > 0 && (
          <div style={{ marginTop: 20, padding: '10px', backgroundColor: '#d1ecf1', borderRadius: '4px', fontSize: '12px', color: '#0c5460' }}>
            <strong>Note:</strong> Default password for all users is <code>password123</code>. 
            Use the "Reset Password" button to reset any user's password to the default.
          </div>
        )}
      </div>

    </div>
  );
}