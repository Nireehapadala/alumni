"""
routes/analytics.py - Comprehensive reporting and analytics system

Provides detailed analytics for:
- Session statistics and trends
- Mentorship program metrics
- Student engagement data
- Alumni participation rates
- Feedback analysis
- Monthly and yearly reports
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt_identity
from sqlalchemy import func, extract, and_, or_
from datetime import datetime, timedelta
import calendar

from extensions import db
from models import (
    User, Alumni, Session, SessionInvitation, MentorshipRequest,
    SessionRegistration, Attendance, Feedback, ActivityLog
)
from utils.decorators import role_required

analytics_bp = Blueprint('analytics', __name__, url_prefix='/api/analytics')


@analytics_bp.route('/overview', methods=['GET'])
@role_required('admin', 'faculty')
def get_overview_analytics():
    """
    GET /api/analytics/overview
    Get comprehensive overview statistics
    """
    try:
        # User statistics
        total_users = User.query.count()
        students = User.query.filter_by(role='student').count()
        alumni_users = User.query.filter_by(role='alumni').count()
        faculty = User.query.filter_by(role='faculty').count()
        
        # Alumni statistics
        total_alumni = Alumni.query.count()
        verified_alumni = Alumni.query.join(Alumni.verification).filter(
            Alumni.verification.is_verified == True
        ).count()
        
        # Session statistics
        total_sessions = Session.query.count()
        completed_sessions = Session.query.filter_by(status='completed').count()
        approved_sessions = Session.query.filter_by(status='approved').count()
        
        # Mentorship statistics
        total_mentorship_requests = MentorshipRequest.query.count()
        completed_mentorship = MentorshipRequest.query.filter_by(status='completed').count()
        accepted_mentorship = MentorshipRequest.query.filter_by(status='accepted').count()
        
        # Registration statistics
        total_registrations = SessionRegistration.query.count()
        attended_sessions = SessionRegistration.query.filter_by(status='attended').count()
        
        # Feedback statistics
        total_feedback = Feedback.query.count()
        avg_rating = db.session.query(func.avg(Feedback.rating)).scalar() or 0
        
        return jsonify({
            'users': {
                'total': total_users,
                'students': students,
                'alumni': alumni_users,
                'faculty': faculty
            },
            'alumni_records': {
                'total': total_alumni,
                'verified': verified_alumni,
                'verification_rate': round((verified_alumni / total_alumni * 100) if total_alumni > 0 else 0, 2)
            },
            'sessions': {
                'total': total_sessions,
                'completed': completed_sessions,
                'approved': approved_sessions,
                'completion_rate': round((completed_sessions / total_sessions * 100) if total_sessions > 0 else 0, 2)
            },
            'mentorship': {
                'total_requests': total_mentorship_requests,
                'completed': completed_mentorship,
                'accepted': accepted_mentorship,
                'completion_rate': round((completed_mentorship / total_mentorship_requests * 100) if total_mentorship_requests > 0 else 0, 2)
            },
            'engagement': {
                'total_registrations': total_registrations,
                'attended_sessions': attended_sessions,
                'attendance_rate': round((attended_sessions / total_registrations * 100) if total_registrations > 0 else 0, 2),
                'total_feedback': total_feedback,
                'average_rating': round(float(avg_rating), 2)
            }
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@analytics_bp.route('/sessions/monthly', methods=['GET'])
@role_required('admin', 'faculty')
def get_monthly_session_analytics():
    """
    GET /api/analytics/sessions/monthly
    Get monthly session statistics for the past 12 months
    """
    try:
        # Get sessions for the past 12 months
        twelve_months_ago = datetime.utcnow() - timedelta(days=365)
        
        monthly_data = db.session.query(
            extract('year', Session.created_at).label('year'),
            extract('month', Session.created_at).label('month'),
            func.count(Session.id).label('total_sessions'),
            func.sum(func.case([(Session.status == 'completed', 1)], else_=0)).label('completed_sessions'),
            func.sum(func.case([(Session.status == 'approved', 1)], else_=0)).label('approved_sessions')
        ).filter(
            Session.created_at >= twelve_months_ago
        ).group_by(
            extract('year', Session.created_at),
            extract('month', Session.created_at)
        ).order_by(
            extract('year', Session.created_at),
            extract('month', Session.created_at)
        ).all()
        
        # Format the data
        result = []
        for year, month, total, completed, approved in monthly_data:
            result.append({
                'month': f"{int(year)}-{int(month):02d}",
                'month_name': calendar.month_name[int(month)],
                'total_sessions': total,
                'completed_sessions': completed,
                'approved_sessions': approved,
                'completion_rate': round((completed / total * 100) if total > 0 else 0, 2)
            })
        
        return jsonify(result), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@analytics_bp.route('/mentorship/trends', methods=['GET'])
@role_required('admin', 'faculty')
def get_mentorship_trends():
    """
    GET /api/analytics/mentorship/trends
    Get mentorship program trends and statistics
    """
    try:
        # Mentorship request trends (last 6 months)
        six_months_ago = datetime.utcnow() - timedelta(days=180)
        
        monthly_mentorship = db.session.query(
            extract('year', MentorshipRequest.created_at).label('year'),
            extract('month', MentorshipRequest.created_at).label('month'),
            func.count(MentorshipRequest.id).label('total_requests'),
            func.sum(func.case([(MentorshipRequest.status == 'completed', 1)], else_=0)).label('completed'),
            func.sum(func.case([(MentorshipRequest.status == 'accepted', 1)], else_=0)).label('accepted')
        ).filter(
            MentorshipRequest.created_at >= six_months_ago
        ).group_by(
            extract('year', MentorshipRequest.created_at),
            extract('month', MentorshipRequest.created_at)
        ).order_by(
            extract('year', MentorshipRequest.created_at),
            extract('month', MentorshipRequest.created_at)
        ).all()
        
        # Popular topics
        popular_topics = db.session.query(
            MentorshipRequest.topic,
            func.count(MentorshipRequest.id).label('count')
        ).filter(
            MentorshipRequest.status.in_(['accepted', 'completed'])
        ).group_by(
            MentorshipRequest.topic
        ).order_by(
            func.count(MentorshipRequest.id).desc()
        ).limit(10).all()
        
        # Mode preferences
        mode_stats = db.session.query(
            MentorshipRequest.mode,
            func.count(MentorshipRequest.id).label('count')
        ).filter(
            MentorshipRequest.mode.isnot(None)
        ).group_by(
            MentorshipRequest.mode
        ).all()
        
        # Response time analysis (days between request and response)
        avg_response_time = db.session.query(
            func.avg(
                func.julianday(MentorshipRequest.responded_at) - 
                func.julianday(MentorshipRequest.created_at)
            )
        ).filter(
            MentorshipRequest.responded_at.isnot(None)
        ).scalar() or 0
        
        return jsonify({
            'monthly_trends': [
                {
                    'month': f"{int(year)}-{int(month):02d}",
                    'total_requests': total,
                    'completed': completed,
                    'accepted': accepted
                }
                for year, month, total, completed, accepted in monthly_mentorship
            ],
            'popular_topics': [
                {'topic': topic, 'count': count}
                for topic, count in popular_topics
            ],
            'mode_preferences': [
                {'mode': mode, 'count': count}
                for mode, count in mode_stats
            ],
            'average_response_days': round(float(avg_response_time), 2)
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@analytics_bp.route('/engagement/student', methods=['GET'])
@role_required('admin', 'faculty')
def get_student_engagement_analytics():
    """
    GET /api/analytics/engagement/student
    Get detailed student engagement analytics
    """
    try:
        # Registration trends
        registration_trends = db.session.query(
            extract('year', SessionRegistration.registered_at).label('year'),
            extract('month', SessionRegistration.registered_at).label('month'),
            func.count(SessionRegistration.id).label('registrations'),
            func.sum(func.case([(SessionRegistration.status == 'attended', 1)], else_=0)).label('attended')
        ).filter(
            SessionRegistration.registered_at >= datetime.utcnow() - timedelta(days=180)
        ).group_by(
            extract('year', SessionRegistration.registered_at),
            extract('month', SessionRegistration.registered_at)
        ).order_by(
            extract('year', SessionRegistration.registered_at),
            extract('month', SessionRegistration.registered_at)
        ).all()
        
        # Most active students
        active_students = db.session.query(
            User.name,
            User.email,
            func.count(SessionRegistration.id).label('registration_count'),
            func.sum(func.case([(SessionRegistration.status == 'attended', 1)], else_=0)).label('attendance_count')
        ).join(
            SessionRegistration, User.id == SessionRegistration.student_id
        ).group_by(
            User.id, User.name, User.email
        ).order_by(
            func.count(SessionRegistration.id).desc()
        ).limit(10).all()
        
        # Session popularity
        popular_sessions = db.session.query(
            Session.topic,
            func.count(SessionRegistration.id).label('registration_count'),
            func.sum(func.case([(SessionRegistration.status == 'attended', 1)], else_=0)).label('attendance_count')
        ).join(
            SessionRegistration, Session.id == SessionRegistration.session_id
        ).group_by(
            Session.id, Session.topic
        ).order_by(
            func.count(SessionRegistration.id).desc()
        ).limit(10).all()
        
        # Department-wise engagement
        dept_engagement = db.session.query(
            User.department,
            func.count(SessionRegistration.id).label('registrations'),
            func.count(func.distinct(User.id)).label('unique_students')
        ).join(
            SessionRegistration, User.id == SessionRegistration.student_id
        ).filter(
            User.department.isnot(None)
        ).group_by(
            User.department
        ).order_by(
            func.count(SessionRegistration.id).desc()
        ).all()
        
        return jsonify({
            'registration_trends': [
                {
                    'month': f"{int(year)}-{int(month):02d}",
                    'registrations': registrations,
                    'attended': attended,
                    'attendance_rate': round((attended / registrations * 100) if registrations > 0 else 0, 2)
                }
                for year, month, registrations, attended in registration_trends
            ],
            'most_active_students': [
                {
                    'name': name,
                    'email': email,
                    'registrations': registration_count,
                    'attended': attendance_count
                }
                for name, email, registration_count, attendance_count in active_students
            ],
            'popular_sessions': [
                {
                    'topic': topic,
                    'registrations': registration_count,
                    'attended': attendance_count
                }
                for topic, registration_count, attendance_count in popular_sessions
            ],
            'department_engagement': [
                {
                    'department': department,
                    'registrations': registrations,
                    'unique_students': unique_students
                }
                for department, registrations, unique_students in dept_engagement
            ]
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@analytics_bp.route('/alumni/performance', methods=['GET'])
@role_required('admin', 'faculty')
def get_alumni_performance_analytics():
    """
    GET /api/analytics/alumni/performance
    Get alumni participation and performance analytics
    """
    try:
        # Alumni invitation response rates
        invitation_stats = db.session.query(
            SessionInvitation.status,
            func.count(SessionInvitation.id).label('count')
        ).group_by(
            SessionInvitation.status
        ).all()
        
        total_invitations = sum(count for _, count in invitation_stats)
        invitation_response_rates = {
            status: round((count / total_invitations * 100) if total_invitations > 0 else 0, 2)
            for status, count in invitation_stats
        }
        
        # Top performing alumni (by sessions completed)
        top_alumni = db.session.query(
            Alumni.name,
            Alumni.company,
            Alumni.job_role,
            func.count(Session.id).label('sessions_completed'),
            func.avg(Feedback.rating).label('average_rating')
        ).join(
            Session, Alumni.id == Session.alumni_id
        ).outerjoin(
            Feedback, and_(
                Feedback.session_id == Session.id,
                Feedback.feedback_type == 'session'
            )
        ).filter(
            Session.status == 'completed'
        ).group_by(
            Alumni.id, Alumni.name, Alumni.company, Alumni.job_role
        ).order_by(
            func.count(Session.id).desc()
        ).limit(10).all()
        
        # Alumni mentorship participation
        mentorship_alumni = db.session.query(
            Alumni.name,
            Alumni.company,
            func.count(MentorshipRequest.id).label('mentorship_requests'),
            func.sum(func.case([(MentorshipRequest.status == 'completed', 1)], else_=0)).label('completed_mentorship')
        ).join(
            MentorshipRequest, Alumni.id == MentorshipRequest.alumni_id
        ).group_by(
            Alumni.id, Alumni.name, Alumni.company
        ).order_by(
            func.count(MentorshipRequest.id).desc()
        ).limit(10).all()
        
        # Company-wise participation
        company_stats = db.session.query(
            Alumni.company,
            func.count(func.distinct(Alumni.id)).label('alumni_count'),
            func.count(Session.id).label('sessions_conducted')
        ).join(
            Session, Alumni.id == Session.alumni_id
        ).filter(
            Alumni.company.isnot(None),
            Session.status == 'completed'
        ).group_by(
            Alumni.company
        ).order_by(
            func.count(Session.id).desc()
        ).limit(10).all()
        
        return jsonify({
            'invitation_response_rates': invitation_response_rates,
            'top_performing_alumni': [
                {
                    'name': name,
                    'company': company,
                    'job_role': job_role,
                    'sessions_completed': sessions_completed,
                    'average_rating': round(float(average_rating), 2) if average_rating else 0
                }
                for name, company, job_role, sessions_completed, average_rating in top_alumni
            ],
            'mentorship_participation': [
                {
                    'name': name,
                    'company': company,
                    'requests_received': mentorship_requests,
                    'completed_sessions': completed_mentorship
                }
                for name, company, mentorship_requests, completed_mentorship in mentorship_alumni
            ],
            'company_participation': [
                {
                    'company': company,
                    'alumni_count': alumni_count,
                    'sessions_conducted': sessions_conducted
                }
                for company, alumni_count, sessions_conducted in company_stats
            ]
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@analytics_bp.route('/feedback/analysis', methods=['GET'])
@role_required('admin', 'faculty')
def get_feedback_analysis():
    """
    GET /api/analytics/feedback/analysis
    Get comprehensive feedback analysis
    """
    try:
        # Overall rating distribution
        rating_distribution = db.session.query(
            Feedback.rating,
            func.count(Feedback.id).label('count')
        ).group_by(
            Feedback.rating
        ).order_by(
            Feedback.rating
        ).all()
        
        # Feedback trends over time
        feedback_trends = db.session.query(
            extract('year', Feedback.created_at).label('year'),
            extract('month', Feedback.created_at).label('month'),
            func.count(Feedback.id).label('feedback_count'),
            func.avg(Feedback.rating).label('average_rating')
        ).filter(
            Feedback.created_at >= datetime.utcnow() - timedelta(days=180)
        ).group_by(
            extract('year', Feedback.created_at),
            extract('month', Feedback.created_at)
        ).order_by(
            extract('year', Feedback.created_at),
            extract('month', Feedback.created_at)
        ).all()
        
        # Feedback by type (session vs mentorship)
        feedback_by_type = db.session.query(
            Feedback.feedback_type,
            func.count(Feedback.id).label('count'),
            func.avg(Feedback.rating).label('average_rating')
        ).group_by(
            Feedback.feedback_type
        ).all()
        
        # Highest rated sessions/alumni
        highest_rated = db.session.query(
            Session.topic,
            Alumni.name,
            func.avg(Feedback.rating).label('avg_rating'),
            func.count(Feedback.id).label('feedback_count')
        ).join(
            Feedback, and_(
                Session.id == Feedback.session_id,
                Feedback.feedback_type == 'session'
            )
        ).join(
            Alumni, Session.alumni_id == Alumni.id
        ).group_by(
            Session.id, Session.topic, Alumni.name
        ).having(
            func.count(Feedback.id) >= 3  # At least 3 feedback entries
        ).order_by(
            func.avg(Feedback.rating).desc()
        ).limit(10).all()
        
        # Common feedback themes (simple keyword analysis)
        all_comments = db.session.query(Feedback.comments).filter(
            Feedback.comments.isnot(None),
            Feedback.comments != ''
        ).all()
        
        # Simple keyword frequency analysis
        common_words = {}
        for comment, in all_comments:
            words = comment.lower().split()
            for word in words:
                if len(word) > 3 and word.isalpha():  # Filter short words and non-alphabetic
                    common_words[word] = common_words.get(word, 0) + 1
        
        # Get top 10 most common words
        top_keywords = sorted(common_words.items(), key=lambda x: x[1], reverse=True)[:10]
        
        return jsonify({
            'rating_distribution': [
                {'rating': rating, 'count': count}
                for rating, count in rating_distribution
            ],
            'monthly_trends': [
                {
                    'month': f"{int(year)}-{int(month):02d}",
                    'feedback_count': feedback_count,
                    'average_rating': round(float(average_rating), 2)
                }
                for year, month, feedback_count, average_rating in feedback_trends
            ],
            'by_type': [
                {
                    'type': feedback_type,
                    'count': count,
                    'average_rating': round(float(average_rating), 2)
                }
                for feedback_type, count, average_rating in feedback_by_type
            ],
            'highest_rated': [
                {
                    'topic': topic,
                    'alumni_name': name,
                    'average_rating': round(float(avg_rating), 2),
                    'feedback_count': feedback_count
                }
                for topic, name, avg_rating, feedback_count in highest_rated
            ],
            'common_keywords': [
                {'word': word, 'frequency': frequency}
                for word, frequency in top_keywords
            ]
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@analytics_bp.route('/export/report', methods=['GET'])
@role_required('admin')
def export_comprehensive_report():
    """
    GET /api/analytics/export/report
    Generate comprehensive report for export
    Query parameters:
    - format: json | csv (default: json)
    - period: monthly | quarterly | yearly (default: monthly)
    - start_date: ISO date string
    - end_date: ISO date string
    """
    try:
        report_format = request.args.get('format', 'json')
        period = request.args.get('period', 'monthly')
        start_date = request.args.get('start_date')
        end_date = request.args.get('end_date')
        
        # Parse dates if provided
        if start_date:
            start_date = datetime.fromisoformat(start_date.replace('Z', '+00:00'))
        else:
            start_date = datetime.utcnow() - timedelta(days=365)
            
        if end_date:
            end_date = datetime.fromisoformat(end_date.replace('Z', '+00:00'))
        else:
            end_date = datetime.utcnow()
        
        # Get comprehensive data for the period
        overview = get_overview_analytics().get_json()
        monthly_sessions = get_monthly_session_analytics().get_json()
        mentorship_trends = get_mentorship_trends().get_json()
        student_engagement = get_student_engagement_analytics().get_json()
        alumni_performance = get_alumni_performance_analytics().get_json()
        feedback_analysis = get_feedback_analysis().get_json()
        
        report_data = {
            'report_metadata': {
                'generated_at': datetime.utcnow().isoformat(),
                'period': period,
                'start_date': start_date.isoformat(),
                'end_date': end_date.isoformat(),
                'format': report_format
            },
            'overview': overview,
            'monthly_sessions': monthly_sessions,
            'mentorship_trends': mentorship_trends,
            'student_engagement': student_engagement,
            'alumni_performance': alumni_performance,
            'feedback_analysis': feedback_analysis
        }
        
        if report_format == 'csv':
            # For CSV export, you would typically convert to CSV format
            # For now, return JSON with note about CSV conversion
            return jsonify({
                'message': 'CSV export requires additional implementation',
                'data': report_data
            }), 200
        
        return jsonify(report_data), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500
