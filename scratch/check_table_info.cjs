const { createClient } = require('@supabase/supabase-js');

const url = 'https://mxauxqzrhsxonaxuhhld.supabase.co';
const key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14YXV4cXpyaHN4b25heHVoaGxkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk2MjEzODIsImV4cCI6MjA5NTE5NzM4Mn0.Ruo6GJHJLRSlUzn_a-VqK3STH3Fo6CAQYDPG9Oh35xI';

const supabase = createClient(url, key);

async function checkTableInfo() {
  // Let's test inserting two identical rows to see if unique constraint exists
  console.log('Testing cro_research_applications columns and constraints...');
  // We can query with an invalid column to check error details
  const { error } = await supabase.from('cro_research_applications').select('*');
  console.log('Select error (RLS):', error);
}

checkTableInfo();
