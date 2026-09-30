const { createClient } = require('@supabase/supabase-js');

const url = 'https://mxauxqzrhsxonaxuhhld.supabase.co';
const anonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14YXV4cXpyaHN4b25heHVoaGxkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk2MjEzODIsImV4cCI6MjA5NTE5NzM4Mn0.Ruo6GJHJLRSlUzn_a-VqK3STH3Fo6CAQYDPG9Oh35xI';

const supabase = createClient(url, anonKey);

async function checkCols() {
  const tables = [
    'pharma_drugs',
    'trials',
    'cro_pharma_collaborations',
    'notifications',
    'cro_doctor_invitations',
    'cro_research_applications',
    'trial_cro_requests',
    'trial_cro_assignments',
    'trial_investigators'
  ];

  for (const t of tables) {
    const { data, error } = await supabase.from(t).select('*').limit(1);
    if (error) {
      console.log(`Table ${t}: NOT ACCESSIBLE or DOES NOT EXIST. Error: ${error.message} (${error.code})`);
    } else {
      console.log(`Table ${t}: EXISTS. Row count test returned ${data.length} rows.`);
    }
  }
}

checkCols();
