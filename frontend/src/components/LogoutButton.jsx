// src/components/LogoutButton.jsx
// Simple logout button component
import { useAuth } from '../context/AuthContext';

export default function LogoutButton() {
  const { logout } = useAuth();
  
  return (
    <button
      onClick={logout}
      style={{
        position: 'fixed',
        top: '10px',
        left: '10px',
        background: '#dc3545',
        color: 'white',
        border: 'none',
        padding: '8px 16px',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '12px',
        zIndex: '9999'
      }}
    >
      Logout
    </button>
  );
}
