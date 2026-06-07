#!/bin/bash

echo "🔧 Installing CRMS Database Schema..."
echo ""

# Check if MySQL is available
if ! command -v mysql &> /dev/null; then
    echo "❌ Error: MySQL client not found. Please install MySQL or add to PATH."
    exit 1
fi

# Execute the schema
echo "📊 Creating database and tables..."
mysql -u root -p < database_schema.sql

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Database schema installed successfully!"
    echo "🎯 Database: crms_db"
    echo "📊 Tables created: 11 tables"
    echo "🌱 Sample data inserted"
else
    echo ""
    echo "❌ Error installing schema. Please check:"
    echo "- MySQL is running (XAMPP)"
    echo "- Root user has no password"
    echo "- Database permissions"
fi
