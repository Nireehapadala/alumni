// src/pages/MemberDashboard.jsx
// Member's personal task summary: how many alumni assigned, per-status counts.
import { useState, useEffect } from 'react';
import { dashboardAPI } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';
import { ALUMNI_META } from '../components/StatusBadge';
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

export default function MemberDashboard() {
  const { user }            = useAuth();
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState('');

  useEffect(() => {
    dashboardAPI.member()
      .then(res => setData(res.data))
      .catch(() => setError('Failed to load dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner text="Loading dashboard…" />;
  if (error)   return <div className="alert alert-error">{error}</div>;

  const { total_assigned, status_counts } = data;
  const done = status_counts.completed || 0;
  const pct  = total_assigned > 0 ? Math.round((done / total_assigned) * 100) : 0;

  return (
    <div className="dashboard-container">
      <div className="page-header" style={{ color: 'white', textShadow: '0 2px 4px rgba(0,0,0,0.3)' }}>Welcome, {user?.name?.split(' ')[0]}</div>
      <div className="page-sub" style={{ color: 'rgba(255,255,255,0.9)', textShadow: '0 1px 2px rgba(0,0,0,0.3)' }}>Your assigned alumni and progress summary</div>

      {/* Enhanced Stat Cards */}
      <div className="stat-grid">
        <div className="stat-card floating">
          <div className="stat-label">Assigned to Me</div>
          <div className="stat-value">{total_assigned}</div>
          <div className="stat-sub">Total alumni</div>
        </div>
        <div className="stat-card floating" style={{ animationDelay: '0.2s' }}>
          <div className="stat-label">Completed</div>
          <div className="stat-value" style={{ color: '#16a34a' }}>{done}</div>
          <div className="stat-sub">Sessions done</div>
        </div>
        <div className="stat-card floating" style={{ animationDelay: '0.4s' }}>
          <div className="stat-label">Pending Contact</div>
          <div className="stat-value" style={{ color: '#64748b' }}>
            {status_counts.not_contacted || 0}
          </div>
          <div className="stat-sub">Not yet contacted</div>
        </div>
        <div className="stat-card floating" style={{ animationDelay: '0.6s' }}>
          <div className="stat-label">Interested</div>
          <div className="stat-value" style={{ color: '#d97706' }}>
            {status_counts.interested || 0}
          </div>
          <div className="stat-sub">Ready to confirm</div>
        </div>
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 30 }}>
        {/* Status Distribution Pie Chart */}
        <div className="chart-container">
          <div className="chart-title">Your Status Distribution</div>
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

        {/* Progress Overview Chart */}
        <div className="chart-container">
          <div className="chart-title">Progress Overview</div>
          <Bar
            data={{
              labels: ['Completed', 'In Progress', 'Pending'],
              datasets: [{
                label: 'Alumni Count',
                data: [
                  status_counts.completed || 0,
                  (status_counts.contacted || 0) + (status_counts.interested || 0) + (status_counts.confirmed || 0),
                  status_counts.not_contacted || 0
                ],
                backgroundColor: ['#16a34a', '#2563eb', '#64748b'],
                borderColor: ['#15803d', '#1d4ed8', '#475569'],
                borderWidth: 2,
                borderRadius: 8,
                barPercentage: 0.6
              }]
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: {
                  display: false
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
                  ticks: { font: { size: 10, weight: '600' } }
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

      {/* Enhanced Overall Progress */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
          <span style={{ fontWeight: 600, color: '#1e293b', fontSize: '16px' }}>Overall Completion</span>
          <span style={{ fontSize: 13, color: '#64748b', fontWeight: '500' }}>
            {done} of {total_assigned} alumni completed ({pct}%)
          </span>
        </div>
        <div className="progress-bar" style={{ height: 12, borderRadius: 6 }}>
          <div 
            className="progress-fill" 
            style={{ 
              width: `${pct}%`, 
              borderRadius: 6,
              background: pct >= 75 ? 'linear-gradient(90deg, #16a34a, #22c55e)' : 
                         pct >= 50 ? 'linear-gradient(90deg, #2563eb, #3b82f6)' : 
                         'linear-gradient(90deg, #d97706, #f59e0b)'
            }} 
          />
        </div>
      </div>

      {/* Enhanced Pipeline */}
      <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 14, color: 'white' }}>Status Breakdown</div>
      <div className="pipeline">
        {Object.entries(status_counts).map(([s, count], index) => (
          <div 
            key={s} 
            className="pipeline-step" 
            style={{ 
              borderTop: `3px solid ${STATUS_COLORS[s]}`,
              animation: `slideIn 0.5s ease-out ${index * 0.1}s both`
            }}
          >
            <div className="count" style={{ color: STATUS_COLORS[s] }}>{count}</div>
            <div className="label">{ALUMNI_META[s]?.label || s}</div>
          </div>
        ))}
      </div>

      {/* Enhanced Tip */}
      <div className="card" style={{ 
        marginTop: 20, 
        background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1), rgba(118, 75, 162, 0.1))',
        border: '1px solid rgba(102, 126, 234, 0.2)',
        padding: '20px',
        borderRadius: '15px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ fontSize: '24px' }}>💡</div>
          <div>
            <div style={{ fontWeight: 600, color: '#1e293b', marginBottom: 4 }}>Next Steps</div>
            <div style={{ fontSize: 14, color: '#64748b', lineHeight: 1.5 }}>
              Go to <strong style={{ color: '#667eea' }}>My Alumni</strong> in the sidebar to contact alumni and update their status.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}