"""
teams.py - Team management routes for batch-based assignment system
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import db, Team, TeamMember, User, Alumni, ActivityLog
from utils.decorators import role_required

teams_bp = Blueprint('teams', __name__, url_prefix='/api/teams')

@teams_bp.route('/', methods=['GET'])
@jwt_required()
@role_required('admin', 'lead', 'member')
def list_teams():
    """Get all teams with their members"""
    teams = Team.query.all()
    return jsonify([team.to_dict() for team in teams])

@teams_bp.route('/', methods=['POST'])
@jwt_required()
@role_required('admin')
def create_team():
    """Create a new team with team lead"""
    print("=== TEAM CREATION START ===")
    data = request.get_json()
    print(f"📤 Received data: {data}")
    
    # Validate required fields
    if not data.get('name') or not data.get('team_lead_id'):
        print("❌ Validation failed: missing required fields")
        return jsonify({'error': 'Team name and team lead are required'}), 400
    
    print(f"✅ Required fields present - name: {data.get('name')}, team_lead_id: {data.get('team_lead_id')}")
    
    # Check if team lead exists (any user can be team lead)
    team_lead = User.query.get(data['team_lead_id'])
    print(f"Team lead query result: {team_lead}")
    if team_lead:
        print(f"Team lead details - ID: {team_lead.id}, Name: {team_lead.name}, Role: {team_lead.role}")
    
    if not team_lead:
        print("Invalid team lead selected - user not found")
        return jsonify({'error': 'Team lead user not found'}), 400
    
    # Check if team name already exists
    existing_team = Team.query.filter_by(name=data['name']).first()
    print(f"🔍 Existing team check: {existing_team}")
    if existing_team:
        print("❌ Team name already exists")
        return jsonify({'error': 'Team name already exists'}), 400
    
    # Allow any user as team lead
    print("Creating team - allowing any user as team lead")
    
    try:
        print("🏗️ Creating team object...")
        team = Team(
            name=data['name'],
            description=data.get('description', ''),
            team_lead_id=data['team_lead_id'],
            assigned_batch=data.get('assigned_batch')
        )
        print(f"✅ Team object created: {team}")
        
        print("💾 Adding team to database...")
        db.session.add(team)
        print("🔄 Committing transaction...")
        db.session.commit()
        print(f"✅ Team committed to database with ID: {team.id}")
        
        # Log the action
        user_id = get_jwt_identity()
        print(f"👤 Creating activity log for user {user_id}...")
        log = ActivityLog(
            user_id=user_id,
            action=f"Created team '{team.name}' with team lead '{team_lead.name}'"
        )
        db.session.add(log)
        db.session.commit()
        print("✅ Activity log created")
        
        team_dict = team.to_dict()
        print(f"📤 Returning team data: {team_dict}")
        return jsonify(team_dict), 201
        
    except Exception as e:
        print(f"❌ Exception occurred: {str(e)}")
        print("🔄 Rolling back database transaction...")
        db.session.rollback()
        print("❌ Rollback completed")
        return jsonify({'error': f'Failed to create team: {str(e)}'}), 500

@teams_bp.route('/<int:team_id>', methods=['GET'])
@jwt_required()
@role_required('admin')
def get_team(team_id):
    """Get specific team with details"""
    team = Team.query.get_or_404(team_id)
    return jsonify(team.to_dict())

@teams_bp.route('/<int:team_id>', methods=['PUT'])
@jwt_required()
@role_required('admin')
def update_team(team_id):
    """Update team details"""
    team = Team.query.get_or_404(team_id)
    data = request.get_json()
    
    try:
        if 'name' in data:
            # Check if new name conflicts with existing team
            existing = Team.query.filter_by(name=data['name']).first()
            if existing and existing.id != team_id:
                return jsonify({'error': 'Team name already exists'}), 400
            team.name = data['name']
        
        if 'description' in data:
            team.description = data['description']
        
        if 'assigned_batch' in data:
            team.assigned_batch = data['assigned_batch']
        
        db.session.commit()
        
        # Log the action
        user_id = get_jwt_identity()
        log = ActivityLog(
            user_id=user_id,
            action=f"Updated team '{team.name}'"
        )
        db.session.add(log)
        db.session.commit()
        
        return jsonify(team.to_dict())
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Failed to update team: {str(e)}'}), 500

@teams_bp.route('/<int:team_id>', methods=['DELETE'])
@jwt_required()
@role_required('admin')
def delete_team(team_id):
    """Delete a team and all its members"""
    print(f"=== TEAM DELETION START ===")
    team = Team.query.get_or_404(team_id)
    print(f"Team to delete: {team.name} (ID: {team.id})")
    
    try:
        # First, delete all team members
        team_members = TeamMember.query.filter_by(team_id=team_id).all()
        print(f"Found {len(team_members)} team members to remove")
        
        for member in team_members:
            print(f"Removing member: {member.user.name if member.user else 'Unknown'}")
            db.session.delete(member)
        
        # Delete the team
        print(f"Deleting team: {team.name}")
        db.session.delete(team)
        
        # Log the action
        user_id = get_jwt_identity()
        log = ActivityLog(
            user_id=user_id,
            action=f"Deleted team '{team.name}' and removed all members"
        )
        db.session.add(log)
        
        db.session.commit()
        print(f"Team {team.name} deleted successfully")
        
        return jsonify({'message': f'Team "{team.name}" deleted successfully'}), 200
        
    except Exception as e:
        print(f"Error deleting team: {str(e)}")
        db.session.rollback()
        return jsonify({'error': f'Failed to delete team: {str(e)}'}), 500

@teams_bp.route('/<int:team_id>/members', methods=['POST'])
@jwt_required()
@role_required('admin')
def add_team_member(team_id):
    """Add a member to a team"""
    team = Team.query.get_or_404(team_id)
    data = request.get_json()
    
    if not data.get('user_id'):
        return jsonify({'error': 'User ID is required'}), 400
    
    # Check if user exists and is a member
    user = User.query.get(data['user_id'])
    if not user or user.role != 'member':
        return jsonify({'error': 'Invalid team member selected'}), 400
    
    # Check if user is already in a team
    existing_membership = TeamMember.query.filter_by(user_id=data['user_id']).first()
    if existing_membership:
        return jsonify({'error': 'User is already in a team'}), 400
    
    # Check if team already has 3 members (excluding lead)
    member_count = TeamMember.query.filter_by(team_id=team_id).count()
    if member_count >= 3:
        return jsonify({'error': 'Team already has maximum members (3 members + 1 lead)'}), 400
    
    try:
        team_member = TeamMember(team_id=team_id, user_id=data['user_id'])
        db.session.add(team_member)
        db.session.commit()
        
        # Log the action
        user_id = get_jwt_identity()
        log = ActivityLog(
            user_id=user_id,
            action=f"Added '{user.name}' as member to team '{team.name}'"
        )
        db.session.add(log)
        db.session.commit()
        
        return jsonify(team_member.to_dict()), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Failed to add team member: {str(e)}'}), 500

@teams_bp.route('/<int:team_id>/members/<int:member_id>', methods=['DELETE'])
@jwt_required()
@role_required('admin')
def remove_team_member(team_id, member_id):
    """Remove a member from a team"""
    team = Team.query.get_or_404(team_id)
    team_member = TeamMember.query.get_or_404(member_id)
    
    if team_member.team_id != team_id:
        return jsonify({'error': 'Member does not belong to this team'}), 400
    
    try:
        user_name = team_member.user.name
        db.session.delete(team_member)
        db.session.commit()
        
        # Log the action
        user_id = get_jwt_identity()
        log = ActivityLog(
            user_id=user_id,
            action=f"Removed '{user_name}' from team '{team.name}'"
        )
        db.session.add(log)
        db.session.commit()
        
        return jsonify({'message': 'Team member removed successfully'})
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Failed to remove team member: {str(e)}'}), 500



@teams_bp.route('/available-users', methods=['GET'])
@jwt_required()
@role_required('admin')
def get_available_users():
    """Get available users for team creation"""
    # Get all users for team lead selection (any user can be team lead)
    all_users = User.query.all()
    
    # Get users not currently leading a team (for traditional lead selection)
    leads_in_teams = db.session.query(Team.team_lead_id).distinct().all()
    leads_in_teams_ids = [lead[0] for lead in leads_in_teams]
    
    available_leads = User.query.filter(
        User.role == 'lead',
        ~User.id.in_(leads_in_teams_ids)
    ).all()
    
    # Get available team members (not currently in any team)
    members_in_teams = db.session.query(TeamMember.user_id).distinct().all()
    members_in_teams_ids = [member[0] for member in members_in_teams]
    
    available_members = User.query.filter(
        User.role == 'member',
        ~User.id.in_(members_in_teams_ids)
    ).all()
    
    return jsonify({
        'all_users': [user.to_dict() for user in all_users],  # All users for team lead selection
        'leads': [user.to_dict() for user in available_leads],  # Traditional leads
        'members': [user.to_dict() for user in available_members]  # Available members
    })

@teams_bp.route('/users-with-passwords', methods=['GET'])
@jwt_required()
@role_required('admin')
def get_users_with_passwords():
    """Get all users with their credentials (admin only)"""
    # Get all users except admin
    users = User.query.filter(User.role != 'admin').all()
    
    users_with_credentials = []
    for user in users:
        user_dict = user.to_dict()
        # Add default password info (since passwords are hashed)
        user_dict['default_password'] = 'password123'  # Common default password
        user_dict['password_hash'] = user.password_hash[:20] + '...'  # Show partial hash
        user_dict['needs_reset'] = True  # Flag that password needs reset
        users_with_credentials.append(user_dict)
    
    return jsonify(users_with_credentials)

@teams_bp.route('/reset-user-password/<int:user_id>', methods=['POST'])
@jwt_required()
@role_required('admin')
def reset_user_password(user_id):
    """Reset user password to default (admin only)"""
    user = User.query.get_or_404(user_id)
    
    # Don't allow resetting admin passwords
    if user.role == 'admin':
        return jsonify({'error': 'Cannot reset admin password'}), 403
    
    try:
        # Set default password
        user.set_password('password123')
        db.session.commit()
        
        # Log the action
        current_user_id = get_jwt_identity()
        log = ActivityLog(
            user_id=current_user_id,
            action=f"Reset password for user '{user.name}' ({user.email})"
        )
        db.session.add(log)
        db.session.commit()
        
        return jsonify({
            'message': f'Password reset successfully for {user.name}',
            'user': user.to_dict(),
            'new_password': 'password123'
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Failed to reset password: {str(e)}'}), 500

