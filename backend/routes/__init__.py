"""
routes/__init__.py — Central blueprint registry.

Import and register every route blueprint here.
app.py calls register_routes(app) once during startup.
"""
from routes.auth import auth_bp
from routes.alumni import alumni_bp
from routes.sessions import sessions_bp
from routes.remuneration import remuneration_bp
from routes.reports import reports_bp
from routes.dashboard import dashboard_bp
from routes.logs import logs_bp
from routes.teams import teams_bp
from routes.verification import verification_bp
from routes.attendance import attendance_bp
from routes.communications import communications_bp
from routes.email import email_bp
from routes.session_invitations import session_invitations_bp
from routes.mentorship import mentorship_bp
from routes.registrations import registrations_bp
from routes.feedback import feedback_bp
from routes.analytics import analytics_bp


def register_routes(app):
    """Register all blueprints with the Flask application."""
    app.register_blueprint(auth_bp)          # /api/auth/
    app.register_blueprint(alumni_bp)        # /api/alumni/
    app.register_blueprint(sessions_bp)      # /api/sessions/
    app.register_blueprint(remuneration_bp)  # /api/remuneration/
    app.register_blueprint(reports_bp)       # /api/reports/
    app.register_blueprint(dashboard_bp)     # /api/dashboard/
    app.register_blueprint(logs_bp)          # /api/logs/
    app.register_blueprint(teams_bp)         # teams blueprint has its own prefix
    app.register_blueprint(verification_bp)  # /api/verification/
    app.register_blueprint(attendance_bp)    # /api/attendance/
    app.register_blueprint(communications_bp) # /api/communications/
    app.register_blueprint(email_bp)          # /api/email/
    app.register_blueprint(session_invitations_bp)  # /api/session-invitations/
    app.register_blueprint(mentorship_bp)     # /api/mentorship/
    app.register_blueprint(registrations_bp)  # /api/registrations/
    app.register_blueprint(feedback_bp)       # /api/feedback/
    app.register_blueprint(analytics_bp)      # /api/analytics/