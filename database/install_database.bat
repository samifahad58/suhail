@echo off
echo 🗄️ Installing CRMS Database Schema (SQL-First Approach)...
echo.

REM Check if MySQL is available
mysql --version >nul 2>&1
if %errorlevel% neq 0 (
    echo Error: MySQL client not found. Please install MySQL or add to PATH.
    pause
    exit /b 1
)

REM Execute the complete schema
echo 📊 Creating database and 28 tables...
mysql -u root -p < database_schema_complete.sql

if %errorlevel% equ 0 (
    echo.
    echo ✅ Database schema installed successfully!
    echo 🎯 Database: crms_db
    echo 📊 Tables created: 28 tables
    echo 🌱 Sample data inserted
    echo 🔧 SQL is now the PRIMARY source
    echo 🚫 Django Migrations DISABLED
) else (
    echo.
    echo ❌ Error installing schema. Please check:
    echo - MySQL is running (XAMPP)
    echo - Root user has no password
    echo - Database permissions
)

pause
