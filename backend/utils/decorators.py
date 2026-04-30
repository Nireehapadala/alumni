"""
utils/decorators.py — Role-based access control decorators
"""
from functools import wraps
from flask import jsonify
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
from models import User


def role_required(*roles):
    """
    Decorator to restrict access to specific roles.
    Usage: @role_required('admin') or @role_required('admin', 'lead')
    """
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            verify_jwt_in_request()
            user_id = get_jwt_identity()
            user = User.query.get(user_id)
            if not user:
                return jsonify({'error': 'User not found'}), 404
            if user.role not in roles:
                return jsonify({'error': f'Access denied. Required role: {", ".join(roles)}'}), 403
            return fn(*args, **kwargs)
        return wrapper
    return decorator


def log_action(db, user_id, action):
    """Helper to write an activity log entry"""
    from models import ActivityLog
    log = ActivityLog(user_id=user_id, action=action)
    db.session.add(log)
    # Caller must commit