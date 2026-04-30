// src/pages/LeadDashboard.jsx
// Team lead view: their alumni pipeline + member performance table.
import { useState, useEffect } from 'react';
import { dashboardAPI } from '../api/client';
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
import { Bar, Doughnut } from 'react-chartjs-2';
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

export default function LeadDashboard() {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');

  useEffect(() => {
    dashboardAPI.lead()
      .then(res => setData(res.data))
      .catch(() => setError('Failed to load dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner text="Loading dashboard…" />;
  if (error)   return <div className="alert alert-error">{error}</div>;

  const { total_assigned, status_counts, total_sessions, pending_sessions, member_performance } = data;

  return (
    <div className="dashboard-container">
      <div className="page-header" style={{ color: 'white', textShadow: '0 2px 4px rgba(0,0,0,0.3)' }}>Team Lead Dashboard</div>
      <div className="page-sub" style={{ color: 'rgba(255,255,255,0.9)', textShadow: '0 1px 2px rgba(0,0,0,0.3)' }}>Your team's alumni engagement progress</div>

      {/* Enhanced Stats */}
      <div className="stat-grid">
        <div className="stat-card floating">
          <div className="stat-label">Assigned Alumni</div>
          <div className="stat-value">{total_assigned}</div>
          <div className="stat-sub">In your team</div>
        </div>
        <div className="stat-card floating" style={{ animationDelay: '0.2s' }}>
          <div className="stat-label">Completed</div>
          <div className="stat-value" style={{ color: '#16a34a' }}>
            {status_counts.completed}
          </div>
          <div className="stat-sub">Sessions done</div>
        </div>
        <div className="stat-card floating" style={{ animationDelay: '0.4s' }}>
          <div className="stat-label">Sessions</div>
          <div className="stat-value">{total_sessions}</div>
          <div className="stat-sub">{pending_sessions} pending approval</div>
        </div>
        <div className="stat-card floating" style={{ animationDelay: '0.6s' }}>
          <div className="stat-label">Interested</div>
          <div className="stat-value" style={{ color: '#d97706' }}>
            {status_counts.interested}
          </div>
          <div className="stat-sub">Ready to schedule</div>
        </div>
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 30 }}>
        {/* Status Distribution Doughnut Chart */}
        <div className="chart-container">
          <div className="chart-title">Status Distribution</div>
          <Doughnut
            data={{
              labels: Object.keys(status_counts).map(s => ALUMNI_META[s]?.label || s),
              datasets: [{
                data: Object.values(status_counts),
                backgroundColor: Object.keys(status_counts).map(s => STATUS_COLORS[s]),
                borderColor: 'rgba(255, 255, 255, 0.8)',
                borderWidth: 2,
                hoverOffset: 15
              }]
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              cutout: '60%',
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

        {/* Member Performance Bar Chart */}
        <div className="chart-container">
          <div className="chart-title">Team Member Performance</div>
          <Bar
            data={{
              labels: member_performance.map(m => m.member_name),
              datasets: [
                {
                  label: 'Completed',
                  data: member_performance.map(m => m.completed),
                  backgroundColor: '#16a34a',
                  borderColor: '#15803d',
                  borderWidth: 2,
                  borderRadius: 8,
                  barPercentage: 0.6
                },
                {
                  label: 'Pending',
                  data: member_performance.map(m => m.assigned - m.completed),
                  backgroundColor: '#e2e8f0',
                  borderColor: '#cbd5e1',
                  borderWidth: 2,
                  borderRadius: 8,
                  barPercentage: 0.6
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
        <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 14, color: 'white' }}>Status Pipeline</div>
        <div className="pipeline">
          {Object.entries(status_counts).map(([s, count]) => (
            <div key={s} className="pipeline-step" style={{ borderTop: `3px solid ${STATUS_COLORS[s]}` }}>
              <div className="count" style={{ color: STATUS_COLORS[s] }}>{count}</div>
              <div className="label">{ALUMNI_META[s]?.label || s}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Enhanced Member Performance Table */}
      <div className="card">
        <div style={{ fontWeight: 600, marginBottom: 16, color: '#1e293b' }}>Member Performance Details</div>
        {member_performance.length === 0 ? (
          <p style={{ color: '#94a3b8', fontSize: 13 }}>
            No members assigned yet. Ask your admin to assign members to your team.
          </p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #e2e8f0', color: '#1e293b', fontWeight: '600' }}>Team Member</th>
                <th style={{ padding: '12px', textAlign: 'center', borderBottom: '2px solid #e2e8f0', color: '#1e293b', fontWeight: '600' }}>Assigned</th>
                <th style={{ padding: '12px', textAlign: 'center', borderBottom: '2px solid #e2e8f0', color: '#1e293b', fontWeight: '600' }}>Completed</th>
                <th style={{ padding: '12px', textAlign: 'center', borderBottom: '2px solid #e2e8f0', color: '#1e293b', fontWeight: '600' }}>Progress</th>
              </tr>
            </thead>
            <tbody>
              {member_performance.map((m, index) => {
                const pct = m.assigned > 0 ? Math.round((m.completed / m.assigned) * 100) : 0;
                return (
                  <tr 
                    key={m.member_id} 
                    style={{ 
                      animation: `slideIn 0.5s ease-out ${index * 0.1}s both`,
                      transition: 'all 0.3s ease'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(102, 126, 234, 0.05)'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                  >
                    <td style={{ padding: '12px', fontWeight: 600, color: '#1e293b' }}>{m.member_name}</td>
                    <td style={{ padding: '12px', textAlign: 'center', color: '#64748b' }}>{m.assigned}</td>
                    <td style={{ padding: '12px', textAlign: 'center' }}>
                      <span style={{ color: '#16a34a', fontWeight: 700, fontSize: '14px' }}>
                        {m.completed}
                      </span>
                    </td>
                    <td style={{ padding: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="progress-bar" style={{ flex: 1 }}>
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
                        <span style={{ fontSize: 12, color: '#64748b', width: 34, fontWeight: '600' }}>
                          {pct}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}