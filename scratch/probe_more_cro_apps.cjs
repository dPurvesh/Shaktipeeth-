const { createClient } = require('@supabase/supabase-js');

const url = 'https://mxauxqzrhsxonaxuhhld.supabase.co';
const key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14YXV4cXpyaHN4b25heHVoaGxkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk2MjEzODIsImV4cCI6MjA5NTE5NzM4Mn0.Ruo6GJHJLRSlUzn_a-VqK3STH3Fo6CAQYDPG9Oh35xI';

const supabase = createClient(url, key);

async function probeMore() {
  const more = [
    'doctor_name', 'hospital_name', 'specialization', 'experience', 'cv_url', 'cv_path',
    'document_url', 'license_number', 'nmr_number', 'phone', 'contact_number',
    'trial_title', 'phase', 'therapeutic_area', 'cover_letter', 'pitch',
    'cro_name', 'company_name', 'reviewed_at', 'reviewed_by', 'rejection_reason',
    'collaboration_id', 'drug_id', 'trial_id', 'cro_id', 'doctor_id'
  ];
  const existing = [];
  for (const c of more) {
    const { error } = await supabase.from('cro_research_applications').select(c).limit(0);
    if (!error) existing.push(c);
  }
  console.log('More columns in cro_research_applications:', existing);
}

probeMore();
