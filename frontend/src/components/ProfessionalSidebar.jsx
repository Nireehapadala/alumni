// src/components/ProfessionalSidebar.jsx
// Professional sidebar component with modern design and smooth animations
import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProfessionalSidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [activeItem, setActiveItem] = useState('');
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
      if (window.innerWidth < 768) {
        setIsCollapsed(true);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    // Set active item based on current path
    const path = location.pathname;
    if (path === '/dashboard' || path.includes('-dashboard')) setActiveItem('dashboard');
    else if (path === '/analytics') setActiveItem('analytics');
    else if (path === '/alumni') setActiveItem('alumni');
    else if (path === '/sessions') setActiveItem('sessions');
    else if (path.includes('mentorship')) setActiveItem('mentorship');
    else if (path === '/attendance') setActiveItem('attendance');
    else if (path === '/reports') setActiveItem('reports');
    else if (path === '/teams') setActiveItem('teams');
    else if (path === '/verification') setActiveItem('verification');
    else if (path === '/remuneration') setActiveItem('remuneration');
    else setActiveItem('dashboard');
  }, [location]);

  const handleNavigation = (path, item) => {
    setActiveItem(item);
    navigate(path);
    if (isMobile) {
      setIsCollapsed(true);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const getNavigationItems = () => {
    if (user?.role === 'admin') {
      return [
        { id: 'dashboard', label: 'Dashboard', icon: '', path: '/dashboard' },
        { id: 'analytics', label: 'Analytics', icon: '', path: '/analytics' },
        { id: 'alumni', label: 'Alumni', icon: '', path: '/alumni' },
        { id: 'sessions', label: 'Sessions', icon: '', path: '/sessions' },
        { id: 'teams', label: 'Teams', icon: '', path: '/teams' },
        { id: 'verification', label: 'Verification', icon: '', path: '/verification' },
        { id: 'remuneration', label: 'Remuneration', icon: '', path: '/remuneration' },
        { id: 'reports', label: 'Reports', icon: '', path: '/reports' },
      ];
    } else if (user?.role === 'faculty') {
      return [
        { id: 'dashboard', label: 'Dashboard', icon: '', path: '/dashboard' },
        { id: 'sessions', label: 'Sessions', icon: '', path: '/sessions' },
        { id: 'alumni', label: 'Alumni', icon: '', path: '/alumni' },
        { id: 'attendance', label: 'Attendance', icon: '', path: '/sessions' },
      ];
    } else if (user?.role === 'alumni') {
      return [
        { id: 'dashboard', label: 'Dashboard', icon: '', path: '/dashboard' },
        { id: 'sessions', label: 'Invitations', icon: '', path: '/sessions' },
        { id: 'mentorship', label: 'Mentorship', icon: '', path: '/dashboard' },
      ];
    } else if (user?.role === 'student') {
      return [
        { id: 'dashboard', label: 'Dashboard', icon: '', path: '/dashboard' },
        { id: 'sessions', label: 'Sessions', icon: '', path: '/sessions' },
        { id: 'mentorship', label: 'Mentorship', icon: '', path: '/dashboard' },
      ];
    }

    return [
      { id: 'dashboard', label: 'Dashboard', icon: '', path: '/dashboard' },
    ];
  };

  const navigationItems = getNavigationItems();

  return (
    <>
      {/* Mobile Overlay */}
      {isMobile && !isCollapsed && (
        <div
          className="sidebar-overlay"
          onClick={() => setIsCollapsed(true)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            zIndex: 999,
            animation: 'fadeIn 0.3s ease-out'
          }}
        />
      )}

      {/* Sidebar */}
      <div
        className={`professional-sidebar ${isCollapsed ? 'collapsed' : ''} ${isMobile ? 'mobile' : ''}`}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          bottom: 0,
          width: isCollapsed ? (isMobile ? 0 : '80px') : '280px',
          background: 'linear-gradient(180deg, #1a1a1a 0%, #2d2d2d 50%, #404040 100%)',
          borderRight: '1px solid rgba(255, 255, 255, 0.1)',
          boxShadow: '4px 0 20px rgba(0, 0, 0, 0.15), 0 0 20px rgba(147, 51, 234, 0.3)',
          zIndex: 1000,
          transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
          transform: isCollapsed && isMobile ? 'translateX(-100%)' : 'translateX(0)',
          overflow: 'hidden',
          backdropFilter: 'blur(20px)'
        }}
      >
        {/* Animated Background Gradient */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'linear-gradient(45deg, rgba(14, 165, 233, 0.1) 0%, rgba(147, 51, 234, 0.1) 25%, rgba(217, 119, 6, 0.1) 50%, rgba(16, 185, 129, 0.1) 75%, rgba(14, 165, 233, 0.1) 100%)',
            backgroundSize: '400% 400%',
            animation: 'gradientShift 15s ease infinite',
            zIndex: -1
          }}
        />

        {/* Header */}
        <div
          className="sidebar-header"
          style={{
            padding: isCollapsed ? '20px 16px' : '32px 24px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
            position: 'relative',
            background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.1) 0%, rgba(147, 51, 234, 0.1) 100%)',
            animation: 'headerGlow 4s ease-in-out infinite alternate'
          }}
        >
          {/* Logo */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: isCollapsed ? '0' : '12px',
              justifyContent: isCollapsed ? 'center' : 'flex-start'
            }}
          >
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '20px',
                color: 'white',
                fontWeight: 'bold',
                boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)',
                animation: 'logoGlow 3s ease-in-out infinite alternate'
              }}
            >
              ð
            </div>
            {!isCollapsed && (
              <div>
                <h3
                  style={{
                    color: 'white',
                    fontSize: '18px',
                    fontWeight: '800',
                    margin: '0 0 4px 0',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                    animation: 'titleGlow 3s ease-in-out infinite alternate'
                  }}
                >
                  Alumni Portal
                </h3>
                <p
                  style={{
                    color: 'rgba(255, 255, 255, 0.7)',
                    fontSize: '11px',
                    margin: 0,
                    fontWeight: '600',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    animation: 'subtitlePulse 2s ease-in-out infinite'
                  }}
                >
                  {user?.role || 'User'}
                </p>
              </div>
            )}
          </div>

          {/* Toggle Button */}
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            style={{
              position: 'absolute',
              top: isCollapsed ? '20px' : '32px',
              right: isCollapsed ? '20px' : '24px',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              borderRadius: '8px',
              width: '32px',
              height: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: 'white',
              fontSize: '16px',
              transition: 'all 0.3s ease',
              backdropFilter: 'blur(10px)'
            }}
            onMouseEnter={(e) => {
              e.target.style.background = 'rgba(255, 255, 255, 0.2)';
              e.target.style.transform = 'scale(1.1)';
            }}
            onMouseLeave={(e) => {
              e.target.style.background = 'rgba(255, 255, 255, 0.1)';
              e.target.style.transform = 'scale(1)';
            }}
          >
            {isCollapsed ? 'â' : 'â'}
          </button>
        </div>

        {/* Navigation */}
        <nav
          style={{
            padding: isCollapsed ? '16px 12px' : '24px 16px',
            flex: 1,
            overflowY: 'auto'
          }}
        >
          {navigationItems.map((item, index) => (
            <button
              key={item.id}
              onClick={() => handleNavigation(item.path, item.id)}
              className={`sidebar-nav-item ${activeItem === item.id ? 'active' : ''}`}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: isCollapsed ? '0' : '12px',
                padding: isCollapsed ? '12px 8px' : '14px 16px',
                marginBottom: '8px',
                background: activeItem === item.id 
                  ? 'linear-gradient(135deg, rgba(14, 165, 233, 0.2) 0%, rgba(147, 51, 234, 0.2) 100%)'
                  : 'transparent',
                border: activeItem === item.id 
                  ? '1px solid rgba(14, 165, 233, 0.3)'
                  : '1px solid transparent',
                borderRadius: '12px',
                color: activeItem === item.id ? 'white' : 'rgba(255, 255, 255, 0.7)',
            cursor: 'pointer',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                position: 'relative',
                overflow: 'hidden',
                justifyContent: isCollapsed ? 'center' : 'flex-start',
                animation: `navItemEntrance 0.4s ease-out ${index * 0.1}s both`
              }}
              onMouseEnter={(e) => {
                if (activeItem !== item.id) {
                  e.target.style.background = 'rgba(255, 255, 255, 0.05)';
                  e.target.style.transform = 'translateX(4px)';
                  e.target.style.color = 'white';
                }
              }}
              onMouseLeave={(e) => {
                if (activeItem !== item.id) {
                  e.target.style.background = 'transparent';
                  e.target.style.transform = 'translateX(0)';
                  e.target.style.color = 'rgba(255, 255, 255, 0.7)';
                }
              }}
            >
              {/* Shimmer Effect */}
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: '-100%',
                  width: '100%',
                  height: '100%',
                  background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.1), transparent)',
                  transition: 'left 0.6s'
                }}
                onMouseEnter={(e) => {
                  e.target.style.left = '100%';
                }}
              />

              {/* Icon */}
              <span
                style={{
                  fontSize: '20px',
                  minWidth: '20px',
                  textAlign: 'center',
                  animation: activeItem === item.id ? 'iconPulse 2s ease-in-out infinite' : 'none'
                }}
              >
                {item.icon}
              </span>

              {/* Label */}
              {!isCollapsed && (
                <span
                  style={{
                    fontSize: '14px',
                    fontWeight: '600',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {item.label}
                </span>
              )}

              {/* Active Indicator */}
              {activeItem === item.id && (
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '3px',
                    height: '20px',
                    background: 'linear-gradient(180deg, #667eea, #764ba2)',
                    borderRadius: '0 2px 2px 0',
                    animation: 'indicatorGlow 2s ease-in-out infinite alternate'
                  }}
                />
              )}
            </button>
          ))}
        </nav>

        {/* User Section */}
        {!isCollapsed && (
          <div
            style={{
              padding: '16px',
              borderTop: '1px solid rgba(255, 255, 255, 0.1)',
              background: 'rgba(0, 0, 0, 0.2)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                marginBottom: '12px'
              }}
            >
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontWeight: 'bold',
                  fontSize: '14px'
                }}
              >
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div style={{ flex: 1 }}>
                <div
                  style={{
                    color: 'white',
                    fontSize: '14px',
                    fontWeight: '600',
                    marginBottom: '2px'
                  }}
                >
                  {user?.name || 'User'}
                </div>
                <div
                  style={{
                    color: 'rgba(255, 255, 255, 0.6)',
                    fontSize: '12px'
                  }}
                >
                  {user?.email || ''}
                </div>
              </div>
            </div>
            <button
              onClick={handleLogout}
              style={{
                width: '100%',
                padding: '10px',
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                borderRadius: '8px',
                color: '#ef4444',
                fontSize: '12px',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                textTransform: 'uppercase',
                letterSpacing: '0.05em'
              }}
              onMouseEnter={(e) => {
                e.target.style.background = 'rgba(239, 68, 68, 0.2)';
                e.target.style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={(e) => {
                e.target.style.background = 'rgba(239, 68, 68, 0.1)';
                e.target.style.transform = 'translateY(0)';
              }}
            >
              Logout
            </button>
          </div>
        )}
      </div>

      {/* Add CSS Animations */}
      <style jsx>{`
        @keyframes gradientShift {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }

        @keyframes headerGlow {
          from { background-position: 0% 50%; }
          to { background-position: 100% 50%; }
        }

        @keyframes titleGlow {
          from { filter: brightness(1); }
          to { filter: brightness(1.2); }
        }

        @keyframes logoGlow {
          from { filter: brightness(1) hue-rotate(0deg); }
          to { filter: brightness(1.2) hue-rotate(10deg); }
        }

        @keyframes subtitlePulse {
          0%, 100% { opacity: 0.7; }
          50% { opacity: 1; }
        }

        @keyframes navItemEntrance {
          from {
            opacity: 0;
            transform: translateX(-20px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @keyframes iconPulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.1); }
        }

        @keyframes indicatorGlow {
          from { opacity: 0.7; }
          to { opacity: 1; }
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        .sidebar-overlay {
          animation: fadeIn 0.3s ease-out;
        }
      `}</style>
    </>
  );
}
