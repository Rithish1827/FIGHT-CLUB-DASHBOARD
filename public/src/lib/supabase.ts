import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://zmpgajpudwlgqrawcwcm.supabase.co';
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InptcGdhanB1ZHdsZ3FyYXdjd2NtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU0NDc5ODksImV4cCI6MjA5MTAyMzk4OX0.wODqc_-2C7LMKbHsf1GV0JgetfJqgZe-Y7StGpe7c2Y';

export const supabase = createClient(supabaseUrl, supabaseKey);
