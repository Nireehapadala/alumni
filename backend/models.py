"""
models.py — Database models for Alumni Engagement System
"""
from datetime import datetime
from extensions import db
from werkzeug.security import generate_password_hash, check_password_hash


class User(db.Model):
    """System users: Student, Alumni, Faculty, Admin"""
    __tablename__ = 'users'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    # role: 'student' | 'alumni' | 'faculty' | 'admin'
    role = db.Column(db.String(20), nullable=False, default='student')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Additional fields for different roles
    student_id = db.Column(db.String(20), unique=True, nullable=True)  # For students
    graduation_year = db.Column(db.Integer, nullable=True)  # For alumni
    department = db.Column(db.String(100), nullable=True)  # For faculty/students
    phone = db.Column(db.String(20), nullable=True)

    # Relationships
    assigned_alumni_lead = db.relationship(
        'Alumni', foreign_keys='Alumni.assigned_team_lead_id', back_populates='team_lead', lazy=True)
    assigned_alumni_member = db.relationship(
        'Alumni', foreign_keys='Alumni.assigned_member_id', back_populates='team_member', lazy=True)
    led_team = db.relationship('Team', back_populates='team_lead')
    team_memberships = db.relationship('TeamMember', back_populates='user')

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    def to_dict(self):
        return {
            'id': str(self.id),  # Ensure ID is string for JWT
            'name': str(self.name) if self.name else '',
            'email': str(self.email) if self.email else '',
            'role': str(self.role) if self.role else '',
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class Team(db.Model):
    """Team with 4 members (1 lead + 3 members) for batch assignment"""
    __tablename__ = 'teams'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)  # e.g., "Team Alpha", "Team Beta"
    description = db.Column(db.String(500))
    
    # Team lead (required)
    team_lead_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    
    # Batch assigned to this team
    assigned_batch = db.Column(db.String(20))  # e.g., "2019-23"
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    team_lead = db.relationship('User', foreign_keys=[team_lead_id], back_populates='led_team')
    team_members = db.relationship('TeamMember', backref='team', lazy=True, cascade='all, delete-orphan')
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'description': self.description,
            'team_lead_id': self.team_lead_id,
            'team_lead_name': self.team_lead.name if self.team_lead else None,
            'assigned_batch': self.assigned_batch,
            'team_members': [member.to_dict() for member in self.team_members],
            'member_count': len(self.team_members),
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }


class TeamMember(db.Model):
    """Team members belonging to a team"""
    __tablename__ = 'team_members'

    id = db.Column(db.Integer, primary_key=True)
    team_id = db.Column(db.Integer, db.ForeignKey('teams.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    user = db.relationship('User', back_populates='team_memberships')
    
    def to_dict(self):
        return {
            'id': self.id,
            'team_id': self.team_id,
            'user_id': self.user_id,
            'user_name': self.user.name if self.user else None,
            'user_email': self.user.email if self.user else None,
            'user_role': self.user.role if self.user else None,
            'created_at': self.created_at.isoformat()
        }


class Alumni(db.Model):
    """Core alumni record"""
    __tablename__ = 'alumni'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    batch = db.Column(db.String(20))           # e.g. "2019-23"
    email = db.Column(db.String(120))
    phone = db.Column(db.String(20))
    company = db.Column(db.String(120))
    job_role = db.Column(db.String(120))

    # Assignment
    assigned_team_lead_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    assigned_member_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)

    # Status pipeline
    # not_contacted | contacted | interested | confirmed | completed
    status = db.Column(db.String(30), nullable=False, default='not_contacted')

    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    team_lead = db.relationship('User', foreign_keys=[assigned_team_lead_id], back_populates='assigned_alumni_lead')
    team_member = db.relationship('User', foreign_keys=[assigned_member_id], back_populates='assigned_alumni_member')

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'batch': self.batch,
            'email': self.email,
            'phone': self.phone,
            'company': self.company,
            'job_role': self.job_role,
            'assigned_team_lead_id': self.assigned_team_lead_id,
            'assigned_member_id': self.assigned_member_id,
            'team_lead_name': self.team_lead.name if self.team_lead else None,
            'team_member_name': self.team_member.name if self.team_member else None,
            'status': self.status,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }


class Session(db.Model):
    """Guest lecture / session record"""
    __tablename__ = 'sessions'

    id = db.Column(db.Integer, primary_key=True)
    alumni_id = db.Column(db.Integer, db.ForeignKey('alumni.id'), nullable=False)
    team_lead_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)

    date = db.Column(db.Date, nullable=False)
    section = db.Column(db.String(50))         # e.g. "CSE-A"
    mode = db.Column(db.String(20))            # online | offline
    topic = db.Column(db.String(200))

    # pending | approved | rejected | completed
    status = db.Column(db.String(20), nullable=False, default='pending')

    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    alumni = db.relationship('Alumni', backref='sessions')
    team_lead = db.relationship('User', backref='sessions')
    report = db.relationship('SessionReport', backref='session', uselist=False)
    remuneration = db.relationship('Remuneration', backref='session', uselist=False)

    def to_dict(self):
        return {
            'id': self.id,
            'alumni_id': self.alumni_id,
            'alumni_name': self.alumni.name if self.alumni else None,
            'team_lead_id': self.team_lead_id,
            'team_lead_name': self.team_lead.name if self.team_lead else None,
            'date': self.date.isoformat(),
            'section': self.section,
            'mode': self.mode,
            'topic': self.topic,
            'status': self.status,
            'created_at': self.created_at.isoformat(),
            'has_report': self.report is not None
        }


class SessionReport(db.Model):
    """Post-session report: attendance, feedback, photos"""
    __tablename__ = 'session_reports'

    id = db.Column(db.Integer, primary_key=True)
    session_id = db.Column(db.Integer, db.ForeignKey('sessions.id'), nullable=False, unique=True)
    attendance_count = db.Column(db.Integer, default=0)
    feedback = db.Column(db.Text)
    photos_url = db.Column(db.Text)   # comma-separated file paths / URLs
    submitted_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'session_id': self.session_id,
            'attendance_count': self.attendance_count,
            'feedback': self.feedback,
            'photos_url': self.photos_url,
            'submitted_at': self.submitted_at.isoformat()
        }


class Remuneration(db.Model):
    """Payment tracking for alumni sessions"""
    __tablename__ = 'remuneration'

    id = db.Column(db.Integer, primary_key=True)
    alumni_id = db.Column(db.Integer, db.ForeignKey('alumni.id'), nullable=False)
    session_id = db.Column(db.Integer, db.ForeignKey('sessions.id'), nullable=False, unique=True)
    amount = db.Column(db.Float, default=0.0)
    # pending | paid
    status = db.Column(db.String(20), nullable=False, default='pending')
    paid_at = db.Column(db.DateTime, nullable=True)

    alumni = db.relationship('Alumni', backref='remunerations')

    def to_dict(self):
        return {
            'id': self.id,
            'alumni_id': self.alumni_id,
            'alumni_name': self.alumni.name if self.alumni else None,
            'session_id': self.session_id,
            'amount': self.amount,
            'status': self.status,
            'paid_at': self.paid_at.isoformat() if self.paid_at else None
        }


class AlumniVerification(db.Model):
    """Alumni verification tokens for trust system"""
    __tablename__ = 'alumni_verifications'

    id = db.Column(db.Integer, primary_key=True)
    alumni_id = db.Column(db.Integer, db.ForeignKey('alumni.id'), nullable=False)
    token = db.Column(db.String(255), unique=True, nullable=False)
    
    # Verification status
    is_verified = db.Column(db.Boolean, default=False)
    verified_at = db.Column(db.DateTime, nullable=True)
    
    # Availability submission
    preferred_time = db.Column(db.String(200))  # e.g., "Weekdays 6-8 PM"
    preferred_topics = db.Column(db.Text)       # comma-separated topics
    mode_preference = db.Column(db.String(20))  # online | offline | both
    interested_in_sessions = db.Column(db.String(10), default='yes')  # yes | no
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    expires_at = db.Column(db.DateTime, nullable=True)

    alumni = db.relationship('Alumni', backref='verification')

    def to_dict(self):
        return {
            'id': self.id,
            'alumni_id': self.alumni_id,
            'alumni_name': self.alumni.name if self.alumni else None,
            'alumni_email': self.alumni.email if self.alumni else None,
            'token': self.token,
            'is_verified': self.is_verified,
            'verified_at': self.verified_at.isoformat() if self.verified_at else None,
            'preferred_time': self.preferred_time,
            'preferred_topics': self.preferred_topics,
            'mode_preference': self.mode_preference,
            'interested_in_sessions': self.interested_in_sessions,
            'created_at': self.created_at.isoformat(),
            'expires_at': self.expires_at.isoformat() if self.expires_at else None
        }


class AlumniReliability(db.Model):
    """Alumni reliability scoring system"""
    __tablename__ = 'alumni_reliability'

    id = db.Column(db.Integer, primary_key=True)
    alumni_id = db.Column(db.Integer, db.ForeignKey('alumni.id'), nullable=False, unique=True)
    
    # Reliability metrics
    response_rate = db.Column(db.Float, default=0.0)      # 0-100%
    confirmation_rate = db.Column(db.Float, default=0.0)  # 0-100%
    attendance_rate = db.Column(db.Float, default=0.0)     # 0-100%
    overall_score = db.Column(db.Float, default=0.0)       # 0-100%
    
    # Statistics
    total_sessions = db.Column(db.Integer, default=0)
    attended_sessions = db.Column(db.Integer, default=0)
    cancelled_sessions = db.Column(db.Integer, default=0)
    
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    alumni = db.relationship('Alumni', backref='reliability')

    def to_dict(self):
        return {
            'id': self.id,
            'alumni_id': self.alumni_id,
            'alumni_name': self.alumni.name if self.alumni else None,
            'response_rate': self.response_rate,
            'confirmation_rate': self.confirmation_rate,
            'attendance_rate': self.attendance_rate,
            'overall_score': self.overall_score,
            'total_sessions': self.total_sessions,
            'attended_sessions': self.attended_sessions,
            'cancelled_sessions': self.cancelled_sessions,
            'updated_at': self.updated_at.isoformat()
        }


class CommunicationLog(db.Model):
    """Central communication log for alumni interactions"""
    __tablename__ = 'communication_logs'

    id = db.Column(db.Integer, primary_key=True)
    alumni_id = db.Column(db.Integer, db.ForeignKey('alumni.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    
    # Communication details
    type = db.Column(db.String(50), nullable=False)  # call | email | sms | whatsapp
    direction = db.Column(db.String(20), nullable=False)  # inbound | outbound
    subject = db.Column(db.String(200))
    message = db.Column(db.Text, nullable=False)
    
    # Status and outcome
    status = db.Column(db.String(20), default='completed')  # completed | failed | pending
    outcome = db.Column(db.String(50))  # interested | not_interested | callback | confirmed
    
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)

    alumni = db.relationship('Alumni', backref='communications')
    user = db.relationship('User', backref='communications')

    def to_dict(self):
        return {
            'id': self.id,
            'alumni_id': self.alumni_id,
            'alumni_name': self.alumni.name if self.alumni else None,
            'user_id': self.user_id,
            'user_name': self.user.name if self.user else None,
            'type': self.type,
            'direction': self.direction,
            'subject': self.subject,
            'message': self.message,
            'status': self.status,
            'outcome': self.outcome,
            'timestamp': self.timestamp.isoformat()
        }


class ActivityLog(db.Model):
    """Audit trail: who did what and when"""
    __tablename__ = 'activity_logs'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    action = db.Column(db.String(500), nullable=False)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)

    user = db.relationship('User', backref='logs')

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'user_name': self.user.name if self.user else 'System',
            'action': self.action,
            'timestamp': self.timestamp.isoformat()
        }


class SessionInvitation(db.Model):
    """Session invitations sent to alumni by faculty"""
    __tablename__ = 'session_invitations'

    id = db.Column(db.Integer, primary_key=True)
    session_id = db.Column(db.Integer, db.ForeignKey('sessions.id'), nullable=False)
    alumni_id = db.Column(db.Integer, db.ForeignKey('alumni.id'), nullable=False)
    faculty_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    
    # pending | accepted | rejected
    status = db.Column(db.String(20), nullable=False, default='pending')
    response_message = db.Column(db.Text)
    responded_at = db.Column(db.DateTime, nullable=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    session = db.relationship('Session', backref='invitations')
    alumni = db.relationship('Alumni', backref='invitations')
    faculty = db.relationship('User', backref='sent_invitations')

    def to_dict(self):
        return {
            'id': self.id,
            'session_id': self.session_id,
            'alumni_id': self.alumni_id,
            'alumni_name': self.alumni.name if self.alumni else None,
            'faculty_id': self.faculty_id,
            'faculty_name': self.faculty.name if self.faculty else None,
            'status': self.status,
            'response_message': self.response_message,
            'responded_at': self.responded_at.isoformat() if self.responded_at else None,
            'created_at': self.created_at.isoformat()
        }


class MentorshipRequest(db.Model):
    """Mentorship requests from students to alumni"""
    __tablename__ = 'mentorship_requests'

    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    alumni_id = db.Column(db.Integer, db.ForeignKey('alumni.id'), nullable=False)
    
    # pending | accepted | rejected | completed
    status = db.Column(db.String(20), nullable=False, default='pending')
    topic = db.Column(db.String(200))
    message = db.Column(db.Text)
    response_message = db.Column(db.Text)
    
    scheduled_date = db.Column(db.DateTime, nullable=True)
    mode = db.Column(db.String(20))  # online | offline
    completed_at = db.Column(db.DateTime, nullable=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    student = db.relationship('User', foreign_keys=[student_id], backref='mentorship_requests_sent')
    alumni = db.relationship('Alumni', backref='mentorship_requests')

    def to_dict(self):
        return {
            'id': self.id,
            'student_id': self.student_id,
            'student_name': self.student.name if self.student else None,
            'alumni_id': self.alumni_id,
            'alumni_name': self.alumni.name if self.alumni else None,
            'status': self.status,
            'topic': self.topic,
            'message': self.message,
            'response_message': self.response_message,
            'scheduled_date': self.scheduled_date.isoformat() if self.scheduled_date else None,
            'mode': self.mode,
            'completed_at': self.completed_at.isoformat() if self.completed_at else None,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }


class SessionRegistration(db.Model):
    """Student registrations for sessions"""
    __tablename__ = 'session_registrations'

    id = db.Column(db.Integer, primary_key=True)
    session_id = db.Column(db.Integer, db.ForeignKey('sessions.id'), nullable=False)
    student_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    
    # registered | attended | cancelled
    status = db.Column(db.String(20), nullable=False, default='registered')
    registered_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    session = db.relationship('Session', backref='registrations')
    student = db.relationship('User', backref='session_registrations')

    def to_dict(self):
        return {
            'id': self.id,
            'session_id': self.session_id,
            'student_id': self.student_id,
            'student_name': self.student.name if self.student else None,
            'status': self.status,
            'registered_at': self.registered_at.isoformat()
        }


class Attendance(db.Model):
    """Attendance tracking for sessions"""
    __tablename__ = 'attendance'

    id = db.Column(db.Integer, primary_key=True)
    session_id = db.Column(db.Integer, db.ForeignKey('sessions.id'), nullable=False)
    student_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    
    # QR code for attendance
    qr_code = db.Column(db.String(100), unique=True)
    checked_in_at = db.Column(db.DateTime, nullable=True)
    checked_out_at = db.Column(db.DateTime, nullable=True)
    
    # present | absent | late
    attendance_status = db.Column(db.String(20), default='absent')
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    session = db.relationship('Session', backref='attendance_records')
    student = db.relationship('User', backref='attendance_records')

    def to_dict(self):
        return {
            'id': self.id,
            'session_id': self.session_id,
            'student_id': self.student_id,
            'student_name': self.student.name if self.student else None,
            'qr_code': self.qr_code,
            'checked_in_at': self.checked_in_at.isoformat() if self.checked_in_at else None,
            'checked_out_at': self.checked_out_at.isoformat() if self.checked_out_at else None,
            'attendance_status': self.attendance_status,
            'created_at': self.created_at.isoformat()
        }


class Feedback(db.Model):
    """Student feedback for sessions and mentorship"""
    __tablename__ = 'feedback'

    id = db.Column(db.Integer, primary_key=True)
    session_id = db.Column(db.Integer, db.ForeignKey('sessions.id'), nullable=True)
    mentorship_request_id = db.Column(db.Integer, db.ForeignKey('mentorship_requests.id'), nullable=True)
    student_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    
    # Rating 1-5
    rating = db.Column(db.Integer, nullable=False)
    comments = db.Column(db.Text)
    
    # session | mentorship
    feedback_type = db.Column(db.String(20), nullable=False)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    session = db.relationship('Session', backref='feedback')
    mentorship_request = db.relationship('MentorshipRequest', backref='feedback')
    student = db.relationship('User', backref='feedback_given')

    def to_dict(self):
        return {
            'id': self.id,
            'session_id': self.session_id,
            'mentorship_request_id': self.mentorship_request_id,
            'student_id': self.student_id,
            'student_name': self.student.name if self.student else None,
            'rating': self.rating,
            'comments': self.comments,
            'feedback_type': self.feedback_type,
            'created_at': self.created_at.isoformat()
        }