"""
routes/sessions.py — Session lifecycle: create, approve/reject, reports
"""
from datetime import date
from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt_identity
from extensions import db
from models import Session, SessionReport, Remuneration, Alumni, User, ActivityLog
from utils.decorators import role_required

sessions_bp = Blueprint('sessions', __name__, url_prefix='/api/sessions')


@sessions_bp.route('/', methods=['GET'])
@role_required('admin', 'lead', 'member')
def list_sessions():
    """
    GET /api/sessions/
    Query: status, alumni_id
    Role-aware: leads see their sessions; admin sees all
    """
    user_id = get_jwt_identity()
    user = User.query.get(user_id)

    query = Session.query
    if user.role == 'lead':
        query = query.filter_by(team_lead_id=user_id)
    elif user.role == 'member':
        # Member sees sessions for their assigned alumni
        their_alumni_ids = [a.id for a in Alumni.query.filter_by(assigned_member_id=user_id).all()]
        query = query.filter(Session.alumni_id.in_(their_alumni_ids))

    if request.args.get('status'):
        query = query.filter_by(status=request.args.get('status'))
    if request.args.get('alumni_id'):
        query = query.filter_by(alumni_id=request.args.get('alumni_id'))

    sessions = query.order_by(Session.date.desc()).all()
    return jsonify([s.to_dict() for s in sessions]), 200


@sessions_bp.route('/', methods=['POST'])
@role_required('lead')
def create_session():
    """
    POST /api/sessions/  [Lead only]
    Body: { alumni_id, date, section, mode, topic }
    """
    data = request.get_json()
    required = ['alumni_id', 'date', 'section', 'mode', 'topic']
    for f in required:
        if not data.get(f):
            return jsonify({'error': f'Missing: {f}'}), 400

    user_id = get_jwt_identity()

    # Validate alumni belongs to this lead
    alumni = Alumni.query.get(data['alumni_id'])
    if not alumni:
        return jsonify({'error': 'Alumni not found'}), 404
    # Use loose equality to handle type differences (string vs int)
    if str(alumni.assigned_team_lead_id) != str(user_id):
        return jsonify({'error': 'Alumni not in your team'}), 403

    try:
        session_date = date.fromisoformat(data['date'])
    except ValueError:
        return jsonify({'error': 'Invalid date format. Use YYYY-MM-DD'}), 400

    s = Session(
        alumni_id=data['alumni_id'],
        team_lead_id=user_id,
        date=session_date,
        section=data['section'],
        mode=data['mode'],
        topic=data['topic'],
        status='pending'
    )
    db.session.add(s)

    log = ActivityLog(
        user_id=user_id,
        action=f"Created session for alumni '{alumni.name}' on {data['date']} — pending approval"
    )
    db.session.add(log)
    db.session.commit()

    return jsonify(s.to_dict()), 201


@sessions_bp.route('/<int:session_id>/approve', methods=['PATCH'])
@role_required('admin')
def approve_session(session_id):
    """PATCH /api/sessions/<id>/approve  [Admin only]"""
    s = Session.query.get_or_404(session_id)
    if s.status != 'pending':
        return jsonify({'error': 'Only pending sessions can be approved'}), 400

    s.status = 'approved'
    user_id = get_jwt_identity()
    log = ActivityLog(
        user_id=user_id,
        action=f"Approved session #{session_id} for alumni '{s.alumni.name}'"
    )
    db.session.add(log)
    db.session.commit()
    return jsonify(s.to_dict()), 200


@sessions_bp.route('/<int:session_id>/reject', methods=['PATCH'])
@role_required('admin')
def reject_session(session_id):
    """PATCH /api/sessions/<id>/reject  [Admin only]"""
    s = Session.query.get_or_404(session_id)
    if s.status != 'pending':
        return jsonify({'error': 'Only pending sessions can be rejected'}), 400

    s.status = 'rejected'
    user_id = get_jwt_identity()
    log = ActivityLog(
        user_id=user_id,
        action=f"Rejected session #{session_id} for alumni '{s.alumni.name}'"
    )
    db.session.add(log)
    db.session.commit()
    return jsonify(s.to_dict()), 200


@sessions_bp.route('/<int:session_id>/complete', methods=['PATCH'])
@role_required('admin', 'lead')
def complete_session(session_id):
    """PATCH /api/sessions/<id>/complete"""
    s = Session.query.get_or_404(session_id)
    if s.status != 'approved':
        return jsonify({'error': 'Only approved sessions can be marked complete'}), 400

    s.status = 'completed'
    # Also update alumni status
    if s.alumni:
        s.alumni.status = 'completed'

    user_id = get_jwt_identity()
    log = ActivityLog(
        user_id=user_id,
        action=f"Marked session #{session_id} as completed"
    )
    db.session.add(log)
    db.session.commit()
    return jsonify(s.to_dict()), 200


@sessions_bp.route('/<int:session_id>/report', methods=['POST'])
@role_required('lead')
def upload_report(session_id):
    """
    POST /api/sessions/<id>/report  [Lead only]
    Body: { attendance_count, feedback, photos_url }
    """
    s = Session.query.get_or_404(session_id)
    user_id = get_jwt_identity()

    if str(s.team_lead_id) != str(user_id):
        return jsonify({'error': 'You can only submit reports for your sessions'}), 403
    if s.status not in ('approved', 'completed'):
        return jsonify({'error': 'Session must be approved before submitting report'}), 400
    if s.report:
        return jsonify({'error': 'Report already submitted for this session'}), 409

    data = request.get_json()
    report = SessionReport(
        session_id=session_id,
        attendance_count=data.get('attendance_count', 0),
        feedback=data.get('feedback', ''),
        photos_url=data.get('photos_url', '')
    )
    db.session.add(report)

    log = ActivityLog(
        user_id=user_id,
        action=f"Submitted report for session #{session_id}"
    )
    db.session.add(log)
    db.session.commit()
    return jsonify(report.to_dict()), 201


@sessions_bp.route('/<int:session_id>/report', methods=['GET'])
@role_required('admin', 'lead')
def get_report(session_id):
    """GET /api/sessions/<id>/report"""
    s = Session.query.get_or_404(session_id)
    if not s.report:
        return jsonify({'error': 'No report yet'}), 404
    return jsonify(s.report.to_dict()), 200