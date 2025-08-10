-- Database initialization script for Dropbox-like application

-- Create database if it doesn't exist (this might not work in all PostgreSQL setups)
-- The database should be created by Docker Compose

-- Create extensions if needed
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create indexes for better performance (these will be created by SQLAlchemy, but good to have as backup)

-- Users table indexes
-- CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
-- CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
-- CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at);

-- Files table indexes  
-- CREATE INDEX IF NOT EXISTS idx_files_user_id ON files(user_id);
-- CREATE INDEX IF NOT EXISTS idx_files_file_type ON files(file_type);
-- CREATE INDEX IF NOT EXISTS idx_files_upload_date ON files(upload_date);
-- CREATE INDEX IF NOT EXISTS idx_files_is_deleted ON files(is_deleted);

-- Create a function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Note: Triggers will be added after tables are created by SQLAlchemy
-- This is just a placeholder for any additional database setup needed