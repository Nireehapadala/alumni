import React from 'react';

export function FormGroup({ label, children, error }) {
  return (
    <div className="form-group">
      <label className="form-label">
        {label}
      </label>
      {children}
      {error && (
        <div className="form-error">
          {error}
        </div>
      )}
    </div>
  );
}

export default function Modal({ show, onClose, title, children }) {
  if (!show) return null;
  
  return (
    <div 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 99999
      }}
      onClick={onClose}
    >
      <div 
        style={{
          background: 'white',
          borderRadius: '8px',
          padding: '32px',
          width: '500px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.15)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 style={{ margin: '0 0 16px 0', fontSize: '18px' }}>{title}</h2>
        <button 
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            background: 'none',
            border: 'none',
            fontSize: '20px',
            cursor: 'pointer',
            width: '24px',
            height: '24px'
          }}
          onClick={onClose}
        >
          ×
        </button>
        <div style={{ minHeight: '100px' }}>
          {children}
        </div>
      </div>
    </div>
  );
}
