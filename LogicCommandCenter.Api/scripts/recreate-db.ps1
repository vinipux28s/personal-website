$ErrorActionPreference = "Stop"
$database = "LogicCommandCenterDb"
$owner = "viniw"

Write-Host "Recreating database '$database' with UTF8 encoding and C locale..."

# Check if psql is available
if (-not (Get-Command "psql" -ErrorAction SilentlyContinue)) {
    Write-Error "psql command not found. Please ensure PostgreSQL bin directory is in your PATH."
    exit 1
}

# Drop existing database
Write-Host "Dropping existing database..."
psql -U $owner -d postgres -c "DROP DATABASE IF EXISTS `"$database`";"

# Create new database with correct locale settings
Write-Host "Creating new database..."
psql -U $owner -d postgres -c "CREATE DATABASE `"$database`" OWNER `"$owner`" ENCODING 'UTF8' LC_COLLATE='C' LC_CTYPE='C' TEMPLATE template0;"

Write-Host "Database recreated successfully."
Write-Host "You can now run 'dotnet run' to apply migrations and sync data."
