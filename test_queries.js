import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';

const env = readFileSync('.env', 'utf8');
const urlMatch = env.match(/VITE_SUPABASE_URL=(.*)/);
const keyMatch = env.match(/VITE_SUPABASE_ANON_KEY=(.*)/);

const supabase = createClient(urlMatch[1].trim(), keyMatch[1].trim());

async function check() {
  const queries = [
    supabase.from("patient_registrations").select("id, name, email, diagnosis, created_at").limit(1),
    supabase.from("membership_applications").select("id, name, email, membership_type, status").limit(1),
    supabase.from("trial_applications").select("id, trial_title, patient_email, status").limit(1),
    supabase.from("stakeholder_trial_proposals").select("id, organization, trial_title, email, status").limit(1),
    supabase.from("contact_messages").select("id, name, email, query_type").limit(1),
    supabase.from("event_registrations").select("id, name, email, event").limit(1),
    supabase.from("doctor_verifications").select("id, doctor_name, hospital_name, email, nmr_number, status").limit(1),
    supabase.from("pharma_verifications").select("id, contact_name, company_name, email, manufacturing_license, status").limit(1),
    supabase.from("cro_verifications").select("id, contact_name, company_name, email, cro_registration_id, status").limit(1)
  ];
  
  const results = await Promise.all(queries);
  results.forEach((res, i) => {
    if (res.error) {
      console.log(`Query ${i} error:`, res.error.message);
    } else {
      console.log(`Query ${i} success, got ${res.data.length} rows`);
    }
  });
}

check();
