-- WARNING: This will completely wipe all project tables AND all authenticated users!

-- 1. Drop all custom project tables
DROP TABLE IF EXISTS chats CASCADE;
DROP TABLE IF EXISTS tasks CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS teams CASCADE;

-- 2. Drop all custom Enums
DROP TYPE IF EXISTS user_role CASCADE;
DROP TYPE IF EXISTS approval_status CASCADE;
DROP TYPE IF EXISTS task_status CASCADE;

-- 3. Delete all registered accounts from Supabase Auth
-- This ensures no ghost "users" remain in the system.
DELETE FROM auth.users;

-- Once you have run this, run the `supabase_schema.sql` file again to reconstruct your fresh database!
