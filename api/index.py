"""
Vercel serverless entry point for PhishGuard AI.
This file lives in api/index.py and imports the Flask app.
"""
import sys
import os

# Add parent directory to path so we can import app.py
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app import app

# Vercel expects the variable to be named 'app'
# The Flask app object is already named 'app' in app.py
