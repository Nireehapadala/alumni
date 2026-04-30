"""
routes/reports.py — Session report management.

A SessionReport is a post-session document submitted by a Team Lead after
the alumni guest lecture is completed. It records attendance, feedback text,
and optional photo links.

Endpoints:
    POST   /api/reports/                     Submit a report for a session  [Lead]
    GET    /api/reports/                     List all reports               [Admin]
    GET    /api/reports/<id>                 Get single report              [Admin/Lead]
    GET    /api/reports/session/<session_id> Get report for a session       [Admin/Lead]
    PATCH  /api/reports/<id>                 Update a submitted report      [Lead]
    DELETE /api/reports/<id>                 Delete a report                [Admin]
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt_identity

from extensions import db
from models import SessionReport, Session, User, ActivityLog
from utils.decorators import role_required

reports_bp = Blueprint('reports', __name__, url_prefix='/api/reports')


# ── Helper ────────────────────────────────────────────────────────────────────

def _log(user_id, action):
    """Write an activity log entry without committing."""
    db.session.add(ActivityLog(user_id=user_id, action=action))


# ── Routes ────────────────────────────────────────────────────────────────────

@reports_bp.route('/', methods=['POST'])
@role_required('lead')
def submit_report():
    """
    POST /api/reports/
    Body: {
        session_id       : int   (required),
        attendance_count : int   (required),
        feedback         : str   (required),
        photos_url       : str   (optional — comma-separated URLs or file paths)
    }

    Rules:
    - Session must belong to the submitting lead.
    - Session status must be 'approved' or 'completed'.
    - Only one report per session (409 if already submitted).
    - Submitting a report also marks the session as 'completed'.
    """
    data = request.get_json(silent=True) or {}
    user_id = get_jwt_identity()

    session_id = data.get('session_id')
    if not session_id:
        return jsonify({'error': 'session_id is required'}), 400

    session = Session.query.get(session_id)
    if not session:
        return jsonify({'error': f'Session #{session_id} not found'}), 404

    # Lead can only submit reports for their own sessions
    if str(session.team_lead_id) != str(user_id):
        return jsonify({'error': 'You can only submit reports for sessions you manage'}), 403

    # Session must be in an approved state
    if session.status not in ('approved', 'completed'):
        return jsonify({
            'error': f"Session must be 'approved' before submitting a report. "
                     f"Current status: '{session.status}'"
        }), 400

    # Prevent duplicate reports
    if session.report:
        return jsonify({
            'error': f'A report has already been submitted for session #{session_id}',
            'report_id': session.report.id
        }), 409

    # Validate attendance count
    attendance = data.get('attendance_count', 0)
    if not isinstance(attendance, int) or attendance < 0:
        return jsonify({'error': 'attendance_count must be a non-negative integer'}), 400

    feedback = data.get('feedback', '').strip()
    if not feedback:
        return jsonify({'error': 'feedback is required and cannot be empty'}), 400

    report = SessionReport(
        session_id=session_id,
        attendance_count=attendance,
        feedback=feedback,
        photos_url=data.get('photos_url', '').strip()
    )
    db.session.add(report)

    # Auto-complete the session when a report is submitted
    if session.status == 'approved':
        session.status = 'completed'
        if session.alumni:
            session.alumni.status = 'completed'

    alumni_name = session.alumni.name if session.alumni else f'#{session.alumni_id}'
    _log(user_id, f"Submitted report for session #{session_id} (alumni: '{alumni_name}', attendance: {attendance})")
    db.session.commit()

    return jsonify(report.to_dict()), 201


@reports_bp.route('/', methods=['GET'])
@role_required('admin', 'lead')
def list_reports():
    """
    GET /api/reports/
    Returns all session reports, newest first.
    Optional query param: session_id
    """
    query = SessionReport.query

    session_filter = request.args.get('session_id', type=int)
    if session_filter:
        query = query.filter_by(session_id=session_filter)

    reports = query.order_by(SessionReport.submitted_at.desc()).all()

    # Enrich each report with session context
    result = []
    for r in reports:
        d = r.to_dict()
        if r.session:
            d['alumni_name'] = r.session.alumni.name if r.session.alumni else None
            d['session_date'] = r.session.date.isoformat() if r.session.date else None
            d['session_topic'] = r.session.topic
            d['team_lead_name'] = r.session.team_lead.name if r.session.team_lead else None
        result.append(d)

    return jsonify(result), 200


@reports_bp.route('/<int:report_id>', methods=['GET'])
@role_required('admin', 'lead')
def get_report(report_id):
    """
    GET /api/reports/<id>
    Returns a single report with full session context.
    Leads can only view reports for their own sessions.
    """
    user_id = get_jwt_identity()
    user = User.query.get(user_id)

    r = SessionReport.query.get_or_404(report_id)

    # Leads can only see their own session's report
    if user.role == 'lead' and r.session and str(r.session.team_lead_id) != str(user_id):
        return jsonify({'error': 'Access denied: this report belongs to another lead'}), 403

    d = r.to_dict()
    if r.session:
        d['alumni_name'] = r.session.alumni.name if r.session.alumni else None
        d['session_date'] = r.session.date.isoformat() if r.session.date else None
        d['session_topic'] = r.session.topic
        d['section'] = r.session.section
        d['mode'] = r.session.mode
        d['team_lead_name'] = r.session.team_lead.name if r.session.team_lead else None

    return jsonify(d), 200


@reports_bp.route('/session/<int:session_id>', methods=['GET'])
@role_required('admin', 'lead')
def get_report_by_session(session_id):
    """
    GET /api/reports/session/<session_id>
    Convenience endpoint: get report directly by session ID.
    Returns 404 if no report has been submitted yet.
    """
    user_id = get_jwt_identity()
    user = User.query.get(user_id)

    session = Session.query.get_or_404(session_id)

    # Leads can only view reports for their sessions
    if user.role == 'lead' and int(session.team_lead_id) != int(user_id):
        return jsonify({'error': 'Access denied: session belongs to another lead'}), 403

    if not session.report:
        return jsonify({'error': f'No report submitted yet for session #{session_id}'}), 404

    r = session.report
    d = r.to_dict()
    d['alumni_name'] = session.alumni.name if session.alumni else None
    d['session_date'] = session.date.isoformat() if session.date else None
    d['session_topic'] = session.topic
    d['section'] = session.section
    d['mode'] = session.mode
    d['team_lead_name'] = session.team_lead.name if session.team_lead else None

    return jsonify(d), 200


@reports_bp.route('/<int:report_id>', methods=['PATCH'])
@role_required('lead')
def update_report(report_id):
    """
    PATCH /api/reports/<id>
    Body: { attendance_count?, feedback?, photos_url? }
    Allows a lead to update their own submitted report.
    Partial update — only provided fields are changed.
    """
    user_id = get_jwt_identity()
    r = SessionReport.query.get_or_404(report_id)

    if not r.session or str(r.session.team_lead_id) != str(user_id):
        return jsonify({'error': 'You can only edit reports for your own sessions'}), 403

    data = request.get_json(silent=True) or {}
    changes = []

    if 'attendance_count' in data:
        val = data['attendance_count']
        if not isinstance(val, int) or val < 0:
            return jsonify({'error': 'attendance_count must be a non-negative integer'}), 400
        r.attendance_count = val
        changes.append(f'attendance_count={val}')

    if 'feedback' in data:
        val = data['feedback'].strip()
        if not val:
            return jsonify({'error': 'feedback cannot be empty'}), 400
        r.feedback = val
        changes.append('feedback updated')

    if 'photos_url' in data:
        r.photos_url = data['photos_url'].strip()
        changes.append('photos_url updated')

    if not changes:
        return jsonify({'error': 'No valid fields provided for update'}), 400

    _log(user_id, f"Updated report #{report_id} for session #{r.session_id}: {', '.join(changes)}")
    db.session.commit()

    return jsonify(r.to_dict()), 200


@reports_bp.route('/<int:report_id>', methods=['DELETE'])
@role_required('admin')
def delete_report(report_id):
    """
    DELETE /api/reports/<id>  [Admin only]
    Permanently deletes a report.
    Also resets the parent session status back to 'approved'
    so a corrected report can be re-submitted.
    """
    r = SessionReport.query.get_or_404(report_id)
    session_id = r.session_id

    # Reset session status so a new report can be submitted
    if r.session and r.session.status == 'completed':
        r.session.status = 'approved'

    user_id = get_jwt_identity()
    _log(user_id, f"Deleted report #{report_id} for session #{session_id} — session reset to 'approved'")

    db.session.delete(r)
    db.session.commit()

    return jsonify({
        'message': f'Report #{report_id} deleted. Session #{session_id} reset to approved.'
    }), 200