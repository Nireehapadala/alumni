"""
routes/mentorship.py - Mentorship request management

Students can send mentorship requests to alumni
Alumni can accept or reject requests
Track mentorship sessions and completion
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt_identity
from datetime import datetime

from extensions import db
from models import MentorshipRequest, Alumni, User, ActivityLog
from utils.decorators import role_required

mentorship_bp = Blueprint('mentorship', __name__, url_prefix='/api/mentorship')


@mentorship_bp.route('/request', methods=['POST'])
@role_required('student')
def create_mentorship_request():
    """
    POST /api/mentorship/request
    Body: {
        "alumni_id": int,
        "topic": str,
        "message": str,
        "preferred_mode": "online" | "offline" (optional)
    }
    """
    try:
        data = request.get_json()
        
        alumni_id = data['alumni_id']
        topic = data['topic']
        message = data['message']
        preferred_mode = data.get('preferred_mode', 'online')
        
        # Validate alumni exists
        alumni = Alumni.query.get_or_404(alumni_id)
        
        # Check if request already exists
        student_id = get_jwt_identity()
        existing = MentorshipRequest.query.filter_by(
            student_id=student_id,
            alumni_id=alumni_id,
            status='pending'
        ).first()
        
        if existing:
            return jsonify({'error': 'Request already sent'}), 400
        
        # Create mentorship request
        request_obj = MentorshipRequest(
            student_id=student_id,
            alumni_id=alumni_id,
            topic=topic,
            message=message,
            mode=preferred_mode
        )
        
        db.session.add(request_obj)
        db.session.commit()
        
        # Log activity
        log = ActivityLog(
            user_id=student_id,
            action=f"Sent mentorship request to {alumni.name} for {topic}"
        )
        db.session.add(log)
        db.session.commit()
        
        return jsonify(request_obj.to_dict()), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@mentorship_bp.route('/<int:request_id>/respond', methods=['POST'])
@role_required('alumni')
def respond_to_mentorship_request(request_id):
    """
    POST /api/mentorship/<id>/respond
    Body: {
        "status": "accepted" | "rejected",
        "response_message": str (optional),
        "scheduled_date": str (ISO datetime, optional if accepted),
        "mode": "online" | "offline" (optional if accepted)
    }
    """
    try:
        data = request.get_json()
        status = data['status']
        response_message = data.get('response_message', '')
        
        if status not in ['accepted', 'rejected']:
            return jsonify({'error': 'Invalid status'}), 400
        
        request_obj = MentorshipRequest.query.get_or_404(request_id)
        
        # Check if this request belongs to the current alumni user
        current_user_id = get_jwt_identity()
        alumni_user = User.query.get(current_user_id)
        
        if not alumni_user or alumni_user.role != 'alumni':
            return jsonify({'error': 'Unauthorized'}), 403
        
        # Find alumni record linked to this user
        alumni_record = Alumni.query.filter_by(email=alumni_user.email).first()
        if not alumni_record or alumni_record.id != request_obj.alumni_id:
            return jsonify({'error': 'Unauthorized'}), 403
        
        # Update request
        request_obj.status = status
        request_obj.response_message = response_message
        
        if status == 'accepted':
            scheduled_date = data.get('scheduled_date')
            mode = data.get('mode', 'online')
            
            if scheduled_date:
                request_obj.scheduled_date = datetime.fromisoformat(scheduled_date.replace('Z', '+00:00'))
            request_obj.mode = mode
        else:
            request_obj.scheduled_date = None
            request_obj.mode = None
        
        db.session.commit()
        
        # Log activity
        log = ActivityLog(
            user_id=current_user_id,
            action=f"{status.capitalize()} mentorship request from {request_obj.student.name}"
        )
        db.session.add(log)
        db.session.commit()
        
        return jsonify(request_obj.to_dict()), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@mentorship_bp.route('/<int:request_id>/complete', methods=['POST'])
@role_required('alumni', 'student')
def complete_mentorship_request(request_id):
    """
    POST /api/mentorship/<id>/complete
    Mark a mentorship request as completed
    """
    try:
        request_obj = MentorshipRequest.query.get_or_404(request_id)
        
        # Check authorization
        current_user_id = get_jwt_identity()
        current_user = User.query.get(current_user_id)
        
        # Alumni can complete their own requests, students can complete requests they sent
        if current_user.role == 'alumni':
            alumni_record = Alumni.query.filter_by(email=current_user.email).first()
            if not alumni_record or alumni_record.id != request_obj.alumni_id:
                return jsonify({'error': 'Unauthorized'}), 403
        elif current_user.role == 'student':
            if current_user_id != request_obj.student_id:
                return jsonify({'error': 'Unauthorized'}), 403
        else:
            return jsonify({'error': 'Unauthorized'}), 403
        
        if request_obj.status != 'accepted':
            return jsonify({'error': 'Request must be accepted before completing'}), 400
        
        # Mark as completed
        request_obj.status = 'completed'
        request_obj.completed_at = datetime.utcnow()
        
        db.session.commit()
        
        # Log activity
        log = ActivityLog(
            user_id=current_user_id,
            action=f"Completed mentorship session: {request_obj.topic}"
        )
        db.session.add(log)
        db.session.commit()
        
        return jsonify(request_obj.to_dict()), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@mentorship_bp.route('/my-requests', methods=['GET'])
@role_required('student')
def get_my_mentorship_requests():
    """
    GET /api/mentorship/my-requests
    Get mentorship requests sent by current student
    """
    try:
        student_id = get_jwt_identity()
        
        requests = MentorshipRequest.query.filter_by(student_id=student_id).all()
        
        return jsonify([req.to_dict() for req in requests]), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@mentorship_bp.route('/received-requests', methods=['GET'])
@role_required('alumni')
def get_received_mentorship_requests():
    """
    GET /api/mentorship/received-requests
    Get mentorship requests received by current alumni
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
        
        requests = MentorshipRequest.query.filter_by(alumni_id=alumni_record.id).all()
        
        return jsonify([req.to_dict() for req in requests]), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@mentorship_bp.route('/available-alumni', methods=['GET'])
@role_required('student')
def get_available_alumni():
    """
    GET /api/mentorship/available-alumni
    Get list of alumni available for mentorship
    """
    try:
        # Get alumni who are verified and interested in mentorship
        alumni_list = Alumni.query.filter(
            Alumni.email.isnot(None),
            Alumni.name.isnot(None)
        ).all()
        
        alumni_data = []
        for alumni in alumni_list:
            # Check if alumni has verification record and is interested
            verification = getattr(alumni, 'verification', None)
            if verification and verification.is_verified:
                alumni_data.append({
                    'id': alumni.id,
                    'name': alumni.name,
                    'email': alumni.email,
                    'company': alumni.company,
                    'job_role': alumni.job_role,
                    'batch': alumni.batch
                })
        
        return jsonify(alumni_data), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500
