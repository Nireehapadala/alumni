// src/components/ProfessionalLayout.jsx
// Professional layout wrapper with sidebar integration
import { useState } from 'react';
import ProfessionalSidebar from './ProfessionalSidebar';

export default function ProfessionalLayout({ children }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div style={{ 
      display: 'flex', 
      minHeight: '100vh', 
      background: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 50%, #f1f5f9 100%)',
      position: 'relative'
    }}>
      {/* Animated Background */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'linear-gradient(45deg, rgba(14, 165, 233, 0.03) 0%, rgba(147, 51, 234, 0.03) 25%, rgba(217, 119, 6, 0.03) 50%, rgba(16, 185, 129, 0.03) 75%, rgba(14, 165, 233, 0.03) 100%)',
          backgroundSize: '400% 400%',
          animation: 'gradientShift 20s ease infinite',
          zIndex: -1
        }}
      />

      {/* Sidebar */}
      <ProfessionalSidebar />

      {/* Main Content */}
      <main
        style={{
          flex: 1,
          marginLeft: '280px',
          transition: 'margin-left 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
          position: 'relative',
          overflow: 'hidden'
        }}
        className="main-content"
      >
        {/* Content with proper spacing */}
        <div
          style={{
            padding: '32px',
            maxWidth: '1400px',
            margin: '0 auto',
            animation: 'contentEntrance 0.6s ease-out'
          }}
        >
          {children}
        </div>
      </main>

      {/* Professional CSS Animations */}
      <style jsx>{`
        @keyframes gradientShift {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }

        @keyframes contentEntrance {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* Responsive adjustments */
        @media (max-width: 768px) {
          .main-content {
            margin-left: 0;
          }
        }
      `}</style>
    </div>
  );
}
