// src/pages/AlumniVerificationManagement.jsx
// Team member interface for managing alumni verification
import { useState, useEffect, useCallback } from 'react';
import { alumniAPI, verificationAPI } from '../api/client';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';

export default function AlumniVerificationManagement() {
  const { addToast } = useToast();
  const [alumni, setAlumni] = useState([]);
  const [verifications, setVerifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedAlumni, setSelectedAlumni] = useState(null);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [filters, setFilters] = useState({
    status: '',
    batch: '',
    search: ''
  });

  const loadAlumni = useCallback(async () => {
    try {
      const response = await alumniAPI.list();
      setAlumni(response.data);
    } catch (error) {
      addToast('Failed to load alumni data');
    }
  }, [addToast]);

  const loadVerifications = useCallback(async () => {
    try {
      const response = await verificationAPI.list();
      setVerifications(response.data);
    } catch (error) {
      addToast('Failed to load verification data');
    }
  }, [addToast]);

  useEffect(() => {
    loadAlumni();
    loadVerifications();
  }, [loadAlumni, loadVerifications]);

  const handleGenerateVerification = async (alumniId) => {
    setLoading(true);
    try {
      await verificationAPI.generate(alumniId);
      addToast('Verification email sent successfully!');
      setShowGenerateModal(false);
      loadVerifications();
      loadAlumni(); // Refresh alumni status
    } catch (error) {
      addToast(error.response?.data?.error || 'Failed to send verification email');
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async (alumniId) => {
    setLoading(true);
    try {
      await verificationAPI.resend(alumniId);
      addToast('Verification email resent successfully!');
    } catch (error) {
      addToast(error.response?.data?.error || 'Failed to resend verification email');
    } finally {
      setLoading(false);
    }
  };

  const getVerificationStatus = (alumniId) => {
    const verification = verifications.find(v => v.alumni_id === alumniId);
    if (!verification) return 'not_started';
    return verification.status;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'verified': return 'text-success';
      case 'pending': return 'text-warning';
      case 'expired': return 'text-danger';
      default: return 'text-muted';
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'verified': return <span className="badge badge-success">Verified</span>;
      case 'pending': return <span className="badge badge-warning">Pending</span>;
      case 'expired': return <span className="badge badge-danger">Expired</span>;
      default: return <span className="badge badge-secondary">Not Started</span>;
    }
  };

  const filteredAlumni = alumni.filter(alum => {
    const verificationStatus = getVerificationStatus(alum.id);
    const matchesStatus = !filters.status || verificationStatus === filters.status;
    const matchesBatch = !filters.batch || alum.batch === filters.batch;
    const matchesSearch = !filters.search || 
      alum.name.toLowerCase().includes(filters.search.toLowerCase()) ||
      alum.email.toLowerCase().includes(filters.search.toLowerCase());
    
    return matchesStatus && matchesBatch && matchesSearch;
  });

  return (
    <div className="alumni-verification-management">
      <div className="page-header">
        <h2>Alumni Verification Management</h2>
        <p>Send verification emails and track alumni verification status</p>
      </div>

      {/* Filters */}
      <div className="card mb-4">
        <div className="card-body">
          <div className="row">
            <div className="col-md-4">
              <label className="form-label">Verification Status</label>
              <select 
                className="form-select"
                value={filters.status}
                onChange={(e) => setFilters({...filters, status: e.target.value})}
              >
                <option value="">All Status</option>
                <option value="not_started">Not Started</option>
                <option value="pending">Pending</option>
                <option value="verified">Verified</option>
                <option value="expired">Expired</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label">Batch</label>
              <select 
                className="form-select"
                value={filters.batch}
                onChange={(e) => setFilters({...filters, batch: e.target.value})}
              >
                <option value="">All Batches</option>
                {[...new Set(alumni.map(a => a.batch))].map(batch => (
                  <option key={batch} value={batch}>{batch}</option>
                ))}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label">Search</label>
              <input
                type="text"
                className="form-control"
                placeholder="Search by name or email..."
                value={filters.search}
                onChange={(e) => setFilters({...filters, search: e.target.value})}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Alumni List */}
      <div className="card">
        <div className="card-body">
          <h3 className="card-title">Alumni List</h3>
          <div className="table-responsive">
            <table className="table table-striped">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Batch</th>
                  <th>Company</th>
                  <th>Verification Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredAlumni.map(alum => {
                  const status = getVerificationStatus(alum.id);
                  return (
                    <tr key={alum.id}>
                      <td>{alum.name}</td>
                      <td>{alum.email}</td>
                      <td>{alum.batch}</td>
                      <td>{alum.company || '-'}</td>
                      <td className={getStatusColor(status)}>
                        {getStatusBadge(status)}
                      </td>
                      <td>
                        {status === 'not_started' && (
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              setSelectedAlumni(alum);
                              setShowGenerateModal(true);
                            }}
                          >
                            Send Verification
                          </button>
                        )}
                        {status === 'pending' && (
                          <button
                            className="btn btn-warning btn-sm"
                            onClick={() => handleResendVerification(alum.id)}
                            disabled={loading}
                          >
                            Resend Email
                          </button>
                        )}
                        {status === 'verified' && (
                          <span className="text-success">
                            <i className="fas fa-check-circle"></i> Verified
                          </span>
                        )}
                        {status === 'expired' && (
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => {
                              setSelectedAlumni(alum);
                              setShowGenerateModal(true);
                            }}
                          >
                            Regenerate
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Verification History */}
      <div className="card mt-4">
        <div className="card-body">
          <h3 className="card-title">Recent Verification Activity</h3>
          <div className="table-responsive">
            <table className="table table-sm">
              <thead>
                <tr>
                  <th>Alumni</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Sent Date</th>
                  <th>Verified Date</th>
                </tr>
              </thead>
              <tbody>
                {verifications.slice(0, 10).map(verification => (
                  <tr key={verification.id}>
                    <td>{verification.alumni_name}</td>
                    <td>{verification.alumni_email}</td>
                    <td>{getStatusBadge(verification.status)}</td>
                    <td>{verification.sent_date ? new Date(verification.sent_date).toLocaleDateString() : '-'}</td>
                    <td>{verification.verified_date ? new Date(verification.verified_date).toLocaleDateString() : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Generate Verification Modal */}
      <Modal
        title="Send Verification Email"
        show={showGenerateModal}
        onClose={() => setShowGenerateModal(false)}
      >
        {selectedAlumni && (
          <div>
            <div className="alert alert-info">
              <h5>Alumni Information</h5>
              <p><strong>Name:</strong> {selectedAlumni.name}</p>
              <p><strong>Email:</strong> {selectedAlumni.email}</p>
              <p><strong>Batch:</strong> {selectedAlumni.batch}</p>
            </div>
            
            <div className="alert alert-warning">
              <h5>What happens next?</h5>
              <ul>
                <li>A verification email will be sent to {selectedAlumni.email}</li>
                <li>The email contains a secure verification link</li>
                <li>Alumni can verify their identity and submit preferences</li>
                <li>Verification status will be updated automatically</li>
              </ul>
            </div>

            <div className="d-flex justify-content-between">
              <button
                className="btn btn-secondary"
                onClick={() => setShowGenerateModal(false)}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={() => handleGenerateVerification(selectedAlumni.id)}
                disabled={loading}
              >
                {loading ? 'Sending...' : 'Send Verification Email'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
