const { createClient } = require('@supabase/supabase-js');

const url = 'https://mxauxqzrhsxonaxuhhld.supabase.co';
const anonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14YXV4cXpyaHN4b25heHVoaGxkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk2MjEzODIsImV4cCI6MjA5NTE5NzM4Mn0.Ruo6GJHJLRSlUzn_a-VqK3STH3Fo6CAQYDPG9Oh35xI';

const supabase = createClient(url, anonKey);

async function probeTable(table) {
  try {
    const { data, error, count } = await supabase.from(table).select('*', { count: 'exact' }).limit(3);
    if (error) {
      return { table, status: 'DENIED_OR_ERROR', message: error.message };
    }
    return { table, status: 'READABLE_BY_ANON', count, sampleCount: data ? data.length : 0 };
  } catch (err) {
    return { table, status: 'EXCEPTION', message: err.message };
  }
}

async function run() {
  const tables = [
    'patient_bookmarks',
    'doctor_codes',
    'patient_advocate_codes',
    'trials',
    'trial_applications',
    'patient_doctor_connections',
    'patient_advocate_connections',
    'doctor_verifications',
    'pharma_verifications',
    'cro_verifications',
    'patient_advocate_verifications',
    'patient_profiles',
    'treatment_logs',
    'medical_documents',
    'pharma_drugs',
    'cro_pharma_collaborations',
    'cro_research_applications',
    'notifications',
    'audit_logs'
  ];

  console.log('=== LIVE DB ANONYMOUS PROBE (GROUND TRUTH) ===');
  for (const t of tables) {
    const res = await probeTable(t);
    console.log(JSON.stringify(res));
  }
}

run();
