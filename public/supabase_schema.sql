-- Drop app tables only
DROP TABLE IF EXISTS chats CASCADE;
DROP TABLE IF EXISTS tasks CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS teams CASCADE;

DROP TYPE IF EXISTS user_role CASCADE;
DROP TYPE IF EXISTS approval_status CASCADE;
DROP TYPE IF EXISTS task_status CASCADE;

-- Enums
CREATE TYPE user_role AS ENUM ('CAPTAIN', 'MEMBER');
CREATE TYPE approval_status AS ENUM ('APPROVED', 'PENDING', 'PENDING_SKILLS');
CREATE TYPE task_status AS ENUM ('PENDING', 'AWAITING_REVIEW', 'COMPLETED');

-- Teams
CREATE TABLE teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  created_at BIGINT NOT NULL
);

-- Users profile table linked to Supabase Auth
CREATE TABLE users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role user_role NOT NULL,
  points INTEGER NOT NULL DEFAULT 0,
  activity_points INTEGER NOT NULL DEFAULT 0,
  reward_points INTEGER NOT NULL DEFAULT 0,
  approval_status approval_status NOT NULL DEFAULT 'PENDING',
  primary_skills TEXT[] NOT NULL DEFAULT '{}',
  secondary_skills TEXT[] NOT NULL DEFAULT '{}',
  team_id UUID REFERENCES teams(id) ON DELETE SET NULL,
  fcm_token TEXT
);

-- Tasks
CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  assigned_to UUID REFERENCES users(id) ON DELETE CASCADE,
  status task_status NOT NULL DEFAULT 'PENDING',
  points_value INTEGER NOT NULL,
  assigned_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at BIGINT NOT NULL,
  proof TEXT,
  proof_type TEXT CHECK (proof_type IN ('text', 'image'))
);

-- Chats
CREATE TABLE chats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  text TEXT NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  user_name TEXT NOT NULL,
  user_role user_role NOT NULL,
  created_at BIGINT NOT NULL,
  room_id TEXT NOT NULL,
  edited_at BIGINT,
  reply_to_id UUID REFERENCES chats(id) ON DELETE SET NULL,
  reply_to_user_name TEXT,
  reply_to_text TEXT,
  image TEXT
);

-- Enable RLS
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE chats ENABLE ROW LEVEL SECURITY;

-- Basic temporary policies
CREATE POLICY "teams_read" ON teams
FOR SELECT TO authenticated
USING (true);

CREATE POLICY "teams_write" ON teams
FOR INSERT TO authenticated
WITH CHECK (true);

CREATE POLICY "teams_update" ON teams
FOR UPDATE TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "users_read" ON users
FOR SELECT TO authenticated
USING (true);

CREATE POLICY "users_insert_own" ON users
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = id);

CREATE POLICY "users_update_own" ON users
FOR UPDATE TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

CREATE POLICY "tasks_read" ON tasks
FOR SELECT TO authenticated
USING (true);

CREATE POLICY "tasks_write" ON tasks
FOR ALL TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "chats_read" ON chats
FOR SELECT TO authenticated
USING (true);

CREATE POLICY "chats_write" ON chats
FOR ALL TO authenticated
USING (true)
WITH CHECK (true);

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE chats;
ALTER PUBLICATION supabase_realtime ADD TABLE users;
ALTER PUBLICATION supabase_realtime ADD TABLE teams;
ALTER PUBLICATION supabase_realtime ADD TABLE tasks;

-- -------------------------------------------------------------
-- Trigger to automatically create a public.users row
-- when a new user signs up or is imported into auth.users
-- -------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.users (id, email, name, role, approval_status)
  VALUES (
    new.id, 
    new.email, 
    COALESCE(new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    'MEMBER',
    'PENDING'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- -------------------------------------------------------------
-- One-time migration: Insert existing auth.users into public.users
-- (Run this to fix any imported users that aren't showing up)
-- -------------------------------------------------------------
INSERT INTO public.users (id, email, name, role, approval_status)
SELECT 
  id, 
  email, 
  COALESCE(raw_user_meta_data->>'name', raw_user_meta_data->>'full_name', split_part(email, '@', 1)), 
  'MEMBER',
  'PENDING'
FROM auth.users
WHERE id NOT IN (SELECT id FROM public.users) AND email IS NOT NULL;