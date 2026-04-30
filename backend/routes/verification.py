"""
routes/verification.py - Alumni verification and trust system
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models import Alumni, AlumniVerification, ActivityLog
from utils.decorators import role_required
from utils.email_service import EmailService
from datetime import datetime, timedelta
import secrets
import string

verification_bp = Blueprint('verification', __name__, url_prefix='/api/verification')


def generate_verification_token():
    """Generate a secure verification token"""
    alphabet = string.ascii_letters + string.digits
    return ''.join(secrets.choice(alphabet) for _ in range(32))


@verification_bp.route('/generate/<int:alumni_id>', methods=['POST'])
@role_required('admin', 'lead', 'member')
def generate_verification(alumni_id):
    """
    POST /api/verification/generate/{alumni_id}
    Generate verification token for alumni
    """
    alumni = Alumni.query.get_or_404(alumni_id)
    
    # Get current user info
    current_user_id = get_jwt_identity()
    from models import User
    current_user = User.query.get(current_user_id)
    
    # Business logic: Members can only send verification to alumni they are assigned to
    if current_user.role == 'member' and alumni.assigned_member_id != current_user_id:
        return jsonify({'error': 'You can only send verification to alumni assigned to you'}), 403
    
    # Check if verification already exists
    existing = AlumniVerification.query.filter_by(alumni_id=alumni_id).first()
    if existing and not existing.is_verified:
        # Update existing token
        existing.token = generate_verification_token()
        existing.expires_at = datetime.utcnow() + timedelta(days=7)
        existing.created_at = datetime.utcnow()
    else:
        # Create new verification
        verification = AlumniVerification(
            alumni_id=alumni_id,
            token=generate_verification_token(),
            expires_at=datetime.utcnow() + timedelta(days=7)
        )
        db.session.add(verification)
    
    db.session.commit()
    
    # Send verification email
    email_service = EmailService()
    token_to_send = verification.token if 'verification' in locals() else existing.token
    email_sent = email_service.send_verification_email(alumni.name, alumni.email, token_to_send)
    
    # Log action
    user_id = get_jwt_identity()
    action_text = f"Generated verification token for alumni '{alumni.name}'"
    if email_sent:
        action_text += " and sent verification email"
    else:
        action_text += " (email failed - check logs)"
    
    log = ActivityLog(user_id=user_id, action=action_text)
    db.session.add(log)
    db.session.commit()
    
    return jsonify({
        'message': 'Verification token generated and email sent' if email_sent else 'Verification token generated (email delivery failed)',
        'alumni_name': alumni.name,
        'alumni_email': alumni.email,
        'token': token_to_send,
        'email_sent': email_sent
    }), 201


@verification_bp.route('/verify/<token>', methods=['GET', 'POST'])
def verify_alumni(token):
    """
    GET/POST /api/verification/verify/{token}
    Verify alumni token and show verification page
    """
    verification = AlumniVerification.query.filter_by(token=token).first()
    
    if not verification:
        return jsonify({'error': 'Invalid verification token'}), 404
    
    if verification.is_verified:
        return jsonify({'error': 'Already verified'}), 400
    
    if verification.expires_at and verification.expires_at < datetime.utcnow():
        return jsonify({'error': 'Token expired'}), 400
    
    alumni = verification.alumni
    
    return jsonify({
        'alumni': alumni.to_dict(),
        'verification': verification.to_dict()
    }), 200


@verification_bp.route('/submit/<token>', methods=['POST'])
def submit_verification(token):
    """
    POST /api/verification/submit/{token}
    Submit alumni availability and preferences
    """
    verification = AlumniVerification.query.filter_by(token=token).first()
    
    if not verification:
        return jsonify({'error': 'Invalid verification token'}), 404
    
    if verification.is_verified:
        return jsonify({'error': 'Already verified'}), 400
    
    if verification.expires_at and verification.expires_at < datetime.utcnow():
        return jsonify({'error': 'Token expired'}), 400
    
    data = request.get_json()
    
    # Update verification with alumni preferences
    verification.preferred_time = data.get('preferred_time')
    verification.preferred_topics = data.get('preferred_topics')
    verification.mode_preference = data.get('mode_preference')
    verification.interested_in_sessions = data.get('interested_in_sessions', 'yes')
    verification.is_verified = True
    verification.verified_at = datetime.utcnow()
    
    # Update alumni status to 'interested' if still not_contacted
    if verification.alumni.status == 'not_contacted':
        verification.alumni.status = 'interested'
    
    db.session.commit()
    
    # Log action
    log = ActivityLog(
        user_id=None,  # System action
        action=f"Alumni '{verification.alumni.name}' verified and submitted preferences"
    )
    db.session.add(log)
    db.session.commit()
    
    return jsonify({
        'message': 'Verification completed successfully',
        'alumni_name': verification.alumni.name
    }), 200


@verification_bp.route('/status/<int:alumni_id>', methods=['GET'])
@role_required('admin', 'lead')
def get_verification_status(alumni_id):
    """
    GET /api/verification/status/{alumni_id}
    Get verification status for alumni
    """
    alumni = Alumni.query.get_or_404(alumni_id)
    verification = AlumniVerification.query.filter_by(alumni_id=alumni_id).first()
    
    if not verification:
        return jsonify({
            'alumni_id': alumni_id,
            'alumni_name': alumni.name,
            'is_verified': False,
            'verification_sent': False
        }), 200
    
    return jsonify({
        'alumni_id': alumni_id,
        'alumni_name': alumni.name,
        'is_verified': verification.is_verified,
        'verification_sent': True,
        'verified_at': verification.verified_at.isoformat() if verification.verified_at else None,
        'expires_at': verification.expires_at.isoformat() if verification.expires_at else None,
        'preferred_time': verification.preferred_time,
        'preferred_topics': verification.preferred_topics,
        'mode_preference': verification.mode_preference
    }), 200


@verification_bp.route('/list', methods=['GET'])
@role_required('admin', 'lead', 'member')
def list_verifications():
    """
    GET /api/verification/list
    List all verification records
    """
    verifications = AlumniVerification.query.order_by(AlumniVerification.created_at.desc()).all()
    
    return jsonify([v.to_dict() for v in verifications]), 200


@verification_bp.route('/resend/<int:alumni_id>', methods=['POST'])
@role_required('admin', 'lead', 'member')
def resend_verification(alumni_id):
    """
    POST /api/verification/resend/{alumni_id}
    Resend verification token
    """
    alumni = Alumni.query.get_or_404(alumni_id)
    
    # Get current user info
    current_user_id = get_jwt_identity()
    from models import User
    current_user = User.query.get(current_user_id)
    
    # Business logic: Members can only resend verification to alumni they are assigned to
    if current_user.role == 'member' and alumni.assigned_member_id != current_user_id:
        return jsonify({'error': 'You can only resend verification to alumni assigned to you'}), 403
    
    verification = AlumniVerification.query.filter_by(alumni_id=alumni_id).first()
    
    if not verification:
        return jsonify({'error': 'No verification found for this alumni'}), 404
    
    if verification.is_verified:
        return jsonify({'error': 'Alumni already verified'}), 400
    
    # Generate new token and extend expiry
    verification.token = generate_verification_token()
    verification.expires_at = datetime.utcnow() + timedelta(days=7)
    verification.created_at = datetime.utcnow()
    
    db.session.commit()
    
    # Send verification email
    email_service = EmailService()
    email_sent = email_service.send_verification_email(alumni.name, alumni.email, verification.token)
    
    # Log action
    user_id = get_jwt_identity()
    action_text = f"Resent verification token for alumni '{alumni.name}'"
    if email_sent:
        action_text += " and sent verification email"
    else:
        action_text += " (email failed - check logs)"
    
    log = ActivityLog(user_id=user_id, action=action_text)
    db.session.add(log)
    db.session.commit()
    
    return jsonify({
        'message': 'Verification token resent and email sent' if email_sent else 'Verification token resent (email delivery failed)',
        'alumni_name': alumni.name,
        'alumni_email': alumni.email,
        'token': verification.token,
        'email_sent': email_sent
    }), 200
