// src/pages/LandingPage.jsx
// Professional University Alumni Engagement System Landing Page
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function LandingPage() {
  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeRole, setActiveRole] = useState('student');

  // Demo credentials
  const demoCredentials = {
    student: { email: 'student@alumni.edu', password: 'student123' },
    alumni: { email: 'alumni@alumni.edu', password: 'alumni123' },
    faculty: { email: 'faculty@alumni.edu', password: 'faculty123' },
    admin: { email: 'admin@alumni.edu', password: 'admin123' }
  };

  const handleQuickLogin = async (role) => {
    const creds = demoCredentials[role];
    setEmail(creds.email);
    setPassword(creds.password);
    await handleLogin(creds.email, creds.password);
  };

  const handleLogin = async (emailValue, passwordValue) => {
    setLoading(true);
    setError('');
    try {
      await login(emailValue.trim().toLowerCase(), passwordValue);
      addToast('Login successful');
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    handleLogin(email, password);
  };

  return (
    <div className="landing-page">
      {/* Hero Section */}
      <section className="hero">
        <div className="hero-content">
          <div className="university-logo">
            <div className="logo-circle">
              <span className="logo-icon">ð</span>
            </div>
            <h1 className="university-name">Digital Alumni Engagement System</h1>
            <p className="university-subtitle">University Alumni Management Portal</p>
          </div>
          
          <div className="hero-description">
            <h2>Digital Alumni Engagement & Mentorship Platform</h2>
            <p>
              Connect students with alumni through structured sessions, 
              personalized mentorship, and comprehensive feedback systems. 
              Built for modern educational institutions.
            </p>
          </div>
        </div>
        
        <div className="hero-visual">
          <div className="feature-cards">
            <div className="feature-card">
              <div className="feature-icon">ð</div>
              <h3>3-Role System</h3>
              <p>Students, Alumni, and Faculty with specialized dashboards</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">ô</div>
              <h3>Session Workflow</h3>
              <p>From invitation to attendance tracking and feedback</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">ê</div>
              <h3>Mentorship Program</h3>
              <p>Direct student-alumni connections for guidance</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features">
        <div className="container">
          <h2 className="section-title">Complete Student-Alumni-Faculty Ecosystem</h2>
          
          <div className="features-grid">
            <div className="feature-item">
              <div className="feature-number">01</div>
              <h3>Student Dashboard</h3>
              <p>Browse sessions, register for events, request mentorship, and submit feedback</p>
            </div>
            
            <div className="feature-item">
              <div className="feature-number">02</div>
              <h3>Alumni Portal</h3>
              <p>Accept session invitations, respond to mentorship requests, and manage availability</p>
            </div>
            
            <div className="feature-item">
              <div className="feature-number">03</div>
              <h3>Faculty Control</h3>
              <p>Create sessions, send invitations, track attendance, and generate reports</p>
            </div>
            
            <div className="feature-item">
              <div className="feature-number">04</div>
              <h3>Session Workflow</h3>
              <p>Complete lifecycle from invitation to attendance tracking and feedback collection</p>
            </div>
            
            <div className="feature-item">
              <div className="feature-number">05</div>
              <h3>Mentorship Program</h3>
              <p>Direct student-alumni connections with scheduling and progress tracking</p>
            </div>
            
            <div className="feature-item">
              <div className="feature-number">06</div>
              <h3>Analytics & Insights</h3>
              <p>Comprehensive reporting on sessions, mentorship, and engagement metrics</p>
            </div>
          </div>
        </div>
      </section>

      {/* Login Section */}
      <section className="login-section">
        <div className="container">
          <div className="login-container">
            <div className="login-info">
              <h2>Access Your Dashboard</h2>
              <p>
                Choose your role below to access your personalized dashboard. 
                Each role has specific tools and permissions designed for their needs.
              </p>
              
              <div className="role-descriptions">
                <div className="role-desc">
                  <strong>Student:</strong> Browse sessions, register for events, request mentorship, submit feedback
                </div>
                <div className="role-desc">
                  <strong>Alumni:</strong> Accept session invitations, respond to mentorship requests, manage availability
                </div>
                <div className="role-desc">
                  <strong>Faculty:</strong> Create sessions, send invitations, track attendance, generate reports
                </div>
                <div className="role-desc">
                  <strong>Admin:</strong> System administration, user management, comprehensive analytics
                </div>
              </div>
            </div>
            
            <div className="login-form-container">
              <div className="role-tabs">
                <button
                  className={`role-tab ${activeRole === 'student' ? 'active' : ''}`}
                  onClick={() => setActiveRole('student')}
                >
                  Student
                </button>
                <button
                  className={`role-tab ${activeRole === 'alumni' ? 'active' : ''}`}
                  onClick={() => setActiveRole('alumni')}
                >
                  Alumni
                </button>
                <button
                  className={`role-tab ${activeRole === 'faculty' ? 'active' : ''}`}
                  onClick={() => setActiveRole('faculty')}
                >
                  Faculty
                </button>
                <button
                  className={`role-tab ${activeRole === 'admin' ? 'active' : ''}`}
                  onClick={() => setActiveRole('admin')}
                >
                  Admin
                </button>
              </div>
              
              <form onSubmit={handleSubmit} className="login-form">
                {error && <div className="alert alert-error">{error}</div>}
                
                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <input
                    className="input"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@alumni.edu"
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Password</label>
                  <input
                    className="input"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="â¢â¢â¢â¢â¢â¢"
                    required
                  />
                </div>
                
                <button
                  type="submit"
                  className="btn btn-primary w-full"
                  disabled={loading}
                >
                  {loading ? 'Signing inâ¦' : 'Sign In â'}
                </button>
              </form>
              
              <div className="demo-section">
                <p className="demo-text">
                  Quick demo access
                </p>
                <div className="demo-buttons">
                  <button
                    className="btn btn-outline"
                    onClick={() => handleQuickLogin('student')}
                  >
                    Student Demo
                  </button>
                  <button
                    className="btn btn-outline"
                    onClick={() => handleQuickLogin('alumni')}
                  >
                    Alumni Demo
                  </button>
                  <button
                    className="btn btn-outline"
                    onClick={() => handleQuickLogin('faculty')}
                  >
                    Faculty Demo
                  </button>
                  <button
                    className="btn btn-outline"
                    onClick={() => handleQuickLogin('admin')}
                  >
                    Admin Demo
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="container">
          <div className="footer-content">
            <div className="footer-section">
              <h4>System Features</h4>
              <ul>
                <li>Role-based dashboards</li>
                <li>Alumni verification system</li>
                <li>Session management</li>
                <li>Team collaboration</li>
                <li>Real-time tracking</li>
                <li>Remuneration management</li>
              </ul>
            </div>
            
            <div className="footer-section">
              <h4>For Universities</h4>
              <ul>
                <li>Eliminate Excel sheets</li>
                <li>Improve coordination</li>
                <li>Build alumni trust</li>
                <li>Track engagement metrics</li>
                <li>Ensure accountability</li>
                <li>Scale university-wide</li>
              </ul>
            </div>
            
            <div className="footer-section">
              <h4>For Alumni</h4>
              <ul>
                <li>Secure verification</li>
                <li>Flexible scheduling</li>
                <li>Topic preferences</li>
                <li>Mode selection</li>
                <li>Professional growth</li>
                <li>Give back to community</li>
              </ul>
            </div>
            
            <div className="footer-section">
              <h4>Contact</h4>
              <ul>
                <li>ð alumni@university.edu</li>
                <li>ô +1-234-567-8900</li>
                <li>ê University Campus</li>
                <li>Office Hours: 9AM-5PM</li>
              </ul>
            </div>
          </div>
          
          <div className="footer-bottom">
            <p>&copy; 2024 Digital Alumni Engagement System. All rights reserved.</p>
            <p>Built with â¤ for better alumni engagement.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
