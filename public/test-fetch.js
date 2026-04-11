import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://zmpgajpudwlgqrawcwcm.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InptcGdhanB1ZHdsZ3FyYXdjd2NtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU0NDc5ODksImV4cCI6MjA5MTAyMzk4OX0.wODqc_-2C7LMKbHsf1GV0JgetfJqgZe-Y7StGpe7c2Y';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testFetchRecord() {
  const email = 'testuser_1775880176638@example.com'; 
  const password = 'Password@123';

  // 1. Sign in
  const { data: { session }, error: signinError } = await supabase.auth.signInWithPassword({ email, password });
  if (signinError) throw signinError;

  console.log('Signed in as:', session?.user.id);

  // 2. Fetch record USING THE SAME CLIENT (which now has the session)
  const { data: userDoc, error: fetchError } = await supabase.from('users').select('*').eq('id', session?.user.id).maybeSingle();
  
  if (fetchError) {
    console.error('Fetch error:', fetchError.message);
  } else {
    console.log('User doc fetched:', userDoc ? 'YES' : 'NULL');
    if (userDoc) {
      console.log('Approval status:', userDoc.approval_status);
    }
  }
}

testFetchRecord();
