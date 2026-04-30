"""
app.py — Flask application factory and entry point.

Run (development):
    python app.py

Run (production with gunicorn):
    gunicorn "app:create_app()" --bind 0.0.0.0:8000 --workers 4
"""
import os
from flask import Flask
from flask_cors import CORS

from config import get_config
from extensions import db, jwt
from routes import register_routes


def create_app(config_class=None):
    """
    Application factory.
    Pass a config class directly (useful for tests), or let get_config()
    pick the right one from the FLASK_ENV environment variable.
    """
    app = Flask(__name__)

    # ── Load configuration ────────────────────────────────────────────────────
    cfg = config_class or get_config()
    app.config.from_object(cfg)

    # ── Ensure upload folder exists ───────────────────────────────────────────
    os.makedirs(app.config.get('UPLOAD_FOLDER', 'uploads'), exist_ok=True)

    # ── Initialize extensions ─────────────────────────────────────────────────
    db.init_app(app)
    jwt.init_app(app)
    CORS(app, resources={
        r"/api/*": {
            "origins": ["http://localhost:3000", "http://localhost:3001", "http://127.0.0.1:3000", "http://127.0.0.1:3001", "http://127.0.0.1:49922"],
            "methods": ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
            "allow_headers": ["Content-Type", "Authorization", "X-Requested-With"],
            "supports_credentials": True
        }
    })

    # ── Register all blueprints ───────────────────────────────────────────────
    register_routes(app)

    # ── Create tables and seed default admin ──────────────────────────────────
    with app.app_context():
        db.create_all()
        _seed_admin()

    return app


def _seed_admin():
    """Create default accounts for the 3-role system when the database is empty."""
    from models import User
    if User.query.count() == 0:
        # Create Admin user
        admin = User(name='Admin', email='admin@alumni.edu', role='admin')
        admin.set_password('admin123')
        db.session.add(admin)
        
        # Create Faculty user
        faculty = User(name='Dr. Sarah Johnson', email='faculty@alumni.edu', role='faculty', department='Computer Science')
        faculty.set_password('faculty123')
        db.session.add(faculty)
        
        # Create Alumni user
        alumni = User(name='John Smith', email='alumni@alumni.edu', role='alumni', graduation_year=2020, phone='+1234567890')
        alumni.set_password('alumni123')
        db.session.add(alumni)
        
        # Create Student user
        student = User(name='Alice Johnson', email='student@alumni.edu', role='student', student_id='STU2024001', department='Computer Science')
        student.set_password('student123')
        db.session.add(student)
        
        db.session.commit()
        
        print("\n" + "=" * 60)
        print("  Default accounts created for 3-role system:")
        print("=" * 60)
        print("  ADMIN ACCOUNT:")
        print("    Email   : admin@alumni.edu")
        print("    Password: admin123")
        print("")
        print("  FACULTY ACCOUNT:")
        print("    Email   : faculty@alumni.edu")
        print("    Password: faculty123")
        print("")
        print("  ALUMNI ACCOUNT:")
        print("    Email   : alumni@alumni.edu")
        print("    Password: alumni123")
        print("")
        print("  STUDENT ACCOUNT:")
        print("    Email   : student@alumni.edu")
        print("    Password: student123")
        print("")
        print("  Change these passwords immediately in production!")
        print("=" * 60 + "\n")


if __name__ == '__main__':
    application = create_app()
    application.run(
        debug=application.config.get('DEBUG', True),
        port=int(os.environ.get('PORT', 5000)),
        host='0.0.0.0'
    )