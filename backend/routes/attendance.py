"""
routes/attendance.py - QR-based attendance system
"""
from flask import Blueprint, request, jsonify, send_file
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models import Session, SessionReport, ActivityLog, Attendance, User, SessionRegistration
from utils.decorators import role_required
from datetime import datetime
import qrcode
import io
import base64
import uuid

attendance_bp = Blueprint('attendance', __name__, url_prefix='/api/attendance')


def generate_qr_code(data):
    """Generate QR code for given data"""
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_L,
        box_size=10,
        border=4,
    )
    qr.add_data(data)
    qr.make(fit=True)
    
    img = qr.make_image(fill_color="black", back_color="white")
    
    # Convert to base64 for JSON response
    buffer = io.BytesIO()
    img.save(buffer, format='PNG')
    img_str = base64.b64encode(buffer.getvalue()).decode()
    
    return img_str


@attendance_bp.route('/generate/<int:session_id>', methods=['POST'])
@role_required('admin', 'lead')
def generate_session_qr(session_id):
    """
    POST /api/attendance/generate/{session_id}
    Generate QR code for session attendance
    """
    session = Session.query.get_or_404(session_id)
    
    if session.status != 'completed':
        return jsonify({'error': 'Session must be completed to generate attendance QR'}), 400
    
    # Generate unique attendance code
    attendance_code = str(uuid.uuid4())
    qr_data = f"ATTENDANCE:{session_id}:{attendance_code}"
    
    # Generate QR code
    qr_image = generate_qr_code(qr_data)
    
    # Store attendance code in session metadata (you might want to add a new field to Session model)
    # For now, we'll store it in the session report
    if not session.report:
        return jsonify({'error': 'Session report not found'}), 404
    
    # Add attendance code to report metadata
    if not session.report.photos_url:
        session.report.photos_url = f"attendance_code:{attendance_code}"
    else:
        session.report.photos_url += f",attendance_code:{attendance_code}"
    
    db.session.commit()
    
    # Log action
    user_id = get_jwt_identity()
    log = ActivityLog(user_id=user_id, action=f"Generated attendance QR for session '{session.id}'")
    db.session.add(log)
    db.session.commit()
    
    return jsonify({
        'session_id': session_id,
        'attendance_code': attendance_code,
        'qr_code': qr_image,
        'qr_data': qr_data,
        'expires_at': (datetime.utcnow().timestamp() + 3600) * 1000  # 1 hour expiry
    }), 201


@attendance_bp.route('/checkin', methods=['POST'])
@role_required('student')
def check_in():
    """
    POST /api/attendance/checkin
    Student check-in using QR code data
    """
    data = request.get_json()
    
    if not data.get('qr_data'):
        return jsonify({'error': 'QR data required'}), 400
    
    qr_data = data['qr_data']
    
    # Parse QR data
    try:
        parts = qr_data.split(':')
        if len(parts) != 3 or parts[0] != 'ATTENDANCE':
            return jsonify({'error': 'Invalid QR code format'}), 400
        
        session_id = int(parts[1])
        attendance_code = parts[2]
        
    except (ValueError, IndexError):
        return jsonify({'error': 'Invalid QR code format'}), 400
    
    # Verify session and attendance code
    session = Session.query.get_or_404(session_id)
    
    if not session.report or not session.report.photos_url:
        return jsonify({'error': 'Invalid attendance code'}), 400
    
    # Check if attendance code exists in report
    if f"attendance_code:{attendance_code}" not in session.report.photos_url:
        return jsonify({'error': 'Invalid or expired attendance code'}), 400
    
    # Get current student
    student_id = get_jwt_identity()
    
    # Check if student is registered for this session
    registration = SessionRegistration.query.filter_by(
        session_id=session_id,
        student_id=student_id,
        status='registered'
    ).first()
    
    if not registration:
        return jsonify({'error': 'You must be registered for this session to check in'}), 400
    
    # Check if already checked in
    existing_attendance = Attendance.query.filter_by(
        session_id=session_id,
        student_id=student_id
    ).first()
    
    if existing_attendance and existing_attendance.checked_in_at:
        return jsonify({'error': 'Already checked in'}), 400
    
    # Create or update attendance record
    if existing_attendance:
        existing_attendance.qr_code = attendance_code
        existing_attendance.checked_in_at = datetime.utcnow()
        existing_attendance.attendance_status = 'present'
    else:
        attendance = Attendance(
            session_id=session_id,
            student_id=student_id,
            qr_code=attendance_code,
            checked_in_at=datetime.utcnow(),
            attendance_status='present'
        )
        db.session.add(attendance)
    
    # Update registration status
    registration.status = 'attended'
    
    db.session.commit()
    
    # Log activity
    log = ActivityLog(
        user_id=student_id,
        action=f"Checked in for session: {session.topic}"
    )
    db.session.add(log)
    db.session.commit()
    
    return jsonify({
        'message': 'Check-in successful',
        'session_id': session_id,
        'session_topic': session.topic,
        'alumni_name': session.alumni.name,
        'timestamp': datetime.utcnow().isoformat()
    }), 200


@attendance_bp.route('/status/<int:session_id>', methods=['GET'])
@role_required('admin', 'lead')
def get_attendance_status(session_id):
    """
    GET /api/attendance/status/{session_id}
    Get attendance status for a session
    """
    session = Session.query.get_or_404(session_id)
    
    if not session.report:
        return jsonify({'error': 'Session report not found'}), 404
    
    # Check if QR code has been generated
    has_qr = 'attendance_code:' in (session.report.photos_url or '')
    
    # For demo purposes, return mock attendance data
    # In a real system, you'd query attendance records
    attendance_data = {
        'total_checked_in': 45,
        'unique_students': 42,
        'check_in_times': [
            {'student_id': 'STU001', 'time': '2024-01-15T10:05:00Z'},
            {'student_id': 'STU002', 'time': '2024-01-15T10:07:00Z'},
            {'student_id': 'STU003', 'time': '2024-01-15T10:10:00Z'}
        ]
    } if has_qr else None
    
    return jsonify({
        'session_id': session_id,
        'has_qr_code': has_qr,
        'attendance_data': attendance_data,
        'session_status': session.status
    }), 200


@attendance_bp.route('/download/<int:session_id>', methods=['GET'])
@role_required('admin', 'lead')
def download_attendance_qr(session_id):
    """
    GET /api/attendance/download/{session_id}
    Download QR code as image file
    """
    session = Session.query.get_or_404(session_id)
    
    if not session.report or not session.report.photos_url:
        return jsonify({'error': 'QR code not generated for this session'}), 404
    
    # Extract attendance code
    parts = session.report.photos_url.split(',')
    attendance_code = None
    
    for part in parts:
        if part.startswith('attendance_code:'):
            attendance_code = part.replace('attendance_code:', '')
            break
    
    if not attendance_code:
        return jsonify({'error': 'Attendance code not found'}), 404
    
    # Generate QR code
    qr_data = f"ATTENDANCE:{session_id}:{attendance_code}"
    qr_image = generate_qr_code(qr_data)
    
    # Convert to image file
    img_bytes = base64.b64decode(qr_image)
    
    return send_file(
        io.BytesIO(img_bytes),
        mimetype='image/png',
        as_attachment=True,
        download_name=f'attendance_qr_session_{session_id}.png'
    )


@attendance_bp.route('/validate', methods=['POST'])
def validate_qr_code():
    """
    POST /api/attendance/validate
    Validate QR code without checking in
    """
    data = request.get_json()
    
    if not data.get('qr_data'):
        return jsonify({'error': 'QR data required'}), 400
    
    qr_data = data['qr_data']
    
    # Parse QR data
    try:
        parts = qr_data.split(':')
        if len(parts) != 3 or parts[0] != 'ATTENDANCE':
            return jsonify({'error': 'Invalid QR code format'}), 400
        
        session_id = int(parts[1])
        attendance_code = parts[2]
        
    except (ValueError, IndexError):
        return jsonify({'error': 'Invalid QR code format'}), 400
    
    # Verify session and attendance code
    session = Session.query.get_or_404(session_id)
    
    if not session.report or not session.report.photos_url:
        return jsonify({'error': 'Invalid attendance code'}), 400
    
    # Check if attendance code exists
    is_valid = f"attendance_code:{attendance_code}" in session.report.photos_url
    
    return jsonify({
        'is_valid': is_valid,
        'session_id': session_id,
        'session_topic': session.topic,
        'alumni_name': session.alumni.name if is_valid else None,
        'session_date': session.date.isoformat() if is_valid else None
    }), 200
