"""
routes/remuneration.py — Remuneration (honorarium) management.

Endpoints:
    GET    /api/remuneration/                  List all payment records  [Admin]
    POST   /api/remuneration/                  Create a payment record   [Admin]
    GET    /api/remuneration/<id>              Get single record          [Admin]
    PATCH  /api/remuneration/<id>/mark-paid   Mark as paid               [Admin]
    PATCH  /api/remuneration/<id>/amount      Update payment amount      [Admin]
    DELETE /api/remuneration/<id>             Delete a record            [Admin]
    GET    /api/remuneration/summary          Totals & pending count     [Admin]
"""
from datetime import datetime

from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt_identity

from extensions import db
from models import Remuneration, Alumni, Session, ActivityLog
from utils.decorators import role_required

remuneration_bp = Blueprint('remuneration', __name__, url_prefix='/api/remuneration')


# ── Helper ────────────────────────────────────────────────────────────────────

def _log(user_id, action):
    """Write an activity log entry without committing."""
    db.session.add(ActivityLog(user_id=user_id, action=action))


# ── Routes ────────────────────────────────────────────────────────────────────

@remuneration_bp.route('/', methods=['GET'])
@role_required('admin')
def list_remuneration():
    """
    GET /api/remuneration/
    Optional query params:
        status  — filter by 'pending' or 'paid'
        alumni_id — filter by alumni
    Returns a list of remuneration records sorted by creation (newest first).
    """
    query = Remuneration.query

    status_filter = request.args.get('status')
    alumni_filter = request.args.get('alumni_id', type=int)

    if status_filter in ('pending', 'paid'):
        query = query.filter_by(status=status_filter)
    if alumni_filter:
        query = query.filter_by(alumni_id=alumni_filter)

    records = query.order_by(Remuneration.id.desc()).all()
    return jsonify([r.to_dict() for r in records]), 200


@remuneration_bp.route('/summary', methods=['GET'])
@role_required('admin')
def summary():
    """
    GET /api/remuneration/summary
    Returns aggregate totals — useful for dashboard cards.
    """
    from sqlalchemy import func

    total_paid = (
        db.session.query(func.sum(Remuneration.amount))
        .filter_by(status='paid')
        .scalar() or 0.0
    )
    total_pending = (
        db.session.query(func.sum(Remuneration.amount))
        .filter_by(status='pending')
        .scalar() or 0.0
    )
    count_paid = Remuneration.query.filter_by(status='paid').count()
    count_pending = Remuneration.query.filter_by(status='pending').count()

    return jsonify({
        'total_paid': round(total_paid, 2),
        'total_pending': round(total_pending, 2),
        'count_paid': count_paid,
        'count_pending': count_pending,
        'grand_total': round(total_paid + total_pending, 2),
    }), 200


@remuneration_bp.route('/<int:rem_id>', methods=['GET'])
@role_required('admin')
def get_remuneration(rem_id):
    """GET /api/remuneration/<id>"""
    r = Remuneration.query.get_or_404(rem_id)
    return jsonify(r.to_dict()), 200


@remuneration_bp.route('/', methods=['POST'])
@role_required('admin')
def create_remuneration():
    """
    POST /api/remuneration/
    Body: {
        alumni_id   : int  (required),
        session_id  : int  (required),
        amount      : float (default 0.0)
    }
    Creates a payment record with status 'pending'.
    One record per session — returns 409 if already exists.
    """
    data = request.get_json(silent=True) or {}

    alumni_id = data.get('alumni_id')
    session_id = data.get('session_id')

    if not alumni_id or not session_id:
        return jsonify({'error': 'alumni_id and session_id are required'}), 400

    # Validate alumni exists
    alumni = Alumni.query.get(alumni_id)
    if not alumni:
        return jsonify({'error': f'Alumni #{alumni_id} not found'}), 404

    # Validate session exists
    session = Session.query.get(session_id)
    if not session:
        return jsonify({'error': f'Session #{session_id} not found'}), 404

    # Prevent duplicate payment records for the same session
    existing = Remuneration.query.filter_by(session_id=session_id).first()
    if existing:
        return jsonify({
            'error': f'A remuneration record already exists for session #{session_id}',
            'existing_id': existing.id
        }), 409

    amount = data.get('amount', 0.0)
    if not isinstance(amount, (int, float)) or amount < 0:
        return jsonify({'error': 'amount must be a non-negative number'}), 400

    r = Remuneration(
        alumni_id=alumni_id,
        session_id=session_id,
        amount=float(amount),
        status='pending'
    )
    db.session.add(r)

    user_id = get_jwt_identity()
    _log(user_id, f"Created remuneration record for alumni '{alumni.name}' — ₹{amount} (pending)")
    db.session.commit()

    return jsonify(r.to_dict()), 201


@remuneration_bp.route('/<int:rem_id>/mark-paid', methods=['PATCH'])
@role_required('admin')
def mark_paid(rem_id):
    """
    PATCH /api/remuneration/<id>/mark-paid
    Marks a pending record as paid and stamps paid_at timestamp.
    """
    r = Remuneration.query.get_or_404(rem_id)

    if r.status == 'paid':
        return jsonify({'error': 'Record is already marked as paid'}), 400

    r.status = 'paid'
    r.paid_at = datetime.utcnow()

    user_id = get_jwt_identity()
    _log(user_id, f"Marked remuneration #{rem_id} as PAID (₹{r.amount}) for alumni '{r.alumni.name if r.alumni else rem_id}'")
    db.session.commit()

    return jsonify(r.to_dict()), 200


@remuneration_bp.route('/<int:rem_id>/amount', methods=['PATCH'])
@role_required('admin')
def update_amount(rem_id):
    """
    PATCH /api/remuneration/<id>/amount
    Body: { amount: float }
    Updates the payment amount. Only allowed while status is 'pending'.
    """
    r = Remuneration.query.get_or_404(rem_id)

    if r.status == 'paid':
        return jsonify({'error': 'Cannot change amount after payment is marked paid'}), 400

    data = request.get_json(silent=True) or {}
    new_amount = data.get('amount')

    if new_amount is None:
        return jsonify({'error': 'amount is required'}), 400
    if not isinstance(new_amount, (int, float)) or new_amount < 0:
        return jsonify({'error': 'amount must be a non-negative number'}), 400

    old_amount = r.amount
    r.amount = float(new_amount)

    user_id = get_jwt_identity()
    _log(user_id, f"Updated remuneration #{rem_id} amount: ₹{old_amount} → ₹{new_amount}")
    db.session.commit()

    return jsonify(r.to_dict()), 200


@remuneration_bp.route('/<int:rem_id>', methods=['DELETE'])
@role_required('admin')
def delete_remuneration(rem_id):
    """
    DELETE /api/remuneration/<id>
    Deletes a remuneration record. Only allowed for 'pending' records.
    Paid records cannot be deleted (audit trail integrity).
    """
    r = Remuneration.query.get_or_404(rem_id)

    if r.status == 'paid':
        return jsonify({'error': 'Cannot delete a paid remuneration record. Mark it as pending first if needed.'}), 400

    alumni_name = r.alumni.name if r.alumni else f'#{r.alumni_id}'
    user_id = get_jwt_identity()
    _log(user_id, f"Deleted remuneration #{rem_id} for alumni '{alumni_name}' (₹{r.amount})")

    db.session.delete(r)
    db.session.commit()

    return jsonify({'message': f'Remuneration #{rem_id} deleted successfully'}), 200