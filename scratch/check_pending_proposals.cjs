const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://mxauxqzrhsxonaxuhhld.supabase.co';
const ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14YXV4cXpyaHN4b25heHVoaGxkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk2MjEzODIsImV4cCI6MjA5NTE5NzM4Mn0.Ruo6GJHJLRSlUzn_a-VqK3STH3Fo6CAQYDPG9Oh35xI';

async function checkPendingProposals() {
  const client = createClient(SUPABASE_URL, ANON_KEY);

  // 1. Check trials table for pending trials
  console.log('=== 1. TRIALS TABLE (pending/all) ===');
  const { data: trials, error: tErr } = await client
    .from('trials')
    .select('id, title, status, approval_status, sponsor, created_at')
    .order('created_at', { ascending: false })
    .limit(10);
  if (tErr) console.log('Trials error:', tErr.message);
  else console.log('Recent trials:', trials);

  // 2. Check stakeholder_trial_proposals
  console.log('\n=== 2. STAKEHOLDER_TRIAL_PROPOSALS ===');
  const { data: stp, error: stpErr } = await client
    .from('stakeholder_trial_proposals')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(10);
  if (stpErr) console.log('STP error:', stpErr.message);
  else console.log('Recent stakeholder proposals:', stp);

  // 3. Check pharma_drugs
  console.log('\n=== 3. PHARMA_DRUGS (proposed/pending) ===');
  const { data: drugs, error: dErr } = await client
    .from('pharma_drugs')
    .select('id, drug_name, status, proposed_for_research, company_name, created_at')
    .order('created_at', { ascending: false })
    .limit(10);
  if (dErr) console.log('Pharma drugs error:', dErr.message);
  else console.log('Recent pharma drugs:', drugs);
}

checkPendingProposals();
