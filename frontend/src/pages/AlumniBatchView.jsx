// Alumni Batch View - Shows alumni grouped by batch with team assignments
import React, { useState, useEffect, useCallback } from 'react';
import { alumniAPI, teamsAPI } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Spinner from '../components/Spinner';
import EmailSender from '../components/EmailSender';

export default function AlumniBatchView() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [alumni, setAlumni] = useState([]);
  const [teams, setTeams] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedBatch, setSelectedBatch] = useState('');

  // Email sender state
  const [showEmailSender, setShowEmailSender] = useState(false);
  const [selectedAlumni, setSelectedAlumni] = useState(null);
  const [selectedAlumniList, setSelectedAlumniList] = useState([]);

  
  // Load data with role-based filtering
  const load = useCallback(async () => {
    setLoading(true);
    try {
      console.log('Loading alumni data for user:', user);
      console.log('User ID:', user.id, 'Role:', user.role);
      
      let alumniRes;
      
      // Role-based data loading
      if (user.role === 'admin') {
        // Admin sees all alumni
        console.log('Loading all alumni (admin)');
        alumniRes = await alumniAPI.list();
      } else if (user.role === 'lead') {
        // Team lead sees only their assigned alumni
        console.log('Loading assigned alumni for team lead ID:', user.id);
        alumniRes = await alumniAPI.list({ lead_id: user.id });
      } else if (user.role === 'member') {
        // Team member sees only their assigned alumni
        console.log('Loading assigned alumni for team member ID:', user.id);
        alumniRes = await alumniAPI.list({ member_id: user.id });
      } else {
        // Fallback to empty
        console.log('Unknown role, loading empty data');
        alumniRes = { data: [] };
      }

      const [teamsRes, batchesRes] = await Promise.all([
        teamsAPI.list().catch(err => {
          console.error('Teams API error:', err);
          // If team lead can't access teams, set empty array
          return { data: [] };
        }),
        alumniAPI.getBatches(),
      ]);
      
      console.log('Teams loaded successfully:', teamsRes.data?.length, 'teams');
      console.log('User ID:', user.id, 'User Role:', user.role);
      
      setAlumni(alumniRes.data || []);
      setTeams(teamsRes.data || []);
      setBatches(batchesRes.data || []);
    } catch (error) {
      console.error('Failed to load data:', error);
      addToast('Failed to load alumni data');
    } finally {
      setLoading(false);
    }
  }, [user, addToast]);

  useEffect(() => { load(); }, [load]);

  // Remove duplicates and group alumni by batch with filtering
  const groupAlumniByBatch = () => {
    const grouped = {};
    
    // Filter alumni by selected batch
    const filteredAlumni = selectedBatch 
      ? alumni.filter(alum => alum.batch === selectedBatch)
      : alumni;
    
    // Remove duplicates based on email and name
    const uniqueAlumni = [];
    const seen = new Set();
    
    filteredAlumni.forEach(alum => {
      const key = `${alum.email?.toLowerCase()}_${alum.name?.toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        uniqueAlumni.push(alum);
      }
    });
    
    uniqueAlumni.forEach(alum => {
      const batch = alum.batch;
      if (batch && !grouped[batch]) {
        grouped[batch] = [];
      }
      if (batch) {
        grouped[batch].push(alum);
      }
    });
    
    // Sort batches in yyyy-yy format
    const sortedBatches = Object.keys(grouped).sort((a, b) => {
      // Extract years and compare
      const aYear = parseInt(a.split('-')[0]);
      const bYear = parseInt(b.split('-')[0]);
      return bYear - aYear; // Descending order (newest first)
    });
    
    const batchGroups = sortedBatches.map(batch => ({
      name: batch,
      alumni: grouped[batch],
      count: grouped[batch].length,
      // Find assigned team for this batch
      assignedTeam: teams.find(team => team.assigned_batch === batch)
    }));
    
    // For team leads, only show batches assigned to their teams
    if (user.role === 'lead') {
      return batchGroups.filter(batch => batch.assignedTeam && 
        String(batch.assignedTeam.team_lead_id) === String(user.id));
    }
    
    // For team members, only show alumni assigned to them
    if (user.role === 'member') {
      return batchGroups.map(batch => ({
        ...batch,
        alumni: batch.alumni.filter(alum => String(alum.assigned_member_id) === String(user.id))
      })).filter(batch => batch.alumni.length > 0);
    }
    
    return batchGroups;
  };

  // Format batch name to yyyy-yy
  const formatBatchName = (batch) => {
    if (!batch) return batch;
    
    // If already in yyyy-yy format, return as is
    if (batch.match(/^\d{4}-\d{2}$/)) {
      return batch;
    }
    
    // If in yyyy format, convert to yyyy-yy
    if (batch.match(/^\d{4}$/)) {
      const year = batch;
      const nextYear = (parseInt(year) + 1).toString().slice(-2);
      return `${year}-${nextYear}`;
    }
    
    return batch; // Return as is if no pattern matches
  };

  // Handle member assignment directly like status update
  const handleMemberAssignment = async (id, memberId) => {
    try {
      await alumniAPI.assign(id, { member_id: parseInt(memberId) });
      addToast('Member assignment updated');
      
      // Update local state to avoid double loading
      setAlumni(prev => prev.map(a => {
        if (a.id === id) {
          const assignedMember = teams
            .filter(team => String(team.team_lead_id) === String(user.id))
            .flatMap(team => team.team_members || [])
            .find(member => String(member.user_id) === String(memberId));
          
          return {
            ...a,
            assigned_member_id: parseInt(memberId),
            team_member_name: assignedMember?.user_name || null
          };
        }
        return a;
      }));
    } catch (error) {
      console.error('Member assignment error:', error);
      const errorMessage = error.response?.data?.error || 'Failed to assign member';
      addToast(errorMessage, 'error');
    }
  };

  // Handle batch-wise team allocation
  const handleBatchAllocate = async (batchName) => {
    if (!batchName) {
      addToast('Cannot allocate empty batch', 'error');
      return;
    }

    // Find available teams that can handle this batch
    const availableTeams = teams.filter(team => !team.assigned_batch);
    
    if (availableTeams.length === 0) {
      addToast('No available teams. Please create a team first.', 'error');
      return;
    }

    // Find alumni in this batch
    const batchAlumni = alumni.filter(alum => alum.batch === batchName);
    
    if (batchAlumni.length === 0) {
      addToast('No alumni found in this batch', 'error');
      return;
    }

    // Use the first available team
    const selectedTeam = availableTeams[0];
    
    if (!window.confirm(`Allocate ${batchAlumni.length} alumni from batch ${formatBatchName(batchName)} to team "${selectedTeam.name}"?`)) {
      return;
    }

    try {
      // Update team to assign this batch
      await teamsAPI.update(selectedTeam.id, { assigned_batch: batchName });
      
      // Assign all alumni in this batch to the team
      const assignPromises = batchAlumni.map(alum => {
        const payload = {
          lead_id: selectedTeam.team_lead_id,
          member_id: selectedTeam.team_members?.[0]?.user_id || null
        };
        return alumniAPI.assign(alum.id, payload);
      });

      await Promise.all(assignPromises);
      
      addToast(`Successfully allocated ${batchAlumni.length} alumni from batch ${formatBatchName(batchName)} to team "${selectedTeam.name}"`);
      load(); // Refresh data
    } catch (error) {
      console.error('Batch allocation failed:', error);
      addToast('Failed to allocate batch to team', 'error');
    }
  };

  // Handle status change
  const handleStatusChange = async (id, status) => {
    try {
      console.log('=== STATUS UPDATE DEBUG ===');
      console.log(`Alumni ID: ${id}`);
      console.log(`New Status: ${status}`);
      console.log(`User ID: ${user.id}`);
      console.log(`User Role: ${user.role}`);
      
      const alum = alumni.find(a => a.id === id);
      if (alum) {
        console.log(`Alumni Name: ${alum.name}`);
        console.log(`Alumni Assigned Member ID: ${alum.assigned_member_id}`);
        console.log(`Alumni Assigned Team Lead ID: ${alum.assigned_team_lead_id}`);
      }
      
      await alumniAPI.updateStatus(id, status);
      addToast('Status updated successfully');
      setAlumni(prev => prev.map(a => a.id === id ? { ...a, status } : a));
    } catch (error) {
      console.error('Status update error:', error);
      console.error('Error response:', error.response);
      const errorMessage = error.response?.data?.error || 'Failed to update status';
      addToast(errorMessage, 'error');
      
      // If it's an authorization error, log the user info for debugging
      if (error.response?.status === 403) {
        console.error('Authorization error - User:', user);
        console.error('User ID:', user.id);
        console.error('User Role:', user.role);
      }
    }
  };

  if (loading) return <Spinner />;

  const batchGroups = groupAlumniByBatch();

  return (
    <div style={{ padding: '20px' }}>
      <div style={{ marginBottom: '30px' }}>
        <h1>Alumni Records - {user.role === 'admin' ? 'All Alumni' : user.role === 'lead' ? 'My Team Alumni' : 'My Assigned Alumni'}</h1>
        <p style={{ color: '#666' }}>
          {user.role === 'admin' ? 'All alumni grouped by batch with team assignments' :
           user.role === 'lead' ? 'Alumni assigned to your team, grouped by batch' :
           'Alumni assigned to you, grouped by batch'}
        </p>
      </div>

      {/* Batch Filter - Only show for admin */}
      {user.role === 'admin' && (
        <div style={{ 
          backgroundColor: '#f8f9fa', 
          padding: '20px', 
          borderRadius: '8px', 
          marginBottom: '30px',
          border: '1px solid #ddd'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px', flexWrap: 'wrap' }}>
            <div style={{ fontWeight: 'bold', fontSize: '16px' }}>
              Filter by Batch:
            </div>
            <select
              value={selectedBatch}
              onChange={(e) => setSelectedBatch(e.target.value)}
              style={{
                padding: '8px 12px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                fontSize: '14px',
                minWidth: '200px'
              }}
            >
              <option value="">All Batches</option>
              {batches.map(batch => (
                <option key={batch} value={batch}>
                  {formatBatchName(batch)}
                </option>
              ))}
            </select>
            {selectedBatch && (
              <div>
                {user.role === 'admin' && (
                  <button
                    onClick={() => handleBatchAllocate(selectedBatch)}
                    style={{
                      backgroundColor: '#28a745',
                      color: 'white',
                      padding: '8px 16px',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '14px',
                      fontWeight: 'bold'
                    }}
                  >
                    ALLOCATE BATCH TO TEAM
                  </button>
                )}
                <button
                  onClick={() => setSelectedBatch('')}
                  style={{
                    backgroundColor: '#6c757d',
                    color: 'white',
                    padding: '8px 16px',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '14px'
                  }}
                >
                  Clear Filter
                </button>
              </div>
            )}
            {selectedBatch && (
              <div style={{ marginTop: '10px', fontSize: '14px', color: '#666' }}>
                Showing alumni from batch: <strong>{formatBatchName(selectedBatch)}</strong>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Statistics */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
        gap: '20px', 
        marginBottom: '30px' 
      }}>
        <div style={{ 
          padding: '20px', 
          backgroundColor: '#f8f9fa', 
          borderRadius: '8px', 
          textAlign: 'center' 
        }}>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#007bff' }}>
            {alumni.length}
          </div>
          <div style={{ color: '#666' }}>
            {user.role === 'admin' ? 'Total Alumni' : user.role === 'lead' ? 'My Alumni' : 'My Alumni'}
          </div>
        </div>
        <div style={{ 
          padding: '20px', 
          backgroundColor: '#f8f9fa', 
          borderRadius: '8px', 
          textAlign: 'center' 
        }}>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#28a745' }}>
            {batchGroups.length}
          </div>
          <div style={{ color: '#666' }}>Batches</div>
        </div>
        {user.role === 'admin' && (
          <div style={{ 
            padding: '20px', 
            backgroundColor: '#f8f9fa', 
            borderRadius: '8px', 
            textAlign: 'center' 
          }}>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#ffc107' }}>
              {teams.length}
            </div>
            <div style={{ color: '#666' }}>Teams</div>
          </div>
        )}
      </div>

      {/* Batch Groups */}
      <div style={{ display: 'grid', gap: '30px' }}>
        {batchGroups.map(batch => (
          <div key={batch.name} style={{
            border: '1px solid #ddd',
            borderRadius: '8px',
            overflow: 'hidden'
          }}>
            {/* Batch Header */}
            <div style={{
              backgroundColor: '#007bff',
              color: 'white',
              padding: '15px 20px',
              fontWeight: 'bold',
              fontSize: '18px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  {formatBatchName(batch.name)} ({batch.count} alumni)
                </div>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  {batch.assignedTeam ? (
                    <div style={{ 
                      backgroundColor: 'rgba(255,255,255,0.2)', 
                      padding: '5px 10px', 
                      borderRadius: '4px',
                      fontSize: '14px'
                    }}>
                      Team: {batch.assignedTeam.name}
                    </div>
                  ) : (
                    <div style={{ 
                      backgroundColor: 'rgba(255,255,255,0.2)', 
                      padding: '5px 10px', 
                      borderRadius: '4px',
                      fontSize: '14px'
                    }}>
                      Not Assigned
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Alumni List */}
            <div style={{ padding: '20px' }}>
              {batch.alumni.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#666', padding: '20px' }}>
                  No alumni in this batch
                </div>
              ) : (
                <div style={{ display: 'grid', gap: '15px' }}>
                  {batch.alumni.map(alum => (
                    <div key={alum.id} style={{
                      border: '1px solid #eee',
                      borderRadius: '6px',
                      padding: '15px',
                      backgroundColor: '#fafafa'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                        <div style={{ flex: 1 }}>
                          <h4 style={{ margin: '0 0 5px 0', color: '#333' }}>
                            {alum.name}
                          </h4>
                          <div style={{ fontSize: '14px', color: '#666', marginBottom: '5px' }}>
                            {alum.email}
                          </div>
                          <div style={{ fontSize: '14px', color: '#666', marginBottom: '5px' }}>
                            {alum.phone}
                          </div>
                          <div style={{ fontSize: '14px', color: '#666', marginBottom: '10px' }}>
                            {alum.company} - {alum.job_role}
                          </div>
                          
                          {/* Assignment Info */}
                          <div style={{ display: 'flex', gap: '15px', alignItems: 'center', marginBottom: '10px' }}>
                            {alum.team_lead_name && (
                              <div style={{ fontSize: '12px', padding: '4px 8px', backgroundColor: '#e9ecef', borderRadius: '4px' }}>
                                Lead: {alum.team_lead_name}
                              </div>
                            )}
                            {alum.team_member_name && (
                              <div style={{ fontSize: '12px', padding: '4px 8px', backgroundColor: '#e9ecef', borderRadius: '4px' }}>
                                Member: {alum.team_member_name}
                              </div>
                            )}
                            {batch.assignedTeam && (
                              <div style={{ fontSize: '12px', padding: '4px 8px', backgroundColor: '#d4edda', borderRadius: '4px', color: '#155724' }}>
                                Team: {batch.assignedTeam.name}
                              </div>
                            )}
                          </div>
                          
                          {/* Status */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span style={{ fontSize: '12px', fontWeight: 'bold' }}>Status:</span>
                            <select
                              value={alum.status}
                              onChange={(e) => handleStatusChange(alum.id, e.target.value)}
                              style={{
                                padding: '4px 8px',
                                border: '1px solid #ddd',
                                borderRadius: '4px',
                                fontSize: '12px'
                              }}
                            >
                              <option value="not_contacted">Not Contacted</option>
                              <option value="contacted">Contacted</option>
                              <option value="interested">Interested</option>
                              <option value="confirmed">Confirmed</option>
                              <option value="completed">Completed</option>
                            </select>
                          </div>
                        </div>
                        
                        {/* Action buttons */}
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          {/* Email button */}
                          {alum.email && (
                            <button
                              onClick={() => {
                                setSelectedAlumni(alum);
                                setShowEmailSender(true);
                              }}
                              style={{
                                padding: '6px 12px',
                                border: '1px solid #007bff',
                                borderRadius: '4px',
                                backgroundColor: '#007bff',
                                color: 'white',
                                fontSize: '12px',
                                cursor: 'pointer'
                              }}
                              title={`Send email to ${alum.name}`}
                            >
                              Email
                            </button>
                          )}
                          
                          {/* Member assignment dropdown for team leads */}
                          {user.role === 'lead' && batch.assignedTeam && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <span style={{ fontSize: '12px', fontWeight: 'bold' }}>Assign:</span>
                              <select
                                value={alum.assigned_member_id || ''}
                                onChange={(e) => handleMemberAssignment(alum.id, e.target.value)}
                                style={{
                                  padding: '4px 8px',
                                  border: '1px solid #ddd',
                                  borderRadius: '4px',
                                  fontSize: '12px'
                                }}
                              >
                                {teams
                                  .filter(team => String(team.team_lead_id) === String(user.id))
                                  .flatMap(team => team.team_members || [])
                                  .map(member => (
                                    <option key={member.id} value={member.user_id}>
                                      {member.user_name}
                                    </option>
                                  ))}
                              </select>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Email Sender Modal */}
      <EmailSender
        isOpen={showEmailSender}
        onClose={() => {
          setShowEmailSender(false);
          setSelectedAlumni(null);
          setSelectedAlumniList([]);
        }}
        alumni={selectedAlumni}
        alumniList={selectedAlumniList}
      />
    </div>
  );
}
