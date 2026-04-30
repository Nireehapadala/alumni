"""
routes/communications.py - Central communication log management
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models import CommunicationLog, Alumni, User, ActivityLog
from utils.decorators import role_required
from datetime import datetime, timedelta

communications_bp = Blueprint('communications', __name__, url_prefix='/api/communications')


@communications_bp.route('/log', methods=['POST'])
@role_required('admin', 'lead', 'member')
def log_communication():
    """
    POST /api/communications/log
    Log a communication with alumni
    """
    data = request.get_json()
    required_fields = ['alumni_id', 'type', 'direction', 'message']
    
    for field in required_fields:
        if not data.get(field):
            return jsonify({'error': f'Missing required field: {field}'}), 400
    
    # Validate alumni exists
    alumni = Alumni.query.get_or_404(data['alumni_id'])
    
    # Create communication log
    communication = CommunicationLog(
        alumni_id=data['alumni_id'],
        user_id=get_jwt_identity(),
        type=data['type'],
        direction=data['direction'],
        subject=data.get('subject'),
        message=data['message'],
        status=data.get('status', 'completed'),
        outcome=data.get('outcome')
    )
    
    db.session.add(communication)
    
    # Update alumni status based on outcome
    if data.get('outcome') == 'interested':
        alumni.status = 'interested'
    elif data.get('outcome') == 'confirmed':
        alumni.status = 'confirmed'
    elif data.get('outcome') == 'not_interested':
        alumni.status = 'not_contacted'  # Reset for future attempts
    
    # Log activity
    log = ActivityLog(
        user_id=get_jwt_identity(),
        action=f"Logged {data['type']} communication with alumni '{alumni.name}'"
    )
    db.session.add(log)
    db.session.commit()
    
    return jsonify({
        'message': 'Communication logged successfully',
        'communication': communication.to_dict()
    }), 201


@communications_bp.route('/list', methods=['GET'])
@role_required('admin', 'lead', 'member')
def list_communications():
    """
    GET /api/communications/list
    List communication logs with filtering
    """
    # Get query parameters
    alumni_id = request.args.get('alumni_id')
    user_id = request.args.get('user_id')
    comm_type = request.args.get('type')
    direction = request.args.get('direction')
    outcome = request.args.get('outcome')
    date_from = request.args.get('date_from')
    date_to = request.args.get('date_to')
    page = int(request.args.get('page', 1))
    per_page = int(request.args.get('per_page', 20))
    
    # Build query
    query = CommunicationLog.query
    
    # Apply filters
    if alumni_id:
        query = query.filter(CommunicationLog.alumni_id == alumni_id)
    if user_id:
        query = query.filter(CommunicationLog.user_id == user_id)
    if comm_type:
        query = query.filter(CommunicationLog.type == comm_type)
    if direction:
        query = query.filter(CommunicationLog.direction == direction)
    if outcome:
        query = query.filter(CommunicationLog.outcome == outcome)
    if date_from:
        query = query.filter(CommunicationLog.timestamp >= datetime.fromisoformat(date_from))
    if date_to:
        query = query.filter(CommunicationLog.timestamp <= datetime.fromisoformat(date_to))
    
    # Order by timestamp (newest first)
    query = query.order_by(CommunicationLog.timestamp.desc())
    
    # Paginate
    total = query.count()
    communications = query.offset((page - 1) * per_page).limit(per_page).all()
    
    return jsonify({
        'communications': [comm.to_dict() for comm in communications],
        'pagination': {
            'page': page,
            'per_page': per_page,
            'total': total,
            'pages': (total + per_page - 1) // per_page
        }
    }), 200


@communications_bp.route('/alumni/<int:alumni_id>', methods=['GET'])
@role_required('admin', 'lead', 'member')
def get_alumni_communications(alumni_id):
    """
    GET /api/communications/alumni/{alumni_id}
    Get all communications for a specific alumni
    """
    alumni = Alumni.query.get_or_404(alumni_id)
    
    communications = CommunicationLog.query.filter_by(alumni_id=alumni_id)\
        .order_by(CommunicationLog.timestamp.desc()).all()
    
    return jsonify({
        'alumni': alumni.to_dict(),
        'communications': [comm.to_dict() for comm in communications]
    }), 200


@communications_bp.route('/user/<int:user_id>', methods=['GET'])
@role_required('admin', 'lead')
def get_user_communications(user_id):
    """
    GET /api/communications/user/{user_id}
    Get all communications by a specific user
    """
    user = User.query.get_or_404(user_id)
    
    communications = CommunicationLog.query.filter_by(user_id=user_id)\
        .order_by(CommunicationLog.timestamp.desc()).all()
    
    return jsonify({
        'user': user.to_dict(),
        'communications': [comm.to_dict() for comm in communications]
    }), 200


@communications_bp.route('/summary', methods=['GET'])
@role_required('admin', 'lead')
def get_communications_summary():
    """
    GET /api/communications/summary
    Get communications summary statistics
    """
    # Get date range (default: last 30 days)
    days = int(request.args.get('days', 30))
    start_date = datetime.utcnow() - timedelta(days=days)
    
    # Total communications in period
    total_comms = CommunicationLog.query.filter(
        CommunicationLog.timestamp >= start_date
    ).count()
    
    # Communications by type
    comm_by_type = db.session.query(
        CommunicationLog.type,
        db.func.count(CommunicationLog.id)
    ).filter(CommunicationLog.timestamp >= start_date)\
    .group_by(CommunicationLog.type).all()
    
    # Communications by outcome
    comm_by_outcome = db.session.query(
        CommunicationLog.outcome,
        db.func.count(CommunicationLog.id)
    ).filter(CommunicationLog.timestamp >= start_date)\
    .group_by(CommunicationLog.outcome).all()
    
    # Top communicators (users with most communications)
    top_users = db.session.query(
        User.name,
        db.func.count(CommunicationLog.id)
    ).join(CommunicationLog)\
    .filter(CommunicationLog.timestamp >= start_date)\
    .group_by(User.id, User.name)\
    .order_by(db.func.count(CommunicationLog.id).desc())\
    .limit(5).all()
    
    # Recent communications
    recent_comms = CommunicationLog.query.filter(
        CommunicationLog.timestamp >= start_date
    ).order_by(CommunicationLog.timestamp.desc()).limit(10).all()
    
    return jsonify({
        'period_days': days,
        'total_communications': total_comms,
        'by_type': [{'type': t, 'count': c} for t, c in comm_by_type],
        'by_outcome': [{'outcome': o, 'count': c} for o, c in comm_by_outcome],
        'top_users': [{'name': name, 'count': count} for name, count in top_users],
        'recent_communications': [comm.to_dict() for comm in recent_comms]
    }), 200


@communications_bp.route('/update/<int:comm_id>', methods=['PUT'])
@role_required('admin', 'lead', 'member')
def update_communication(comm_id):
    """
    PUT /api/communications/update/{comm_id}
    Update a communication log
    """
    communication = CommunicationLog.query.get_or_404(comm_id)
    
    # Check if user owns the communication or is admin/lead
    current_user_id = get_jwt_identity()
    if (communication.user_id != current_user_id and 
        User.query.get(current_user_id).role == 'member'):
        return jsonify({'error': 'Permission denied'}), 403
    
    data = request.get_json()
    
    # Update allowed fields
    if 'subject' in data:
        communication.subject = data['subject']
    if 'message' in data:
        communication.message = data['message']
    if 'status' in data:
        communication.status = data['status']
    if 'outcome' in data:
        communication.outcome = data['outcome']
        
        # Update alumni status based on new outcome
        if data['outcome'] == 'interested':
            communication.alumni.status = 'interested'
        elif data['outcome'] == 'confirmed':
            communication.alumni.status = 'confirmed'
        elif data['outcome'] == 'not_interested':
            communication.alumni.status = 'not_contacted'
    
    # Log activity
    log = ActivityLog(
        user_id=current_user_id,
        action=f"Updated communication log {comm_id}"
    )
    db.session.add(log)
    db.session.commit()
    
    return jsonify({
        'message': 'Communication updated successfully',
        'communication': communication.to_dict()
    }), 200


@communications_bp.route('/delete/<int:comm_id>', methods=['DELETE'])
@role_required('admin', 'lead')
def delete_communication(comm_id):
    """
    DELETE /api/communications/delete/{comm_id}
    Delete a communication log
    """
    communication = CommunicationLog.query.get_or_404(comm_id)
    
    # Log activity before deletion
    log = ActivityLog(
        user_id=get_jwt_identity(),
        action=f"Deleted communication log {comm_id} (alumni: {communication.alumni.name})"
    )
    db.session.add(log)
    
    db.session.delete(communication)
    db.session.commit()
    
    return jsonify({'message': 'Communication deleted successfully'}), 200


@communications_bp.route('/export', methods=['GET'])
@role_required('admin', 'lead')
def export_communications():
    """
    GET /api/communications/export
    Export communications data as CSV
    """
    # Get filters
    alumni_id = request.args.get('alumni_id')
    user_id = request.args.get('user_id')
    date_from = request.args.get('date_from')
    date_to = request.args.get('date_to')
    
    # Build query
    query = CommunicationLog.query
    
    if alumni_id:
        query = query.filter(CommunicationLog.alumni_id == alumni_id)
    if user_id:
        query = query.filter(CommunicationLog.user_id == user_id)
    if date_from:
        query = query.filter(CommunicationLog.timestamp >= datetime.fromisoformat(date_from))
    if date_to:
        query = query.filter(CommunicationLog.timestamp <= datetime.fromisoformat(date_to))
    
    communications = query.order_by(CommunicationLog.timestamp.desc()).all()
    
    # Create CSV data
    csv_data = "Timestamp,Alumni Name,User Name,Type,Direction,Subject,Message,Status,Outcome\n"
    
    for comm in communications:
        csv_data += f'"{comm.timestamp}","{comm.alumni.name}","{comm.user.name}",'
        csv_data += f'"{comm.type}","{comm.direction}","{comm.subject or ""}",'
        csv_data += f'"{comm.message}","{comm.status}","{comm.outcome or ""}"\n'
    
    return jsonify({
        'csv_data': csv_data,
        'filename': f'communications_export_{datetime.utcnow().strftime("%Y%m%d_%H%M%S")}.csv'
    }), 200
