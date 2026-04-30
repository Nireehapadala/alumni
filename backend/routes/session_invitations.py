"""
routes/session_invitations.py - Session invitation management

Faculty can create session invitations to alumni
Alumni can accept or reject invitations
Students can see accepted sessions and register
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt_identity
from datetime import datetime

from extensions import db
from models import SessionInvitation, Session, Alumni, User, ActivityLog
from utils.decorators import role_required

session_invitations_bp = Blueprint('session_invitations', __name__, url_prefix='/api/session-invitations')


@session_invitations_bp.route('/', methods=['POST'])
@role_required('faculty', 'admin')
def create_invitation():
    """
    POST /api/session-invitations/
    Body: {
        "session_id": int,
        "alumni_id": int,
        "message": str (optional)
    }
    """
    try:
        data = request.get_json()
        
        session_id = data['session_id']
        alumni_id = data['alumni_id']
        message = data.get('message', '')
        
        # Validate session exists
        session = Session.query.get_or_404(session_id)
        
        # Validate alumni exists
        alumni = Alumni.query.get_or_404(alumni_id)
        
        # Check if invitation already exists
        existing = SessionInvitation.query.filter_by(
            session_id=session_id,
            alumni_id=alumni_id
        ).first()
        
        if existing:
            return jsonify({'error': 'Invitation already sent'}), 400
        
        # Create invitation
        faculty_id = get_jwt_identity()
        invitation = SessionInvitation(
            session_id=session_id,
            alumni_id=alumni_id,
            faculty_id=faculty_id
        )
        
        db.session.add(invitation)
        db.session.commit()
        
        # Log activity
        log = ActivityLog(
            user_id=faculty_id,
            action=f"Sent session invitation to {alumni.name} for session on {session.date}"
        )
        db.session.add(log)
        db.session.commit()
        
        return jsonify(invitation.to_dict()), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@session_invitations_bp.route('/<int:invitation_id>/respond', methods=['POST'])
@role_required('alumni')
def respond_to_invitation(invitation_id):
    """
    POST /api/session-invitations/<id>/respond
    Body: {
        "status": "accepted" | "rejected",
        "response_message": str (optional)
    }
    """
    try:
        data = request.get_json()
        status = data['status']
        response_message = data.get('response_message', '')
        
        if status not in ['accepted', 'rejected']:
            return jsonify({'error': 'Invalid status'}), 400
        
        invitation = SessionInvitation.query.get_or_404(invitation_id)
        
        # Check if this invitation belongs to the current alumni user
        current_user_id = get_jwt_identity()
        alumni_user = User.query.get(current_user_id)
        
        if not alumni_user or alumni_user.role != 'alumni':
            return jsonify({'error': 'Unauthorized'}), 403
        
        # Find alumni record linked to this user
        alumni_record = Alumni.query.filter_by(email=alumni_user.email).first()
        if not alumni_record or alumni_record.id != invitation.alumni_id:
            return jsonify({'error': 'Unauthorized'}), 403
        
        # Update invitation
        invitation.status = status
        invitation.response_message = response_message
        invitation.responded_at = datetime.utcnow()
        
        db.session.commit()
        
        # Update session status if accepted
        if status == 'accepted':
            session = Session.query.get(invitation.session_id)
            if session.status == 'pending':
                session.status = 'approved'
                db.session.commit()
        
        # Log activity
        log = ActivityLog(
            user_id=current_user_id,
            action=f"{status.capitalize()} session invitation for {invitation.session.topic}"
        )
        db.session.add(log)
        db.session.commit()
        
        return jsonify(invitation.to_dict()), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@session_invitations_bp.route('/my-invitations', methods=['GET'])
@role_required('alumni')
def get_my_invitations():
    """
    GET /api/session-invitations/my-invitations
    Get invitations for current alumni user
    """
    try:
        current_user_id = get_jwt_identity()
        alumni_user = User.query.get(current_user_id)
        
        if not alumni_user or alumni_user.role != 'alumni':
            return jsonify({'error': 'Unauthorized'}), 403
        
        # Find alumni record linked to this user
        alumni_record = Alumni.query.filter_by(email=alumni_user.email).first()
        if not alumni_record:
            return jsonify([]), 200
        
        invitations = SessionInvitation.query.filter_by(alumni_id=alumni_record.id).all()
        
        return jsonify([inv.to_dict() for inv in invitations]), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@session_invitations_bp.route('/sent-invitations', methods=['GET'])
@role_required('faculty', 'admin')
def get_sent_invitations():
    """
    GET /api/session-invitations/sent-invitations
    Get invitations sent by current faculty user
    """
    try:
        current_user_id = get_jwt_identity()
        
        invitations = SessionInvitation.query.filter_by(faculty_id=current_user_id).all()
        
        return jsonify([inv.to_dict() for inv in invitations]), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@session_invitations_bp.route('/session/<int:session_id>', methods=['GET'])
@role_required('faculty', 'admin')
def get_session_invitations(session_id):
    """
    GET /api/session-invitations/session/<session_id>
    Get all invitations for a specific session
    """
    try:
        invitations = SessionInvitation.query.filter_by(session_id=session_id).all()
        
        return jsonify([inv.to_dict() for inv in invitations]), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500
