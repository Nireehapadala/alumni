"""
routes/feedback.py - Feedback and rating management

Students can submit feedback for sessions and mentorship
Faculty can view feedback summaries
Track ratings and comments
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt_identity
from sqlalchemy import func

from extensions import db
from models import Feedback, Session, MentorshipRequest, User, ActivityLog
from utils.decorators import role_required

feedback_bp = Blueprint('feedback', __name__, url_prefix='/api/feedback')


@feedback_bp.route('/session', methods=['POST'])
@role_required('student')
def submit_session_feedback():
    """
    POST /api/feedback/session
    Body: {
        "session_id": int,
        "rating": int (1-5),
        "comments": str (optional)
    }
    """
    try:
        data = request.get_json()
        
        session_id = data['session_id']
        rating = data['rating']
        comments = data.get('comments', '')
        
        # Validate rating
        if not 1 <= rating <= 5:
            return jsonify({'error': 'Rating must be between 1 and 5'}), 400
        
        # Validate session exists and is completed
        session = Session.query.get_or_404(session_id)
        if session.status != 'completed':
            return jsonify({'error': 'Can only submit feedback for completed sessions'}), 400
        
        # Check if student attended the session
        student_id = get_jwt_identity()
        from models import SessionRegistration
        registration = SessionRegistration.query.filter_by(
            session_id=session_id,
            student_id=student_id,
            status='attended'
        ).first()
        
        if not registration:
            return jsonify({'error': 'You must attend the session to submit feedback'}), 400
        
        # Check if feedback already submitted
        existing = Feedback.query.filter_by(
            session_id=session_id,
            student_id=student_id,
            feedback_type='session'
        ).first()
        
        if existing:
            return jsonify({'error': 'Feedback already submitted for this session'}), 400
        
        # Create feedback
        feedback = Feedback(
            session_id=session_id,
            student_id=student_id,
            rating=rating,
            comments=comments,
            feedback_type='session'
        )
        
        db.session.add(feedback)
        db.session.commit()
        
        # Log activity
        log = ActivityLog(
            user_id=student_id,
            action=f"Submitted feedback for session: {session.topic} (Rating: {rating}/5)"
        )
        db.session.add(log)
        db.session.commit()
        
        return jsonify(feedback.to_dict()), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@feedback_bp.route('/mentorship', methods=['POST'])
@role_required('student')
def submit_mentorship_feedback():
    """
    POST /api/feedback/mentorship
    Body: {
        "mentorship_request_id": int,
        "rating": int (1-5),
        "comments": str (optional)
    }
    """
    try:
        data = request.get_json()
        
        mentorship_request_id = data['mentorship_request_id']
        rating = data['rating']
        comments = data.get('comments', '')
        
        # Validate rating
        if not 1 <= rating <= 5:
            return jsonify({'error': 'Rating must be between 1 and 5'}), 400
        
        # Validate mentorship request exists and is completed
        mentorship_request = MentorshipRequest.query.get_or_404(mentorship_request_id)
        if mentorship_request.status != 'completed':
            return jsonify({'error': 'Can only submit feedback for completed mentorship sessions'}), 400
        
        # Check ownership
        student_id = get_jwt_identity()
        if mentorship_request.student_id != student_id:
            return jsonify({'error': 'Unauthorized'}), 403
        
        # Check if feedback already submitted
        existing = Feedback.query.filter_by(
            mentorship_request_id=mentorship_request_id,
            student_id=student_id,
            feedback_type='mentorship'
        ).first()
        
        if existing:
            return jsonify({'error': 'Feedback already submitted for this mentorship session'}), 400
        
        # Create feedback
        feedback = Feedback(
            mentorship_request_id=mentorship_request_id,
            student_id=student_id,
            rating=rating,
            comments=comments,
            feedback_type='mentorship'
        )
        
        db.session.add(feedback)
        db.session.commit()
        
        # Log activity
        log = ActivityLog(
            user_id=student_id,
            action=f"Submitted feedback for mentorship: {mentorship_request.topic} (Rating: {rating}/5)"
        )
        db.session.add(log)
        db.session.commit()
        
        return jsonify(feedback.to_dict()), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@feedback_bp.route('/session/<int:session_id>', methods=['GET'])
@role_required('faculty', 'admin')
def get_session_feedback(session_id):
    """
    GET /api/feedback/session/<session_id>
    Get all feedback for a specific session
    """
    try:
        feedback_list = Feedback.query.filter_by(
            session_id=session_id,
            feedback_type='session'
        ).all()
        
        return jsonify([fb.to_dict() for fb in feedback_list]), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@feedback_bp.route('/mentorship/<int:mentorship_request_id>', methods=['GET'])
@role_required('alumni', 'admin')
def get_mentorship_feedback(mentorship_request_id):
    """
    GET /api/feedback/mentorship/<mentorship_request_id>
    Get feedback for a specific mentorship session
    """
    try:
        # Check authorization
        current_user_id = get_jwt_identity()
        current_user = User.query.get(current_user_id)
        
        mentorship_request = MentorshipRequest.query.get_or_404(mentorship_request_id)
        
        # Alumni can view feedback for their own mentorship sessions
        if current_user.role == 'alumni':
            alumni_record = Alumni.query.filter_by(email=current_user.email).first()
            if not alumni_record or alumni_record.id != mentorship_request.alumni_id:
                return jsonify({'error': 'Unauthorized'}), 403
        
        feedback_list = Feedback.query.filter_by(
            mentorship_request_id=mentorship_request_id,
            feedback_type='mentorship'
        ).all()
        
        return jsonify([fb.to_dict() for fb in feedback_list]), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@feedback_bp.route('/my-feedback', methods=['GET'])
@role_required('student')
def get_my_feedback():
    """
    GET /api/feedback/my-feedback
    Get feedback submitted by current student
    """
    try:
        student_id = get_jwt_identity()
        
        feedback_list = Feedback.query.filter_by(student_id=student_id).all()
        
        return jsonify([fb.to_dict() for fb in feedback_list]), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@feedback_bp.route('/session/<int:session_id>/summary', methods=['GET'])
@role_required('faculty', 'admin')
def get_session_feedback_summary(session_id):
    """
    GET /api/feedback/session/<session_id>/summary
    Get feedback summary for a session (average rating, count)
    """
    try:
        # Calculate summary statistics
        result = db.session.query(
            func.count(Feedback.id).label('total_feedback'),
            func.avg(Feedback.rating).label('average_rating')
        ).filter(
            Feedback.session_id == session_id,
            Feedback.feedback_type == 'session'
        ).first()
        
        total_feedback = result.total_feedback or 0
        average_rating = float(result.average_rating) if result.average_rating else 0.0
        
        # Get rating distribution
        rating_distribution = {}
        for rating in range(1, 6):
            count = Feedback.query.filter(
                Feedback.session_id == session_id,
                Feedback.feedback_type == 'session',
                Feedback.rating == rating
            ).count()
            rating_distribution[str(rating)] = count
        
        summary = {
            'session_id': session_id,
            'total_feedback': total_feedback,
            'average_rating': round(average_rating, 2),
            'rating_distribution': rating_distribution
        }
        
        return jsonify(summary), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@feedback_bp.route('/alumni/<int:alumni_id>/summary', methods=['GET'])
@role_required('faculty', 'admin')
def get_alumni_feedback_summary(alumni_id):
    """
    GET /api/feedback/alumni/<alumni_id>/summary
    Get feedback summary for an alumni (both sessions and mentorship)
    """
    try:
        # Session feedback summary
        session_result = db.session.query(
            func.count(Feedback.id).label('total_session_feedback'),
            func.avg(Feedback.rating).label('session_average_rating')
        ).join(Session, Feedback.session_id == Session.id).filter(
            Session.alumni_id == alumni_id,
            Feedback.feedback_type == 'session'
        ).first()
        
        # Mentorship feedback summary
        mentorship_result = db.session.query(
            func.count(Feedback.id).label('total_mentorship_feedback'),
            func.avg(Feedback.rating).label('mentorship_average_rating')
        ).join(MentorshipRequest, Feedback.mentorship_request_id == MentorshipRequest.id).filter(
            MentorshipRequest.alumni_id == alumni_id,
            Feedback.feedback_type == 'mentorship'
        ).first()
        
        summary = {
            'alumni_id': alumni_id,
            'session_feedback': {
                'total_feedback': session_result.total_session_feedback or 0,
                'average_rating': float(session_result.session_average_rating) if session_result.session_average_rating else 0.0
            },
            'mentorship_feedback': {
                'total_feedback': mentorship_result.total_mentorship_feedback or 0,
                'average_rating': float(mentorship_result.mentorship_average_rating) if mentorship_result.mentorship_average_rating else 0.0
            },
            'overall_total': (session_result.total_session_feedback or 0) + (mentorship_result.total_mentorship_feedback or 0),
            'overall_average': 0.0
        }
        
        # Calculate overall average
        total_feedback = summary['overall_total']
        if total_feedback > 0:
            session_total = (session_result.session_average_rating or 0) * (session_result.total_session_feedback or 0)
            mentorship_total = (mentorship_result.mentorship_average_rating or 0) * (mentorship_result.total_mentorship_feedback or 0)
            summary['overall_average'] = round((session_total + mentorship_total) / total_feedback, 2)
        
        return jsonify(summary), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500
