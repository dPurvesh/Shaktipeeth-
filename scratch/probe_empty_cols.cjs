const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const envFile = fs.readFileSync('.env', 'utf8');
const url = envFile.match(/VITE_SUPABASE_URL=(.*)/)[1].trim();
const key = envFile.match(/VITE_SUPABASE_ANON_KEY=(.*)/)[1].trim();

const candidateColumns = {
  medical_documents: ['id', 'patient_email', 'document_url', 'document_type', 'document_name', 'name', 'file_name', 'file_url', 'file_size', 'size', 'uploaded_at', 'created_at', 'extracted_data', 'extracted_info', 'status', 'user_id'],
  trial_investigators: ['id', 'trial_id', 'doctor_email', 'investigator_email', 'doctor_name', 'investigator_name', 'assigned_by', 'assigned_at', 'status', 'created_at', 'hospital', 'hospital_name'],
  trial_cro_requests: ['id', 'trial_id', 'cro_id', 'cro_email', 'pharma_email', 'status', 'notes', 'message', 'created_at', 'updated_at'],
  trial_cro_assignments: ['id', 'trial_id', 'cro_id', 'cro_email', 'pharma_email', 'assigned_at', 'status', 'created_at', 'updated_at'],
  cro_doctor_invitations: ['id', 'trial_id', 'cro_email', 'doctor_email', 'doctor_name', 'status', 'created_at', 'responded_at', 'collaboration_id', 'notes', 'message'],
  resources: ['id', 'title', 'category', 'description', 'file_url', 'url', 'link', 'file_type', 'file_size', 'created_at', 'updated_at', 'type', 'tags', 'download_count'],
  contact_messages: ['id', 'name', 'email', 'organization', 'query_type', 'message', 'consent', 'status', 'created_at', 'subject', 'phone', 'resolved'],
  trial_inquiries: ['id', 'trial_id', 'trial_title', 'name', 'email', 'phone', 'organization', 'message', 'consent', 'status', 'created_at', 'notes'],
  event_registrations: ['id', 'event_title', 'event_name', 'event_id', 'name', 'email', 'phone', 'organization', 'role', 'created_at', 'status'],
  stakeholder_trial_proposals: ['id', 'organization', 'contact_name', 'email', 'proposer_email', 'stakeholder_type', 'trial_title', 'therapeutic_area', 'city', 'recruitment_goal', 'message', 'consent', 'status', 'created_at']
};

async function run() {
  const adminClient = createClient(url, key);
  await adminClient.auth.signInWithPassword({
    email: 'admin@shaktipeeth.com',
    password: 'admin@123'
  });

  const verified = {};
  for (const [t, cols] of Object.entries(candidateColumns)) {
    verified[t] = [];
    for (const c of cols) {
      const { error } = await adminClient.from(t).select(c).limit(1);
      if (!error) {
        verified[t].push(c);
      }
    }
  }
  console.log('=== CONFIRMED EMPTY TABLE COLUMNS ===');
  console.log(JSON.stringify(verified, null, 2));
}
run();
