#!/usr/bin/env python
"""Django's command-line utility for administrative tasks."""
import os
import sys


def main():
    """Run administrative tasks."""
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
    try:
        from django.core.management import execute_from_command_line
    except ImportError as exc:
        raise ImportError(
            "Couldn't import Django. Are you sure it's installed and "
            "available on your PYTHONPATH environment variable? Did you "
            "forget to activate a virtual environment?"
        ) from exc
    execute_from_command_line(sys.argv)
    
    # Auto-check and seed data when running development server
    if len(sys.argv) > 1 and sys.argv[1] == 'runserver':
        try:
            from check_and_seed_data import check_and_seed_all_data
            check_and_seed_all_data()
        except Exception as e:
            print(f"⚠️  Warning: Could not check/seed data: {e}")
            print("   Run 'python check_and_seed_data.py' manually if needed")


if __name__ == '__main__':
    main()
