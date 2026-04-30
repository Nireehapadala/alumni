// src/pages/AlumniVerification.jsx
// Alumni verification page for trust system - allows alumni to verify authenticity and submit preferences
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { verificationAPI } from '../api/client';
import { useToast } from '../context/ToastContext';
import Spinner from '../components/Spinner';

export default function AlumniVerification() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [alumni, setAlumni] = useState(null);
  const [error, setError] = useState('');
  const [isVerified, setIsVerified] = useState(false);

  const [formData, setFormData] = useState({
    preferred_time: '',
    preferred_topics: '',
    mode_preference: 'both',
    interested_in_sessions: 'yes'
  });

  useEffect(() => {
    if (token) {
      loadVerification();
    }
  }, [token, loadVerification]);

  const loadVerification = async () => {
    try {
      setLoading(true);
      const res = await verificationAPI.verify(token);
      setAlumni(res.data.alumni);
      setVerification(res.data.verification);
      setIsVerified(res.data.verification.is_verified);
      
      // Pre-fill form if data exists
      if (res.data.verification.is_verified) {
        setFormData({
          preferred_time: res.data.verification.preferred_time || '',
          preferred_topics: res.data.verification.preferred_topics || '',
          mode_preference: res.data.verification.mode_preference || 'both',
          interested_in_sessions: res.data.verification.interested_in_sessions || 'yes'
        });
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid verification link');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      await verificationAPI.submit(token, formData);
      setIsVerified(true);
      addToast('Verification completed successfully! Thank you for confirming your availability.');
      
      // Refresh data
      await loadVerification();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit verification');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '100vh',
        flexDirection: 'column'
      }}>
        <Spinner text="Loading verification..." />
        <p style={{ marginTop: 20, color: '#666' }}>Please wait while we verify your information...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '100vh',
        flexDirection: 'column',
        padding: '20px'
      }}>
        <div style={{
          background: '#fff',
          padding: '40px',
          borderRadius: '12px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
          maxWidth: '500px',
          width: '100%',
          textAlign: 'center'
        }}>
          <div style={{
            width: 60, height: 60, background: '#f44336', borderRadius: '50%',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 24, margin: '0 auto 20px', color: 'white'
          }}>
            ×
          </div>
          <h2 style={{ color: '#333', marginBottom: 16 }}>Verification Failed</h2>
          <p style={{ color: '#666', marginBottom: 24 }}>{error}</p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
            <button
              onClick={() => window.location.reload()}
              className="btn btn-primary"
            >
              Try Again
            </button>
            <button
              onClick={() => navigate('/')}
              className="btn btn-secondary"
            >
              Go to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isVerified) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '100vh',
        flexDirection: 'column',
        padding: '20px'
      }}>
        <div style={{
          background: '#fff',
          padding: '40px',
          borderRadius: '12px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
          maxWidth: '600px',
          width: '100%',
          textAlign: 'center'
        }}>
          <div style={{
            width: 60, height: 60, background: '#4caf50', borderRadius: '50%',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 24, margin: '0 auto 20px', color: 'white'
          }}>
            û
          </div>
          <h2 style={{ color: '#333', marginBottom: 16 }}>Verification Complete!</h2>
          <p style={{ color: '#666', marginBottom: 24 }}>
            Thank you, <strong>{alumni.name}</strong>! Your verification has been completed successfully.
          </p>
          
          <div style={{
            background: '#f5f5f5',
            padding: '20px',
            borderRadius: '8px',
            marginBottom: 24,
            textAlign: 'left'
          }}>
            <h4 style={{ color: '#333', marginBottom: 12 }}>Your Information:</h4>
            <p><strong>Name:</strong> {alumni.name}</p>
            <p><strong>Batch:</strong> {alumni.batch}</p>
            <p><strong>Email:</strong> {alumni.email}</p>
            {formData.preferred_time && <p><strong>Preferred Time:</strong> {formData.preferred_time}</p>}
            {formData.preferred_topics && <p><strong>Topics:</strong> {formData.preferred_topics}</p>}
            {formData.mode_preference && <p><strong>Mode:</strong> {formData.mode_preference}</p>}
          </div>
          
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
            <button
              onClick={() => navigate('/')}
              className="btn btn-primary"
            >
              Go to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center', 
      minHeight: '100vh',
      flexDirection: 'column',
      padding: '20px',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
    }}>
      <div style={{
        background: '#fff',
        padding: '40px',
        borderRadius: '12px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
        maxWidth: '600px',
        width: '100%'
      }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            width: 60, height: 60, background: '#4caf50', borderRadius: '12px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 24, margin: '0 auto 16px', color: 'white'
          }}>
            û
          </div>
          <h1 style={{ color: '#333', marginBottom: 8 }}>Alumni Verification</h1>
          <p style={{ color: '#666', fontSize: 16 }}>
            Confirm your authenticity and share your availability
          </p>
        </div>

        {/* Alumni Info */}
        <div style={{
          background: '#f8f9fa',
          padding: '20px',
          borderRadius: '8px',
          marginBottom: 24
        }}>
          <h3 style={{ color: '#333', marginBottom: 12, fontSize: 16 }}>Your Information</h3>
          <p style={{ margin: '4px 0', color: '#666' }}><strong>Name:</strong> {alumni.name}</p>
          <p style={{ margin: '4px 0', color: '#666' }}><strong>Batch:</strong> {alumni.batch}</p>
          <p style={{ margin: '4px 0', color: '#666' }}><strong>Email:</strong> {alumni.email}</p>
          {alumni.company && <p style={{ margin: '4px 0', color: '#666' }}><strong>Company:</strong> {alumni.company}</p>}
          {alumni.job_role && <p style={{ margin: '4px 0', color: '#666' }}><strong>Role:</strong> {alumni.job_role}</p>}
        </div>

        {/* Trust Message */}
        <div style={{
          background: '#e3f2fd',
          border: '1px solid #2196f3',
          padding: '16px',
          borderRadius: '8px',
          marginBottom: 24
        }}>
          <p style={{ margin: 0, color: '#1976d2', fontSize: 14 }}>
            <strong>Trust & Security:</strong> This verification confirms your identity as a genuine alumnus. 
            Your information will only be used for coordinating guest lectures and academic sessions.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          {error && <div className="alert alert-error" style={{ marginBottom: 20 }}>{error}</div>}

          <div className="form-group" style={{ marginBottom: 20 }}>
            <label className="form-label" style={{ display: 'block', marginBottom: 8, fontWeight: 600, color: '#333' }}>
              Preferred Time for Sessions *
            </label>
            <input
              className="input"
              type="text"
              value={formData.preferred_time}
              onChange={(e) => handleInputChange('preferred_time', e.target.value)}
              placeholder="e.g., Weekdays 6-8 PM, Weekends Only"
              required
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid #ddd',
                borderRadius: '6px',
                fontSize: 14
              }}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 20 }}>
            <label className="form-label" style={{ display: 'block', marginBottom: 8, fontWeight: 600, color: '#333' }}>
              Preferred Topics *
            </label>
            <textarea
              className="input"
              value={formData.preferred_topics}
              onChange={(e) => handleInputChange('preferred_topics', e.target.value)}
              placeholder="e.g., Machine Learning, Web Development, Career Guidance, Industry Trends"
              required
              rows={3}
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid #ddd',
                borderRadius: '6px',
                fontSize: 14,
                resize: 'vertical'
              }}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 24 }}>
            <label className="form-label" style={{ display: 'block', marginBottom: 8, fontWeight: 600, color: '#333' }}>
              Preferred Session Mode *
            </label>
            <select
              className="input"
              value={formData.mode_preference}
              onChange={(e) => handleInputChange('mode_preference', e.target.value)}
              required
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid #ddd',
                borderRadius: '6px',
                fontSize: 14
              }}
            >
              <option value="">Select preference</option>
              <option value="online">Online Only</option>
              <option value="offline">Offline Only</option>
              <option value="both">Both Online & Offline</option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 24 }}>
            <label className="form-label" style={{ display: 'block', marginBottom: 8, fontWeight: 600, color: '#333' }}>
              Interested in Taking Sessions? *
            </label>
            <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
              <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="interested_in_sessions"
                  value="yes"
                  checked={formData.interested_in_sessions === 'yes'}
                  onChange={(e) => handleInputChange('interested_in_sessions', e.target.value)}
                  style={{ marginRight: 8 }}
                />
                <span style={{ fontSize: 14 }}>Yes, I'm interested in taking sessions</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="interested_in_sessions"
                  value="no"
                  checked={formData.interested_in_sessions === 'no'}
                  onChange={(e) => handleInputChange('interested_in_sessions', e.target.value)}
                  style={{ marginRight: 8 }}
                />
                <span style={{ fontSize: 14 }}>No, not interested at this time</span>
              </label>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
            style={{
              width: '100%',
              padding: '14px',
              background: '#4caf50',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              fontSize: 16,
              fontWeight: 600,
              cursor: submitting ? 'not-allowed' : 'pointer',
              opacity: submitting ? 0.7 : 1
            }}
          >
            {submitting ? 'Submitting...' : 'Complete Verification'}
          </button>
        </form>

        {/* Footer */}
        <div style={{ textAlign: 'center', marginTop: 24, paddingTop: 20, borderTop: '1px solid #eee' }}>
          <p style={{ color: '#666', fontSize: 12, margin: 0 }}>
            By completing this verification, you agree to be contacted for guest lecture opportunities.
          </p>
        </div>
      </div>
    </div>
  );
}
