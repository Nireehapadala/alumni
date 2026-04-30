// src/App.jsx
// Root application shell.
// Handles: auth gate, role-based dashboard selection, page routing via state.
import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

// Pages
import Login          from './pages/Login';
import LandingPage    from './pages/LandingPage';
import AdminDashboard from './pages/AdminDashboard';
import AlumniList     from './pages/AlumniBatchView';
import Sessions       from './pages/Sessions';
import Remuneration   from './pages/Remuneration';
import Reports        from './pages/Reports';
import Users          from './pages/Users';
import Teams          from './pages/TeamsSimple';
import ActivityLogs   from './pages/ActivityLogs';
import AlumniVerification from './pages/AlumniVerification';
import AlumniVerificationManagement from './pages/AlumniVerificationManagement';

// Components
import ProfessionalLayout from './components/ProfessionalLayout';
import LogoutButton from './components/LogoutButton';
import Spinner  from './components/Spinner';

// Protected route wrapper component
function AppShell({ children }) {
  const { user, loading } = useAuth();

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center" style={{ minHeight: '100vh' }}>
        <Spinner text="Restoring session" />
      </div>
    );
  }

  // Not logged in - redirect to login
  if (!user) {
    return <Login />;
  }

  return (
    <ProfessionalLayout>
      <LogoutButton />
      {children}
    </ProfessionalLayout>
  );
}

// ── Root export ───────────────────────────────────────────────────────────────
export default function App() {
  return (
    <Router>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/landing" element={<LandingPage />} />
            <Route path="/verify/:token" element={<AlumniVerification />} />
            
            {/* Protected routes with sidebar */}
            <Route path="/dashboard" element={<AppShell><AdminDashboard /></AppShell>} />
            <Route path="/admin-dashboard" element={<AppShell><AdminDashboard /></AppShell>} />
            
            {/* Other routes */}
            <Route path="/alumni" element={<AppShell><AlumniList /></AppShell>} />
            <Route path="/sessions" element={<AppShell><Sessions /></AppShell>} />
            <Route path="/remuneration" element={<AppShell><Remuneration /></AppShell>} />
            <Route path="/reports" element={<AppShell><Reports /></AppShell>} />
            <Route path="/users" element={<AppShell><Users /></AppShell>} />
            <Route path="/teams" element={<AppShell><Teams /></AppShell>} />
            <Route path="/logs" element={<AppShell><ActivityLogs /></AppShell>} />
            <Route path="/verification" element={<AppShell><AlumniVerificationManagement /></AppShell>} />
            
            {/* Fallback */}
            <Route path="*" element={<AppShell><AdminDashboard /></AppShell>} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </Router>
  );
}