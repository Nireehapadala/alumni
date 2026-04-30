#!/usr/bin/env python3
"""
Test script to verify the system is working correctly
"""
import os
import sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

def test_imports():
    """Test if all modules can be imported"""
    try:
        print("Testing imports...")
        from models import User, Alumni, Session, Team, AlumniVerification
        from routes import register_routes
        from config import get_config
        from extensions import db
        print("All imports successful!")
        return True
    except Exception as e:
        print(f"Import error: {e}")
        return False

def test_database():
    """Test database connection"""
    try:
        print("Testing database connection...")
        from extensions import db
        from flask import Flask
        from config import get_config
        
        app = Flask(__name__)
        app.config.from_object(get_config())
        db.init_app(app)
        
        with app.app_context():
            # Test if we can query the database
            from models import User
            user_count = User.query.count()
            print(f"Database connection successful! Users in DB: {user_count}")
            return True
    except Exception as e:
        print(f"Database error: {e}")
        return False

def test_app_creation():
    """Test app creation"""
    try:
        print("Testing app creation...")
        from app import create_app
        app = create_app()
        print("App creation successful!")
        return True
    except Exception as e:
        print(f"App creation error: {e}")
        return False

if __name__ == '__main__':
    print("=== SYSTEM TEST ===")
    
    tests = [
        test_imports,
        test_database,
        test_app_creation
    ]
    
    passed = 0
    total = len(tests)
    
    for test in tests:
        if test():
            passed += 1
        print("-" * 50)
    
    print(f"Tests passed: {passed}/{total}")
    
    if passed == total:
        print("All tests passed! System is ready.")
    else:
        print("Some tests failed. Check the errors above.")
