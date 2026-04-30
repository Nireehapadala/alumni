"""
routes/registrations.py - Session registration management

Students can register for sessions
Faculty can view registrations
Track attendance status
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt_identity

from extensions import db
from models import SessionRegistration, Session, User, ActivityLog
from utils.decorators import role_required

registrations_bp = Blueprint('registrations', __name__, url_prefix='/api/registrations')


@registrations_bp.route('/', methods=['POST'])
@role_required('student')
def register_for_session():
    """
    POST /api/registrations/
    Body: {
        "session_id": int
    }
    """
    try:
        data = request.get_json()
        session_id = data['session_id']
        
        # Validate session exists and is approved
        session = Session.query.get_or_404(session_id)
        if session.status != 'approved':
            return jsonify({'error': 'Session is not available for registration'}), 400
        
        # Check if already registered
        student_id = get_jwt_identity()
        existing = SessionRegistration.query.filter_by(
            session_id=session_id,
            student_id=student_id
        ).first()
        
        if existing:
            return jsonify({'error': 'Already registered for this session'}), 400
        
        # Create registration
        registration = SessionRegistration(
            session_id=session_id,
            student_id=student_id
        )
        
        db.session.add(registration)
        db.session.commit()
        
        # Log activity
        log = ActivityLog(
            user_id=student_id,
            action=f"Registered for session: {session.topic}"
        )
        db.session.add(log)
        db.session.commit()
        
        return jsonify(registration.to_dict()), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@registrations_bp.route('/<int:registration_id>', methods=['DELETE'])
@role_required('student')
def cancel_registration(registration_id):
    """
    DELETE /api/registrations/<id>
    Cancel session registration
    """
    try:
        registration = SessionRegistration.query.get_or_404(registration_id)
        
        # Check ownership
        student_id = get_jwt_identity()
        if registration.student_id != student_id:
            return jsonify({'error': 'Unauthorized'}), 403
        
        # Check if session hasn't started yet
        session = Session.query.get(registration.session_id)
        if session.status == 'completed':
            return jsonify({'error': 'Cannot cancel registration for completed session'}), 400
        
        # Update status
        registration.status = 'cancelled'
        db.session.commit()
        
        # Log activity
        log = ActivityLog(
            user_id=student_id,
            action=f"Cancelled registration for session: {session.topic}"
        )
        db.session.add(log)
        db.session.commit()
        
        return jsonify(registration.to_dict()), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@registrations_bp.route('/my-registrations', methods=['GET'])
@role_required('student')
def get_my_registrations():
    """
    GET /api/registrations/my-registrations
    Get registrations for current student
    """
    try:
        student_id = get_jwt_identity()
        
        registrations = SessionRegistration.query.filter_by(student_id=student_id).all()
        
        return jsonify([reg.to_dict() for reg in registrations]), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@registrations_bp.route('/session/<int:session_id>', methods=['GET'])
@role_required('faculty', 'admin')
def get_session_registrations(session_id):
    """
    GET /api/registrations/session/<session_id>
    Get all registrations for a specific session
    """
    try:
        registrations = SessionRegistration.query.filter_by(session_id=session_id).all()
        
        return jsonify([reg.to_dict() for reg in registrations]), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@registrations_bp.route('/available-sessions', methods=['GET'])
@role_required('student')
def get_available_sessions():
    """
    GET /api/registrations/available-sessions
    Get sessions available for student registration
    """
    try:
        # Get approved sessions that haven't completed yet
        sessions = Session.query.filter_by(status='approved').all()
        
        available_sessions = []
        for session in sessions:
            # Check if student is already registered
            student_id = get_jwt_identity()
            existing = SessionRegistration.query.filter_by(
                session_id=session.id,
                student_id=student_id
            ).first()
            
            if not existing:
                session_data = session.to_dict()
                # Add registration count
                reg_count = SessionRegistration.query.filter_by(session_id=session.id).count()
                session_data['registration_count'] = reg_count
                available_sessions.append(session_data)
        
        return jsonify(available_sessions), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500
