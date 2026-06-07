# CRMS Complete Setup Script
# This script sets up the entire CRMS project including database and risk library data

Write-Host "🛡️  CRMS - Cybersecurity Risk Management System" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if we're in the right directory
if (-not (Test-Path "backend\manage.py")) {
    Write-Host "❌ Error: Please run this script from the CRMS project root directory" -ForegroundColor Red
    Write-Host "   The script expects to find backend\manage.py in the current directory" -ForegroundColor Yellow
    exit 1
}

Write-Host "🔍 Step 1: Checking prerequisites..." -ForegroundColor Green

# Check Python
try {
    $pythonVersion = python --version 2>&1
    Write-Host "✅ Python found: $pythonVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Python not found. Please install Python 3.8+" -ForegroundColor Red
    exit 1
}

# Check Node.js
try {
    $nodeVersion = node --version
    Write-Host "✅ Node.js found: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Node.js not found. Please install Node.js 18+" -ForegroundColor Red
    exit 1
}

# Check if XAMPP MySQL is running
Write-Host ""
Write-Host "🗄️  Step 2: Database Setup..." -ForegroundColor Green

# Try to connect to MySQL
try {
    $null = mysql -u root -e "SELECT VERSION();" 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ MySQL connection successful" -ForegroundColor Green
    } else {
        Write-Host "❌ Cannot connect to MySQL. Please ensure XAMPP MySQL is running" -ForegroundColor Red
        Write-Host "   Start XAMPP Control Panel and start MySQL service" -ForegroundColor Yellow
        exit 1
    }
} catch {
    Write-Host "❌ MySQL client not found. Please ensure XAMPP is installed and in PATH" -ForegroundColor Red
    exit 1
}

# Create database if it doesn't exist
Write-Host "📝 Creating/Checking database..." -ForegroundColor Yellow
mysql -u root -e "CREATE DATABASE IF NOT EXISTS crms_db;" 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Database 'crms_db' ready" -ForegroundColor Green
} else {
    Write-Host "❌ Failed to create database" -ForegroundColor Red
    exit 1
}

# Import database schema
Write-Host "📋 Importing database schema..." -ForegroundColor Yellow
if (Test-Path "database\database_schema_complete.sql") {
    Get-Content "database\database_schema_complete.sql" | mysql -u root crms_db
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Database schema imported successfully" -ForegroundColor Green
    } else {
        Write-Host "❌ Failed to import database schema" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "❌ Database schema file not found: database\database_schema_complete.sql" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "🔧 Step 3: Backend Setup..." -ForegroundColor Green

# Install Python dependencies
Write-Host "📦 Installing Python dependencies..." -ForegroundColor Yellow
Set-Location backend
if (Test-Path "requirements.txt") {
    pip install -r requirements.txt
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Python dependencies installed" -ForegroundColor Green
    } else {
        Write-Host "⚠️  Some Python dependencies may have failed. Continuing anyway..." -ForegroundColor Yellow
    }
} else {
    Write-Host "⚠️  requirements.txt not found. Continuing..." -ForegroundColor Yellow
}

# Run the data seeding
Write-Host "🌱 Seeding CRMS data (including Risk Library)..." -ForegroundColor Yellow
python check_and_seed_data.py
if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Data seeding completed successfully" -ForegroundColor Green
} else {
    Write-Host "⚠️  Data seeding had issues. You can run it manually later with 'python check_and_seed_data.py'" -ForegroundColor Yellow
}

Set-Location ..

Write-Host ""
Write-Host "🎨 Step 4: Frontend Setup..." -ForegroundColor Green

# Install Node.js dependencies
Write-Host "📦 Installing Node.js dependencies..." -ForegroundColor Yellow
Set-Location frontend
npm install
if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Node.js dependencies installed" -ForegroundColor Green
} else {
    Write-Host "⚠️  Some Node.js dependencies may have failed. Try running 'npm install' manually" -ForegroundColor Yellow
}

Set-Location ..

Write-Host ""
Write-Host "🎉 Setup Complete!" -ForegroundColor Green
Write-Host "================================" -ForegroundColor Green
Write-Host ""

Write-Host "🚀 To start the application:" -ForegroundColor Cyan
Write-Host ""
Write-Host "Terminal 1 - Backend Server:" -ForegroundColor White
Write-Host "   cd backend" -ForegroundColor Gray
Write-Host "   python manage.py runserver" -ForegroundColor Gray
Write-Host ""
Write-Host "Terminal 2 - Frontend Server:" -ForegroundColor White
Write-Host "   cd frontend" -ForegroundColor Gray
Write-Host "   npm run dev" -ForegroundColor Gray
Write-Host ""

Write-Host "📱 Access the application:" -ForegroundColor Cyan
Write-Host "   Frontend: http://localhost:5173" -ForegroundColor White
Write-Host "   Backend API: http://localhost:8000/api/" -ForegroundColor White
Write-Host "   Admin Panel: http://localhost:8000/admin/" -ForegroundColor White
Write-Host ""

Write-Host "👤 Demo Login Credentials:" -ForegroundColor Cyan
Write-Host "   Username: admin" -ForegroundColor White
Write-Host "   Password: admin123" -ForegroundColor White
Write-Host ""

Write-Host "✨ The Risk Library should now be populated with sample data!" -ForegroundColor Green
Write-Host "   If you still see 'No Data', run: cd backend && python check_and_seed_data.py" -ForegroundColor Yellow

Write-Host ""
Write-Host "Happy Risk Management! 🛡️" -ForegroundColor Cyan
