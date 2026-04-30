"""
routes/logs.py — Activity log viewer (admin only).

Endpoints:
    GET /api/logs/          Paginated activity log list
    GET /api/logs/user/<id> Logs for a specific user
"""
from flask import Blueprint, request, jsonify
from models import ActivityLog, User
from utils.decorators import role_required

logs_bp = Blueprint('logs', __name__, url_prefix='/api/logs')


@logs_bp.route('/', methods=['GET'])
@role_required('admin', 'lead')
def get_logs():
    """
    GET /api/logs/
    Query params:
        limit  — number of records to return (default 50, max 200)
        offset — skip N records for pagination (default 0)
        user_id — filter logs by a specific user
    Returns logs ordered by newest first.
    """
    limit = min(int(request.args.get('limit', 50)), 200)
    offset = int(request.args.get('offset', 0))
    user_filter = request.args.get('user_id', type=int)

    query = ActivityLog.query
    if user_filter:
        query = query.filter_by(user_id=user_filter)

    total = query.count()
    logs = (
        query
        .order_by(ActivityLog.timestamp.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )

    return jsonify({
        'total': total,
        'limit': limit,
        'offset': offset,
        'logs': [log.to_dict() for log in logs]
    }), 200


@logs_bp.route('/user/<int:user_id>', methods=['GET'])
@role_required('admin', 'lead')
def get_user_logs(user_id):
    """
    GET /api/logs/user/<user_id>
    Returns all activity logs for a specific user.
    """
    user = User.query.get_or_404(user_id)
    limit = min(int(request.args.get('limit', 50)), 200)

    logs = (
        ActivityLog.query
        .filter_by(user_id=user_id)
        .order_by(ActivityLog.timestamp.desc())
        .limit(limit)
        .all()
    )

    return jsonify({
        'user': user.to_dict(),
        'total': len(logs),
        'logs': [log.to_dict() for log in logs]
    }), 200