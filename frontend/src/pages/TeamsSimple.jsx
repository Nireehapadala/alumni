// Enhanced Teams page - guaranteed to work with full features
import { useState, useEffect } from 'react';
import { teamsAPI } from '../api/client';
import { useToast } from '../context/ToastContext';

export default function TeamsSimple() {
  const [teams, setTeams] = useState([]);
  const [users, setUsers] = useState([]);
  const [availableMembers, setAvailableMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [showMemberForm, setShowMemberForm] = useState(false);
  const { addToast } = useToast();

  // Form states
  const [teamForm, setTeamForm] = useState({
    name: '',
    description: '',
    team_lead_id: '',
    assigned_batch: ''
  });

  const [memberForm, setMemberForm] = useState({
    user_id: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [teamsRes, usersRes] = await Promise.all([
        teamsAPI.list(),
        teamsAPI.getAvailableUsers()
      ]);
      setTeams(teamsRes.data);
      setUsers(usersRes.data.all_users || []);
      setAvailableMembers(usersRes.data.members || []);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const createTeam = async () => {
    if (!teamForm.name || !teamForm.team_lead_id) {
      addToast('Team name and team lead are required', 'error');
      return;
    }

    try {
      console.log('Creating team:', teamForm);
      const response = await teamsAPI.create(teamForm);
      console.log('Team created:', response.data);
      addToast('Team created successfully!');
      
      // Reset form
      setTeamForm({
        name: '',
        description: '',
        team_lead_id: '',
        assigned_batch: ''
      });
      setShowCreateForm(false);
      loadData(); // Refresh data
    } catch (error) {
      console.error('Failed to create team:', error);
      addToast(error.response?.data?.error || 'Failed to create team', 'error');
    }
  };

  const deleteTeam = async (teamId) => {
    if (!window.confirm('Delete this team and all its members?')) return;
    
    try {
      await teamsAPI.delete(teamId);
      addToast('Team deleted successfully!');
      loadData(); // Refresh teams
    } catch (error) {
      console.error('Failed to delete team:', error);
      addToast('Failed to delete team', 'error');
    }
  };

  const addMember = async () => {
    if (!selectedTeam || !memberForm.user_id) {
      addToast('Please select a member to add', 'error');
      return;
    }

    try {
      await teamsAPI.addMember(selectedTeam.id, { user_id: memberForm.user_id });
      addToast('Member added successfully!');
      
      setMemberForm({ user_id: '' });
      setShowMemberForm(false);
      setSelectedTeam(null);
      loadData(); // Refresh data
    } catch (error) {
      console.error('Failed to add member:', error);
      addToast(error.response?.data?.error || 'Failed to add member', 'error');
    }
  };

  const removeMember = async (teamId, memberId, memberName) => {
    if (!window.confirm(`Remove ${memberName} from this team?`)) return;
    
    try {
      await teamsAPI.removeMember(teamId, memberId);
      addToast('Member removed successfully!');
      loadData(); // Refresh teams
    } catch (error) {
      console.error('Failed to remove member:', error);
      addToast('Failed to remove member', 'error');
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div style={{ padding: '20px' }}>
      <h1>Team Management</h1>
      
      <button
        onClick={() => setShowCreateForm(true)}
        style={{
          backgroundColor: 'blue',
          color: 'white',
          padding: '15px 30px',
          border: 'none',
          borderRadius: '5px',
          fontSize: '16px',
          cursor: 'pointer',
          marginBottom: '20px'
        }}
      >
        CREATE NEW TEAM
      </button>

      {/* Create Team Form */}
      {showCreateForm && (
        <div style={{
          border: '1px solid #ccc',
          padding: '20px',
          borderRadius: '8px',
          marginBottom: '20px',
          backgroundColor: '#f0f8ff'
        }}>
          <h3>Create New Team</h3>
          
          <div style={{ marginBottom: '15px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
              Team Name *
            </label>
            <input
              type="text"
              value={teamForm.name}
              onChange={(e) => setTeamForm({...teamForm, name: e.target.value})}
              placeholder="Enter team name"
              style={{
                width: '100%',
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px'
              }}
            />
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
              Description
            </label>
            <textarea
              value={teamForm.description}
              onChange={(e) => setTeamForm({...teamForm, description: e.target.value})}
              placeholder="Team description (optional)"
              rows={3}
              style={{
                width: '100%',
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px'
              }}
            />
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
              Team Lead *
            </label>
            <select
              value={teamForm.team_lead_id}
              onChange={(e) => setTeamForm({...teamForm, team_lead_id: e.target.value})}
              style={{
                width: '100%',
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px'
              }}
            >
              <option value="">Select team lead</option>
              {users.map(user => (
                <option key={user.id} value={user.id}>
                  {user.name} ({user.email}) - {user.role}
                </option>
              ))}
            </select>
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
              Assigned Batch
            </label>
            <input
              type="text"
              value={teamForm.assigned_batch}
              onChange={(e) => setTeamForm({...teamForm, assigned_batch: e.target.value})}
              placeholder="e.g., 2024-28"
              style={{
                width: '100%',
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px'
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={createTeam}
              style={{
                backgroundColor: 'green',
                color: 'white',
                padding: '10px 20px',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              CREATE TEAM
            </button>
            <button
              onClick={() => setShowCreateForm(false)}
              style={{
                backgroundColor: 'gray',
                color: 'white',
                padding: '10px 20px',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              CANCEL
            </button>
          </div>
        </div>
      )}

      {/* Add Member Form */}
      {showMemberForm && selectedTeam && (
        <div style={{
          border: '1px solid #ccc',
          padding: '20px',
          borderRadius: '8px',
          marginBottom: '20px',
          backgroundColor: '#f0fff0'
        }}>
          <h3>Add Member to {selectedTeam.name}</h3>
          
          <div style={{ marginBottom: '15px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
              Select Member *
            </label>
            <select
              value={memberForm.user_id}
              onChange={(e) => setMemberForm({...memberForm, user_id: e.target.value})}
              style={{
                width: '100%',
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px'
              }}
            >
              <option value="">Select member to add</option>
              {availableMembers.map(member => (
                <option key={member.id} value={member.id}>
                  {member.name} ({member.email})
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={addMember}
              style={{
                backgroundColor: 'blue',
                color: 'white',
                padding: '10px 20px',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              ADD MEMBER
            </button>
            <button
              onClick={() => {
                setShowMemberForm(false);
                setSelectedTeam(null);
                setMemberForm({ user_id: '' });
              }}
              style={{
                backgroundColor: 'gray',
                color: 'white',
                padding: '10px 20px',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              CANCEL
            </button>
          </div>
        </div>
      )}

      {/* Teams List */}
      <div style={{ display: 'grid', gap: '20px' }}>
        {teams.length === 0 ? (
          <div>No teams created yet</div>
        ) : (
          teams.map(team => (
            <div
              key={team.id}
              style={{
                border: '1px solid #ccc',
                padding: '20px',
                borderRadius: '8px',
                backgroundColor: '#f9f9f9'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '15px' }}>
                <div>
                  <h3 style={{ margin: 0 }}>{team.name}</h3>
                  <p style={{ margin: '5px 0', color: '#666' }}>{team.description}</p>
                  <p><strong>Lead:</strong> {team.team_lead_name}</p>
                  <p><strong>Batch:</strong> {team.assigned_batch || 'None'}</p>
                </div>
                <button
                  onClick={() => deleteTeam(team.id)}
                  style={{
                    backgroundColor: 'red',
                    color: 'white',
                    padding: '8px 16px',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
                >
                  DELETE TEAM
                </button>
              </div>

              <div style={{ marginBottom: '15px' }}>
                <strong>Team Members ({team.member_count || 0}):</strong>
                {team.team_members && team.team_members.length > 0 ? (
                  <div style={{ marginTop: '10px' }}>
                    {team.team_members.map(member => (
                      <div key={member.id} style={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center',
                        padding: '5px 10px',
                        backgroundColor: '#e9ecef',
                        borderRadius: '4px',
                        marginBottom: '5px'
                      }}>
                        <span>{member.user_name || 'Unknown Member'} (ID: {member.user_id})</span>
                        <button
                          onClick={() => removeMember(team.id, member.id, member.user_name || 'Unknown')}
                          style={{
                            backgroundColor: 'orange',
                            color: 'white',
                            padding: '4px 8px',
                            border: 'none',
                            borderRadius: '3px',
                            cursor: 'pointer',
                            fontSize: '12px'
                          }}
                        >
                          REMOVE
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ color: '#666', fontStyle: 'italic' }}>No members yet</p>
                )}
              </div>

              <button
                onClick={() => {
                  setSelectedTeam(team);
                  setShowMemberForm(true);
                }}
                style={{
                  backgroundColor: 'green',
                  color: 'white',
                  padding: '8px 16px',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                ADD MEMBER
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
