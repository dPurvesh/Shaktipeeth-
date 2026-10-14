const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://mxauxqzrhsxonaxuhhld.supabase.co';
const ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14YXV4cXpyaHN4b25heHVoaGxkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk2MjEzODIsImV4cCI6MjA5NTE5NzM4Mn0.Ruo6GJHJLRSlUzn_a-VqK3STH3Fo6CAQYDPG9Oh35xI';

async function inspectTrial() {
  const client = createClient(SUPABASE_URL, ANON_KEY);
  const { data, error } = await client
    .from('trials')
    .select('*')
    .eq('id', 'TRIAL-LFTVWJ')
    .single();

  if (error) console.log('Error:', error.message);
  else console.log('Pending Trial Details:', data);
}

inspectTrial();
