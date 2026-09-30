const { createClient } = require('@supabase/supabase-js');

const url = 'https://mxauxqzrhsxonaxuhhld.supabase.co';
const key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14YXV4cXpyaHN4b25heHVoaGxkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk2MjEzODIsImV4cCI6MjA5NTE5NzM4Mn0.Ruo6GJHJLRSlUzn_a-VqK3STH3Fo6CAQYDPG9Oh35xI';

const supabase = createClient(url, key);

async function probeCols() {
  const candidateCols = [
    'id', 'cro_id', 'cro_email', 'drug_id', 'trial_id', 'pharma_email', 'message',
    'status', 'created_at', 'updated_at', 'budget', 'proposed_budget', 'investigators',
    'doctors', 'number_of_doctors', 'assigned_doctors', 'proposal', 'notes',
    'doctor_id', 'doctor_email', 'application_id', 'applicant_email'
  ];

  const existing = [];
  for (const c of candidateCols) {
    const { error } = await supabase.from('cro_research_applications').select(c).limit(0);
    if (!error) existing.push(c);
  }
  console.log('Columns in cro_research_applications:', existing);
}

probeCols();
