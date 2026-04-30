// src/pages/Login.jsx
// Login form with demo credential shortcuts for all 4 roles.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const DEMO = [
  { label: 'Admin',       email: 'admin@alumni.edu' },
  { label: 'Faculty',     email: 'faculty@alumni.edu' },
  { label: 'Alumni',      email: 'alumni@alumni.edu' },
  { label: 'Student',     email: 'student@alumni.edu' },
];

export default function Login() {
  const { login }    = useAuth();
  const showToast    = useToast();
  const navigate     = useNavigate();
  const [email, setEmail]       = useState('admin@alumni.edu');
  const [password, setPassword] = useState('admin123');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setLoading(true);
    setError('');
    try {
      const user = await login(email.trim().toLowerCase(), password);
      showToast('Login successful');
      
      // Redirect based on user role
      if (user.role === 'admin') {
        navigate('/dashboard');
      } else if (user.role === 'faculty') {
        navigate('/faculty-dashboard');
      } else if (user.role === 'alumni') {
        navigate('/alumni-dashboard');
      } else if (user.role === 'student') {
        navigate('/student-dashboard');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        {/* Logo */}
        <div className="login-logo">
          <div style={{
            width: 48, height: 48, background: 'var(--primary-600)', borderRadius: 12,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 22, margin: '0 auto 14px', color: 'white'
          }}>
            🎓
          </div>
          <h1>Alumni Engagement System</h1>
          <p>University Alumni Management Portal</p>
        </div>

        {/* Error alert */}
        {error && <div className="alert alert-error">{error}</div>}

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              className="input"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@alumni.edu"
              autoFocus
            />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              className="input"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="•••••••"
            />
          </div>
          <button
            type="submit"
            className="btn btn-primary w-full"
            disabled={loading}
          >
            {loading ? 'Signing in…' : 'Sign In →'}
          </button>
        </form>

        {/* Demo shortcuts */}
        <div style={{
          marginTop: 24, paddingTop: 20,
          borderTop: '1px solid var(--gray-200)',
        }}>
          <p style={{ fontSize: 12, color: 'var(--gray-500)', marginBottom: 10 }}>
            Demo accounts — all use password: <code style={{ background: 'var(--gray-100)', padding: '1px 6px', borderRadius: 4 }}>admin123</code>
          </p>
          <div className="flex gap-2">
            {DEMO.map(d => (
              <button
                key={d.email}
                type="button"
                className="btn btn-secondary btn-sm flex-1"
                onClick={() => setEmail(d.email)}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}