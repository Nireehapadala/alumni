"""
routes/dashboard.py — Aggregated stats for admin, lead, member dashboards
"""
from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity
from sqlalchemy import func
from extensions import db
from models import Alumni, Session, Remuneration, ActivityLog, User, Team, TeamMember, AlumniVerification
from utils.decorators import role_required

dashboard_bp = Blueprint('dashboard', __name__, url_prefix='/api/dashboard')


@dashboard_bp.route('/admin', methods=['GET'])
@role_required('admin')
def admin_dashboard():
    """
    GET /api/dashboard/admin
    Returns overall stats + batch-wise breakdown
    """
    total_alumni = Alumni.query.count()
    total_sessions = Session.query.count()
    pending_sessions = Session.query.filter_by(status='pending').count()
    completed_sessions = Session.query.filter_by(status='completed').count()

    # Status breakdown
    statuses = ['not_contacted', 'contacted', 'interested', 'confirmed', 'completed']
    status_counts = {}
    for s in statuses:
        status_counts[s] = Alumni.query.filter_by(status=s).count()

    # Batch-wise breakdown
    batch_data = db.session.query(
        Alumni.batch,
        func.count(Alumni.id).label('total'),
        func.sum(db.case((Alumni.status == 'completed', 1), else_=0)).label('completed'),
        func.sum(db.case((Alumni.status == 'interested', 1), else_=0)).label('interested')
    ).group_by(Alumni.batch).all()

    batches = [
        {
            'batch': row.batch or 'Unknown',
            'total': row.total,
            'completed': row.completed or 0,
            'interested': row.interested or 0
        }
        for row in batch_data
    ]

    # Remuneration summary
    total_remuneration = db.session.query(func.sum(Remuneration.amount)).scalar() or 0
    paid_remuneration = db.session.query(func.sum(Remuneration.amount)).filter(Remuneration.status == 'paid').scalar() or 0
    pending_remuneration = total_remuneration - paid_remuneration

    # Team performance analytics
    team_performance = db.session.query(
        User.name.label('team_lead_name'),
        func.count(Alumni.id).label('assigned_alumni'),
        func.sum(db.case((Alumni.status == 'completed', 1), else_=0)).label('completed_alumni'),
        func.sum(db.case((Alumni.status == 'interested', 1), else_=0)).label('interested_alumni'),
        func.count(Session.id).label('total_sessions'),
        func.sum(db.case((Session.status == 'completed', 1), else_=0)).label('completed_sessions')
    ).outerjoin(Alumni, User.id == Alumni.assigned_team_lead_id)\
     .outerjoin(Session, User.id == Session.team_lead_id)\
     .filter(User.role == 'lead')\
     .group_by(User.id, User.name).all()

    # Engagement metrics
    engagement_rate = 0
    if total_alumni > 0:
        engaged_alumni = status_counts.get('interested', 0) + status_counts.get('confirmed', 0) + status_counts.get('completed', 0)
        engagement_rate = round((engaged_alumni / total_alumni) * 100, 2)

    # Monthly session trends (last 6 months)
    from datetime import datetime, timedelta
    six_months_ago = datetime.utcnow() - timedelta(days=180)
    monthly_sessions = db.session.query(
        func.strftime('%Y-%m-01', Session.date).label('month'),
        func.count(Session.id).label('sessions'),
        func.sum(db.case((Session.status == 'completed', 1), else_=0)).label('completed')
    ).filter(Session.date >= six_months_ago)\
     .group_by(func.strftime('%Y-%m-01', Session.date))\
     .order_by(func.strftime('%Y-%m-01', Session.date)).all()

    # Verification metrics
    total_verifications = db.session.query(func.count(AlumniVerification.id)).scalar() or 0
    completed_verifications = db.session.query(func.count(AlumniVerification.id)).filter(AlumniVerification.is_verified == True).scalar() or 0
    verification_rate = round((completed_verifications / total_verifications) * 100, 2) if total_verifications > 0 else 0

    # Recent logs
    logs = ActivityLog.query.order_by(ActivityLog.timestamp.desc()).limit(10).all()

    return jsonify({
        'total_alumni': total_alumni,
        'total_sessions': total_sessions,
        'pending_sessions': pending_sessions,
        'completed_sessions': completed_sessions,
        'status_counts': status_counts,
        'batch_breakdown': batches,
        'remuneration': {
            'total': total_remuneration,
            'paid': paid_remuneration,
            'pending': pending_remuneration
        },
        'team_performance': [
            {
                'team_lead_name': row.team_lead_name,
                'assigned_alumni': row.assigned_alumni or 0,
                'completed_alumni': row.completed_alumni or 0,
                'interested_alumni': row.interested_alumni or 0,
                'total_sessions': row.total_sessions or 0,
                'completed_sessions': row.completed_sessions or 0,
                'completion_rate': round(((row.completed_alumni or 0) / (row.assigned_alumni or 1)) * 100, 2)
            }
            for row in team_performance
        ],
        'engagement_metrics': {
            'engagement_rate': engagement_rate,
            'verification_rate': verification_rate,
            'total_verifications': total_verifications,
            'completed_verifications': completed_verifications
        },
        'monthly_trends': [
            {
                'month': row.month,
                'sessions': row.sessions,
                'completed': row.completed
            }
            for row in monthly_sessions
        ],
        'recent_activity': [log.to_dict() for log in logs]
    }), 200


@dashboard_bp.route('/lead', methods=['GET'])
@role_required('lead')
def lead_dashboard():
    """GET /api/dashboard/lead — Team performance stats"""
    user_id = get_jwt_identity()

    total = Alumni.query.filter_by(assigned_team_lead_id=user_id).count()
    statuses = ['not_contacted', 'contacted', 'interested', 'confirmed', 'completed']
    status_counts = {}
    for s in statuses:
        status_counts[s] = Alumni.query.filter_by(assigned_team_lead_id=user_id, status=s).count()

    my_sessions = Session.query.filter_by(team_lead_id=user_id).count()
    pending_sessions = Session.query.filter_by(team_lead_id=user_id, status='pending').count()

    # Member performance - show all team members regardless of alumni assignments
    # Get team lead's team first
    team = Team.query.filter_by(team_lead_id=user_id).first()
    
    if team:
        # Get team members from team_members table
        team_member_records = TeamMember.query.filter_by(team_id=team.id).all()
        member_stats = []
        
        for tm in team_member_records:
            member = User.query.get(tm.user_id)
            if member:
                assigned = Alumni.query.filter_by(assigned_team_lead_id=user_id, assigned_member_id=member.id).count()
                completed = Alumni.query.filter_by(
                    assigned_team_lead_id=user_id, assigned_member_id=member.id, status='completed'
                ).count()
                member_stats.append({
                    'member_id': member.id,
                    'member_name': member.name,
                    'assigned': assigned,
                    'completed': completed
                })
    else:
        member_stats = []

    return jsonify({
        'total_assigned': total,
        'status_counts': status_counts,
        'total_sessions': my_sessions,
        'pending_sessions': pending_sessions,
        'member_performance': member_stats
    }), 200


@dashboard_bp.route('/member', methods=['GET'])
@role_required('member')
def member_dashboard():
    """GET /api/dashboard/member — Personal task summary"""
    user_id = get_jwt_identity()

    total = Alumni.query.filter_by(assigned_member_id=user_id).count()
    statuses = ['not_contacted', 'contacted', 'interested', 'confirmed', 'completed']
    status_counts = {}
    for s in statuses:
        status_counts[s] = Alumni.query.filter_by(assigned_member_id=user_id, status=s).count()

    return jsonify({
        'total_assigned': total,
        'status_counts': status_counts
    }), 200