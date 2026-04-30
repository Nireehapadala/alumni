"""
config.py — Centralized configuration for all environments.

Usage in app.py:
    from config import config
    app.config.from_object(config['development'])

Set FLASK_ENV environment variable to switch configs:
    export FLASK_ENV=production
"""
import os
from datetime import timedelta

BASE_DIR = os.path.abspath(os.path.dirname(__file__))


class BaseConfig:
    """Settings shared across all environments."""

    # ── Security ─────────────────────────────────────────────────────────────
    SECRET_KEY = os.environ.get('SECRET_KEY', 'change-this-in-production-base')
    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'change-this-jwt-secret-in-production')
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=8)   # tokens expire after 8 hours
    JWT_ALGORITHM = 'HS256'

    # ── SQLAlchemy ────────────────────────────────────────────────────────────
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ECHO = False                          # set True to log SQL queries

    # ── File Upload ───────────────────────────────────────────────────────────
    MAX_CONTENT_LENGTH = 10 * 1024 * 1024           # 10 MB max upload size
    UPLOAD_FOLDER = os.path.join(BASE_DIR, 'uploads')
    ALLOWED_EXTENSIONS = {'xlsx', 'xls', 'csv'}

    # ── CORS ──────────────────────────────────────────────────────────────────
    CORS_ORIGINS = ['http://localhost:3000', 'http://127.0.0.1:3000']

    # ── Pagination ────────────────────────────────────────────────────────────
    DEFAULT_PAGE_SIZE = 50
    MAX_PAGE_SIZE = 200

    # ── Email Configuration ────────────────────────────────────────────────────
    SMTP_SERVER = os.environ.get('SMTP_SERVER', 'smtp.gmail.com')
    SMTP_PORT = int(os.environ.get('SMTP_PORT', 587))
    SMTP_USERNAME = os.environ.get('SMTP_USERNAME')
    SMTP_PASSWORD = os.environ.get('SMTP_PASSWORD')
    FROM_EMAIL = os.environ.get('FROM_EMAIL')

    @staticmethod
    def allowed_file(filename):
        """Check if an uploaded filename has an allowed extension."""
        return (
            '.' in filename
            and filename.rsplit('.', 1)[1].lower()
            in BaseConfig.ALLOWED_EXTENSIONS
        )


class DevelopmentConfig(BaseConfig):
    """Local development — SQLite, debug on, verbose SQL off."""

    DEBUG = True
    TESTING = False

    SQLALCHEMY_DATABASE_URI = os.environ.get(
        'DATABASE_URL',
        f"sqlite:///{os.path.join(BASE_DIR, 'alumni_dev.db')}"
    )

    # Tokens don't expire in dev so you don't get logged out constantly
    JWT_ACCESS_TOKEN_EXPIRES = False

    # Log every SQL statement to console during development
    SQLALCHEMY_ECHO = False


class TestingConfig(BaseConfig):
    """Automated tests — in-memory SQLite, no JWT expiry."""

    DEBUG = False
    TESTING = True

    SQLALCHEMY_DATABASE_URI = 'sqlite:///:memory:'
    JWT_ACCESS_TOKEN_EXPIRES = False

    # Disable CSRF and rate limiting during tests
    WTF_CSRF_ENABLED = False


class ProductionConfig(BaseConfig):
    """Production — PostgreSQL required, strict secrets."""

    DEBUG = False
    TESTING = False

    def __init__(self):
        # Require a real DATABASE_URL in production; fail fast if missing
        self.SQLALCHEMY_DATABASE_URI = os.environ.get('DATABASE_URL')
        if not self.SQLALCHEMY_DATABASE_URI:
            raise ValueError(
                "DATABASE_URL environment variable is not set. "
                "Example: postgresql://user:password@localhost/alumni_db"
            )

        # Fix Heroku / Railway postgres:// → postgresql:// prefix
        if self.SQLALCHEMY_DATABASE_URI.startswith('postgres://'):
            self.SQLALCHEMY_DATABASE_URI = self.SQLALCHEMY_DATABASE_URI.replace(
                'postgres://', 'postgresql://', 1
            )

        # Require real secrets in production
        self.SECRET_KEY = os.environ.get('SECRET_KEY')
        self.JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY')

        if not self.SECRET_KEY:
            raise ValueError("SECRET_KEY environment variable is not set.")
        if not self.JWT_SECRET_KEY:
            raise ValueError("JWT_SECRET_KEY environment variable is not set.")

        # Allow only the real frontend origin
        self.CORS_ORIGINS = os.environ.get('CORS_ORIGINS', '').split(',')

        # Connection pool settings for PostgreSQL
        self.SQLALCHEMY_ENGINE_OPTIONS = {
            'pool_size': 10,
            'pool_recycle': 300,      # recycle connections every 5 minutes
            'pool_pre_ping': True,    # check connection health before use
        }


# ── Config map ────────────────────────────────────────────────────────────────
config = {
    'development': DevelopmentConfig,
    'testing': TestingConfig,
    'production': ProductionConfig,
    'default': DevelopmentConfig,
}


def get_config():
    """
    Return the config class matching the FLASK_ENV environment variable.
    Defaults to DevelopmentConfig if not set.
    """
    env = os.environ.get('FLASK_ENV', 'development')
    return config.get(env, DevelopmentConfig)