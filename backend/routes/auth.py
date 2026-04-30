"""
routes/auth.py — Authentication: login, register (admin-only), get current user
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from extensions import db
from models import User, ActivityLog
from utils.decorators import role_required

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')


@auth_bp.route('/login', methods=['POST'])
def login():
    """
    POST /api/auth/login
    Body: { email, password }
    Returns: { token, user }
    """
    data = request.get_json()
    if not data or not data.get('email') or not data.get('password'):
        return jsonify({'error': 'Email and password required'}), 400

    user = User.query.filter_by(email=data['email'].strip().lower()).first()
    if not user or not user.check_password(data['password']):
        return jsonify({'error': 'Invalid credentials'}), 401

    token = create_access_token(identity=str(user.id))

    # Log login
    log = ActivityLog(user_id=user.id, action=f"User '{user.name}' logged in")
    db.session.add(log)
    db.session.commit()

    return jsonify({'token': token, 'user': user.to_dict()}), 200


@auth_bp.route('/register', methods=['POST'])
@role_required('admin')
def register():
    """
    POST /api/auth/register  [Admin only]
    Body: { name, email, password, role }
    Creates a new system user (team lead or member)
    """
    data = request.get_json()
    required = ['name', 'email', 'password', 'role']
    for field in required:
        if not data.get(field):
            return jsonify({'error': f'Missing field: {field}'}), 400

    if data['role'] not in ('admin', 'lead', 'member'):
        return jsonify({'error': 'Role must be admin, lead, or member'}), 400

    if User.query.filter_by(email=data['email'].strip().lower()).first():
        return jsonify({'error': 'Email already registered'}), 409

    user = User(
        name=data['name'].strip(),
        email=data['email'].strip().lower(),
        role=data['role']
    )
    user.set_password(data['password'])
    db.session.add(user)

    admin_id = get_jwt_identity()
    log = ActivityLog(user_id=admin_id, action=f"Created user '{user.name}' with role '{user.role}'")
    db.session.add(log)
    db.session.commit()

    return jsonify({'message': 'User created', 'user': user.to_dict()}), 201


@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def me():
    """GET /api/auth/me — Returns current user info"""
    user_id = get_jwt_identity()
    user = User.query.get_or_404(user_id)
    return jsonify(user.to_dict()), 200


@auth_bp.route('/users', methods=['GET'])
@role_required('admin', 'lead')
def list_users():
    """GET /api/auth/users — List all users (admin/lead)"""
    role_filter = request.args.get('role')
    query = User.query
    if role_filter:
        query = query.filter_by(role=role_filter)
    users = query.order_by(User.name).all()
    return jsonify([u.to_dict() for u in users]), 200