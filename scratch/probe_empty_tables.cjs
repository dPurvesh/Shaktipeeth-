const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const envFile = fs.readFileSync('.env', 'utf8');
const url = envFile.match(/VITE_SUPABASE_URL=(.*)/)[1].trim();
const key = envFile.match(/VITE_SUPABASE_ANON_KEY=(.*)/)[1].trim();

const emptyTableSpecs = {
  advocate_verifications: ['id', 'advocate_name', 'organization_name', 'email', 'phone', 'city', 'state', 'advocate_type', 'advocacy_id', 'verification_link', 'verification_document', 'message', 'consent', 'status', 'created_at', 'rejection_reason'],
  medical_documents: ['id', 'patient_email', 'document_name', 'document_url', 'document_type', 'file_size', 'uploaded_at', 'extracted_data'],
  trial_investigators: ['id', 'trial_id', 'doctor_email', 'assigned_by', 'assigned_at', 'status', 'created_at'],
  trial_cro_requests: ['id', 'trial_id', 'cro_id', 'pharma_email', 'status', 'notes', 'created_at'],
  trial_cro_assignments: ['id', 'trial_id', 'cro_id', 'pharma_email', 'assigned_at', 'status', 'created_at'],
  cro_doctor_invitations: ['id', 'trial_id', 'cro_email', 'doctor_email', 'status', 'created_at', 'responded_at'],
  resources: ['id', 'title', 'category', 'description', 'file_url', 'file_type', 'file_size', 'created_at'],
  contact_messages: ['id', 'name', 'email', 'organization', 'query_type', 'message', 'consent', 'status', 'created_at', 'subject'],
  trial_inquiries: ['id', 'trial_id', 'trial_title', 'name', 'email', 'phone', 'organization', 'message', 'consent', 'status', 'created_at'],
  event_registrations: ['id', 'event_title', 'name', 'email', 'phone', 'organization', 'role', 'created_at'],
  stakeholder_trial_proposals: ['id', 'organization', 'contact_name', 'email', 'proposer_email', 'stakeholder_type', 'trial_title', 'therapeutic_area', 'city', 'recruitment_goal', 'message', 'consent', 'status', 'created_at']
};

async function run() {
  const adminClient = createClient(url, key);
  await adminClient.auth.signInWithPassword({
    email: 'admin@shaktipeeth.com',
    password: 'admin@123'
  });

  for (const [table, cols] of Object.entries(emptyTableSpecs)) {
    const confirmedCols = [];
    const missingCols = [];
    for (const c of cols) {
      const { error } = await adminClient.from(table).select(c).limit(1);
      if (!error) {
        confirmedCols.push(c);
      } else {
        missingCols.push(`${c} (${error.message})`);
      }
    }
    console.log(`\n=== ${table} ===`);
    console.log('Confirmed:', confirmedCols.join(', '));
    if (missingCols.length > 0) {
      console.log('Missing/Error:', missingCols.join('; '));
    }
  }
}
run();
