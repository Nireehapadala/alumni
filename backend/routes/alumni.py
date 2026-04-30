"""
routes/alumni.py — Alumni CRUD, Excel upload, assignment, status updates
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt_identity
from extensions import db
from models import Alumni, User, ActivityLog
from utils.decorators import role_required
from utils.excel_parser import parse_alumni_excel

alumni_bp = Blueprint('alumni', __name__, url_prefix='/api/alumni')

VALID_STATUSES = ['not_contacted', 'contacted', 'interested', 'confirmed', 'completed']


@alumni_bp.route('/', methods=['GET'])
@role_required('admin', 'lead', 'member')
def list_alumni():
    """
    GET /api/alumni/
    Query params: status, batch, lead_id, member_id
    Role-aware: members see only their own; leads see their team; admin sees all
    """
    user_id = get_jwt_identity()
    user = User.query.get(user_id)

    query = Alumni.query

    # Role-based filtering
    if user.role == 'member':
        query = query.filter_by(assigned_member_id=user_id)
    elif user.role == 'lead':
        query = query.filter_by(assigned_team_lead_id=user_id)
    # admin sees all; no extra filter

    # Optional filters
    if request.args.get('status'):
        query = query.filter_by(status=request.args.get('status'))
    if request.args.get('batch'):
        query = query.filter_by(batch=request.args.get('batch'))
    if request.args.get('lead_id') and user.role in ('admin', 'lead'):
        query = query.filter_by(assigned_team_lead_id=request.args.get('lead_id'))
    if request.args.get('member_id') and user.role in ('admin', 'lead'):
        query = query.filter_by(assigned_member_id=request.args.get('member_id'))

    alumni = query.order_by(Alumni.name).all()
    return jsonify([a.to_dict() for a in alumni]), 200


@alumni_bp.route('/<int:alumni_id>', methods=['GET'])
@role_required('admin', 'lead', 'member')
def get_alumni(alumni_id):
    """GET /api/alumni/<id>"""
    a = Alumni.query.get_or_404(alumni_id)
    return jsonify(a.to_dict()), 200


@alumni_bp.route('/', methods=['POST'])
@role_required('admin')
def create_alumni():
    """POST /api/alumni/ — Create single alumni record"""
    data = request.get_json()
    if not data.get('name'):
        return jsonify({'error': 'Name is required'}), 400

    a = Alumni(
        name=data['name'],
        batch=data.get('batch', ''),
        email=data.get('email', ''),
        phone=data.get('phone', ''),
        company=data.get('company', ''),
        job_role=data.get('job_role', ''),
        status='not_contacted'
    )
    db.session.add(a)

    user_id = get_jwt_identity()
    log = ActivityLog(user_id=user_id, action=f"Added alumni '{a.name}'")
    db.session.add(log)
    db.session.commit()

    return jsonify(a.to_dict()), 201


@alumni_bp.route('/upload', methods=['POST'])
@role_required('admin')
def upload_excel():
    """
    POST /api/alumni/upload  [Admin only]
    Multipart form with file field 'file'
    Parses Excel/CSV and bulk-inserts alumni records
    """
    if 'file' not in request.files:
        return jsonify({'error': 'No file uploaded'}), 400

    file = request.files['file']
    if not file.filename:
        return jsonify({'error': 'Empty filename'}), 400

    records, error = parse_alumni_excel(file.stream)
    if error:
        return jsonify({'error': error}), 422

    created = 0
    skipped = 0
    for rec in records:
        # Avoid duplicate names+batch combos
        existing = Alumni.query.filter_by(name=rec['name'], batch=rec['batch']).first()
        if existing:
            skipped += 1
            continue
        a = Alumni(**rec, status='not_contacted')
        db.session.add(a)
        created += 1

    user_id = get_jwt_identity()
    log = ActivityLog(
        user_id=user_id,
        action=f"Bulk uploaded {created} alumni records (skipped {skipped} duplicates)"
    )
    db.session.add(log)
    db.session.commit()

    return jsonify({'created': created, 'skipped': skipped}), 201


@alumni_bp.route('/<int:alumni_id>/assign', methods=['PATCH'])
@role_required('admin', 'lead')
def assign_alumni(alumni_id):
    """
    PATCH /api/alumni/<id>/assign
    Body: { lead_id?, member_id? }
    Admin assigns leads; leads assign members within their pool
    """
    data = request.get_json()
    a = Alumni.query.get_or_404(alumni_id)
    user_id = get_jwt_identity()
    user = User.query.get(user_id)

    print(f"=== CLEAN ALUMNI ASSIGNMENT ===")
    print(f"Alumni ID: {alumni_id}")
    print(f"Request Data: {data}")
    print(f"User ID: {user_id}")
    print(f"User Role: {user.role if user else 'None'}")
    print(f"Alumni Name: {a.name}")
    print(f"Alumni Assigned Team Lead ID: {a.assigned_team_lead_id}")
    print(f"Alumni Assigned Member ID: {a.assigned_member_id}")

    changes = []

    if user.role == 'admin' and 'lead_id' in data:
        lead = User.query.get(data['lead_id'])
        if not lead or lead.role != 'lead':
            return jsonify({'error': 'Invalid team lead'}), 400
        a.assigned_team_lead_id = data['lead_id']
        changes.append(f"lead → {lead.name}")
        print(f"ADMIN: Assigning alumni to team lead {lead.name}")

    if 'member_id' in data and user.role == 'lead':
        if data['member_id'] is None:
            a.assigned_member_id = None
            changes.append("member removed")
        else:
            member = User.query.get(data['member_id'])
            if not member or member.role != 'member':
                return jsonify({'error': 'Invalid team member'}), 400
            
            # Clean authorization check - only check if alumni belongs to team lead
            if str(a.assigned_team_lead_id) != str(user_id):
                print(f"FAILED: Alumni {alumni_id} assigned to team lead {a.assigned_team_lead_id}, user is {user_id}")
                return jsonify({'error': 'You can only assign alumni in your team'}), 403
            
            a.assigned_member_id = data['member_id']
            changes.append(f"member → {member.name}")
            print(f"LEAD: Assigning alumni to member {member.name}")

    if not changes:
        return jsonify({'error': 'No valid assignment fields provided'}), 400

    log = ActivityLog(
        user_id=user_id,
        action=f"Assigned alumni '{a.name}': {', '.join(changes)}"
    )
    db.session.add(log)
    db.session.commit()

    print(f"SUCCESS: Assignment completed - {changes}")
    return jsonify(a.to_dict()), 200


@alumni_bp.route('/<int:alumni_id>/status', methods=['PATCH'])
@role_required('admin', 'lead', 'member')
def update_status(alumni_id):
    """
    PATCH /api/alumni/<id>/status
    Body: { status: 'contacted' | 'interested' | ... }
    """
    data = request.get_json()
    new_status = data.get('status')
    if new_status not in VALID_STATUSES:
        return jsonify({'error': f'Invalid status. Valid: {VALID_STATUSES}'}), 400

    a = Alumni.query.get_or_404(alumni_id)
    user_id = get_jwt_identity()
    user = User.query.get(user_id)

    print(f"=== CLEAN STATUS UPDATE DEBUG ===")
    print(f"Alumni ID: {alumni_id}")
    print(f"New Status: {new_status}")
    print(f"User ID: {user_id}")
    print(f"User Role: {user.role if user else 'None'}")
    print(f"User Email: {user.email if user else 'None'}")
    print(f"Alumni Name: {a.name}")
    print(f"Alumni Assigned Team Lead ID: {a.assigned_team_lead_id}")
    print(f"Alumni Assigned Member ID: {a.assigned_member_id}")

    # Simple, clean authorization logic
    if user.role == 'admin':
        print("ADMIN: Can update any alumni")
    elif user.role == 'member':
        if str(a.assigned_member_id) != str(user_id):
            print(f"MEMBER: Cannot update - alumni assigned to member {a.assigned_member_id}, user is {user_id}")
            return jsonify({'error': 'Not authorized to update this alumni'}), 403
        print("MEMBER: Can update assigned alumni")
    elif user.role == 'lead':
        if str(a.assigned_team_lead_id) != str(user_id):
            print(f"LEAD: Cannot update - alumni assigned to team lead {a.assigned_team_lead_id}, user is {user_id}")
            return jsonify({'error': 'Not authorized to update this alumni'}), 403
        print("LEAD: Can update team alumni")

    old_status = a.status
    a.status = new_status

    log = ActivityLog(
        user_id=user_id,
        action=f"Updated alumni '{a.name}' status: {old_status} -> {new_status}"
    )
    db.session.add(log)
    db.session.commit()

    print(f"SUCCESS: Status updated from {old_status} to {new_status}")
    return jsonify(a.to_dict()), 200


@alumni_bp.route('/batches', methods=['GET'])
@role_required('admin', 'lead', 'member')
def get_batches():
    """GET /api/alumni/batches — Distinct batch list for filter dropdowns"""
    batches = db.session.query(Alumni.batch).distinct().filter(Alumni.batch != '').all()
    return jsonify([b[0] for b in batches]), 200


@alumni_bp.route('/test-auth', methods=['GET'])
@role_required('admin', 'lead', 'member')
def test_auth():
    """Test endpoint to verify JWT token and user context"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    return jsonify({
        'user_id': user_id,
        'user_name': user.name if user else None,
        'user_role': user.role if user else None,
        'user_email': user.email if user else None,
        'message': 'Authentication working correctly'
    }), 200