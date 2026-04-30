"""
routes/email.py - Email sending endpoints
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from utils.decorators import role_required
from utils.email_service import EmailService
from models import Alumni
import logging

email_bp = Blueprint('email', __name__, url_prefix='/api/email')

@email_bp.route('/send', methods=['POST'])
@jwt_required()
@role_required('admin', 'lead', 'member')
def send_custom_email():
    """
    POST /api/email/send
    Send a custom email to specific person(s)
    Body: {
        "to_email": "recipient@example.com",
        "subject": "Email Subject",
        "body": "Email body content",
        "cc_emails": ["cc1@example.com", "cc2@example.com"], // optional
        "bcc_emails": ["bcc1@example.com"] // optional
    }
    """
    try:
        data = request.get_json()
        
        # Validate required fields
        if not data.get('to_email') or not data.get('subject') or not data.get('body'):
            return jsonify({'error': 'to_email, subject, and body are required'}), 400
        
        to_email = data['to_email']
        subject = data['subject']
        body = data['body']
        cc_emails = data.get('cc_emails')
        bcc_emails = data.get('bcc_emails')
        
        # Send email
        email_service = EmailService()
        success = email_service.send_custom_email(to_email, subject, body, cc_emails, bcc_emails)
        
        if success:
            return jsonify({
                'message': 'Email sent successfully',
                'to_email': to_email,
                'subject': subject
            }), 200
        else:
            return jsonify({'error': 'Failed to send email'}), 500
            
    except Exception as e:
        logging.error(f"Error in send_custom_email: {str(e)}")
        return jsonify({'error': 'Internal server error'}), 500

@email_bp.route('/send-to-alumni', methods=['POST'])
@jwt_required()
@role_required('admin', 'lead', 'member')
def send_email_to_alumni():
    """
    POST /api/email/send-to-alumni
    Send email to specific alumni by ID
    Body: {
        "alumni_id": 123,
        "subject": "Email Subject",
        "body": "Email body content",
        "cc_emails": ["cc1@example.com"], // optional
        "bcc_emails": ["bcc1@example.com"] // optional
    }
    """
    try:
        data = request.get_json()
        
        # Validate required fields
        if not data.get('alumni_id') or not data.get('subject') or not data.get('body'):
            return jsonify({'error': 'alumni_id, subject, and body are required'}), 400
        
        alumni_id = data['alumni_id']
        subject = data['subject']
        body = data['body']
        cc_emails = data.get('cc_emails')
        bcc_emails = data.get('bcc_emails')
        
        # Get alumni information
        alumni = Alumni.query.get(alumni_id)
        if not alumni:
            return jsonify({'error': 'Alumni not found'}), 404
        
        if not alumni.email:
            return jsonify({'error': 'Alumni email not found'}), 400
        
        # Get current user info
        current_user_id = get_jwt_identity()
        from models import User
        current_user = User.query.get(current_user_id)
        
        # Business logic: Members can only send emails to alumni they are assigned to
        if current_user.role == 'member' and alumni.assigned_member_id != current_user_id:
            return jsonify({'error': 'You can only send emails to alumni assigned to you'}), 403
        
        # Send email
        email_service = EmailService()
        success = email_service.send_custom_email(alumni.email, subject, body, cc_emails, bcc_emails)
        
        if success:
            return jsonify({
                'message': 'Email sent successfully',
                'alumni_name': alumni.name,
                'alumni_email': alumni.email,
                'subject': subject
            }), 200
        else:
            return jsonify({'error': 'Failed to send email'}), 500
            
    except Exception as e:
        logging.error(f"Error in send_email_to_alumni: {str(e)}")
        return jsonify({'error': 'Internal server error'}), 500

@email_bp.route('/send-bulk', methods=['POST'])
@jwt_required()
@role_required('admin', 'lead')
def send_bulk_email():
    """
    POST /api/email/send-bulk
    Send email to multiple alumni
    Body: {
        "alumni_ids": [1, 2, 3], // optional, if not provided sends to all alumni
        "subject": "Email Subject",
        "body": "Email body content",
        "cc_emails": ["cc1@example.com"], // optional
        "bcc_emails": ["bcc1@example.com"] // optional
    }
    """
    try:
        data = request.get_json()
        
        # Validate required fields
        if not data.get('subject') or not data.get('body'):
            return jsonify({'error': 'subject and body are required'}), 400
        
        subject = data['subject']
        body = data['body']
        cc_emails = data.get('cc_emails')
        bcc_emails = data.get('bcc_emails')
        alumni_ids = data.get('alumni_ids')
        
        # Get current user info
        current_user_id = get_jwt_identity()
        from models import User
        current_user = User.query.get(current_user_id)
        
        # Get alumni list
        if alumni_ids:
            alumni_list = Alumni.query.filter(Alumni.id.in_(alumni_ids)).all()
        else:
            # For bulk emails, members can only send to their assigned alumni
            if current_user.role == 'member':
                alumni_list = Alumni.query.filter(
                    Alumni.assigned_member_id == current_user_id,
                    Alumni.email.isnot(None)
                ).all()
            else:
                alumni_list = Alumni.query.filter(Alumni.email.isnot(None)).all()
        
        # Business logic: Members can only send emails to alumni they are assigned to
        if current_user.role == 'member':
            alumni_list = [alumni for alumni in alumni_list if alumni.assigned_member_id == current_user_id]
        
        if not alumni_list:
            return jsonify({'error': 'No alumni found with email addresses'}), 404
        
        # Send emails
        email_service = EmailService()
        success_count = 0
        failed_count = 0
        failed_emails = []
        
        for alumni in alumni_list:
            if alumni.email:
                success = email_service.send_custom_email(alumni.email, subject, body, cc_emails, bcc_emails)
                if success:
                    success_count += 1
                else:
                    failed_count += 1
                    failed_emails.append(alumni.email)
        
        return jsonify({
            'message': 'Bulk email sending completed',
            'total_alumni': len(alumni_list),
            'success_count': success_count,
            'failed_count': failed_count,
            'failed_emails': failed_emails
        }), 200
            
    except Exception as e:
        logging.error(f"Error in send_bulk_email: {str(e)}")
        return jsonify({'error': 'Internal server error'}), 500

@email_bp.route('/test', methods=['POST'])
@jwt_required()
@role_required('admin', 'lead', 'member')
def send_test_email():
    """
    POST /api/email/test
    Send a test email for debugging
    Body: {
        "to_email": "test@example.com",
        "subject": "Test Email",
        "body": "This is a test email"
    }
    """
    try:
        data = request.get_json()
        
        # Validate required fields
        if not data.get('to_email') or not data.get('subject') or not data.get('body'):
            return jsonify({'error': 'to_email, subject, and body are required'}), 400
        
        to_email = data['to_email']
        subject = data['subject']
        body = data['body']
        
        # Send test email
        email_service = EmailService()
        success = email_service.send_test_email(to_email, subject, body)
        
        if success:
            return jsonify({
                'message': 'Test email sent successfully',
                'to_email': to_email,
                'subject': subject
            }), 200
        else:
            return jsonify({'error': 'Failed to send test email'}), 500
            
    except Exception as e:
        logging.error(f"Error in send_test_email: {str(e)}")
        return jsonify({'error': 'Internal server error'}), 500
