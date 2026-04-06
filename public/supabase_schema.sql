-- Drop everything so we can start fresh in case it partially ran before
DROP TABLE IF EXISTS chats CASCADE;
DROP TABLE IF EXISTS tasks CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS teams CASCADE;

DROP TYPE IF EXISTS user_role CASCADE;
DROP TYPE IF EXISTS approval_status CASCADE;
DROP TYPE IF EXISTS task_status CASCADE;

-- Create custom types for our enums
CREATE TYPE user_role AS ENUM ('CAPTAIN', 'MEMBER');
CREATE TYPE approval_status AS ENUM ('APPROVED', 'PENDING', 'PENDING_SKILLS');
CREATE TYPE task_status AS ENUM ('PENDING', 'AWAITING_REVIEW', 'COMPLETED');

-- Create Teams Table
CREATE TABLE teams (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  created_at BIGINT NOT NULL
);

-- Create Users Table (extends Supabase Auth users)
CREATE TABLE users (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL,
  points INTEGER DEFAULT 0,
  activity_points INTEGER DEFAULT 0,
  reward_points INTEGER DEFAULT 0,
  approval_status TEXT DEFAULT 'PENDING',
  primary_skills TEXT[] DEFAULT '{}',
  secondary_skills TEXT[] DEFAULT '{}',
  team_id UUID REFERENCES teams(id) ON DELETE SET NULL,
  fcm_token TEXT
);

-- Create Tasks Table
CREATE TABLE tasks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  assigned_to UUID REFERENCES users(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'PENDING',
  points_value INTEGER NOT NULL,
  assigned_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at BIGINT NOT NULL,
  proof TEXT,
  proof_type TEXT CHECK (proof_type IN ('text', 'image'))
);

-- Create Chats Table
CREATE TABLE chats (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  text TEXT NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  user_name TEXT NOT NULL,
  user_role TEXT NOT NULL,
  created_at BIGINT NOT NULL,
  room_id TEXT NOT NULL,
  edited_at BIGINT,
  reply_to_id UUID REFERENCES chats(id) ON DELETE SET NULL,
  reply_to_user_name TEXT,
  reply_to_text TEXT,
  image TEXT
);

-- Enable Row Level Security (RLS)
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE chats ENABLE ROW LEVEL SECURITY;

-- Set up basic RLS policies
CREATE POLICY "Enable read/write access for all auth users" ON teams FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Enable read/write access for all auth users" ON users FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Enable read/write access for all auth users" ON tasks FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Enable read/write access for all auth users" ON chats FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Enable Realtime
-- Suppress error if publication already has it, or just drop and recreate
DROP PUBLICATION IF EXISTS supabase_realtime;
CREATE PUBLICATION supabase_realtime FOR TABLE chats, users, teams, tasks;
