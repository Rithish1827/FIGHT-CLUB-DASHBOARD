import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://zmpgajpudwlgqrawcwcm.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InptcGdhanB1ZHdsZ3FyYXdjd2NtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU0NDc5ODksImV4cCI6MjA5MTAyMzk4OX0.wODqc_-2C7LMKbHsf1GV0JgetfJqgZe-Y7StGpe7c2Y';

const supabase = createClient(supabaseUrl, supabaseKey);

async function test() {
  // Let's try to get all users but with the service role key if we had it.
  // Since we only have anon key, we can't bypass RLS unless we do it via a function or if the policy allows.
  // Wait, let's just attempt to call the handle_new_user function or see if there is any user
  const { data, error } = await supabase.from('users').select('*');
  console.log('Users count (anonymous):', data ? data.length : 0);
  console.log('Error:', error);
}

test();
