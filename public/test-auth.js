import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://zmpgajpudwlgqrawcwcm.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InptcGdhanB1ZHdsZ3FyYXdjd2NtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU0NDc5ODksImV4cCI6MjA5MTAyMzk4OX0.wODqc_-2C7LMKbHsf1GV0JgetfJqgZe-Y7StGpe7c2Y';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testSignupAndLogin() {
  const email = `testuser_${Date.now()}@example.com`;
  const password = 'Password@123';

  console.log(`Testing signup with ${email}...`);
  const { data: signupData, error: signupError } = await supabase.auth.signUp({ email, password });
  
  if (signupError) {
    console.error('Signup Error:', signupError.message);
    process.exit(1);
  }
  console.log('Signup success:', signupData.user?.id);
  
  // try to insert into users table (like store.ts)
  console.log('Trying to upsert to public.users...');
  const { error: dbError } = await supabase.from('users').upsert({
    id: signupData.user?.id,
    name: 'Test User',
    email,
    role: 'MEMBER',
    points: 0,
    activity_points: 0,
    reward_points: 0,
    approval_status: 'MEMBER' === 'CAPTAIN' ? 'APPROVED' : 'PENDING',
    primary_skills: [],
    secondary_skills: []
  });

  if (dbError) {
    console.error('DB Upsert Error:', dbError.message);
  } else {
    console.log('DB Upsert success!');
  }

  console.log('Testing login...');
  const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({ email, password });
  
  if (loginError) {
    console.error('Login Error:', loginError.message);
  } else {
    console.log('Login success!', loginData.user?.id);
  }
}

testSignupAndLogin();
