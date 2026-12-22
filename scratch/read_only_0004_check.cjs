const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://mxauxqzrhsxonaxuhhld.supabase.co';
const ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14YXV4cXpyaHN4b25heHVoaGxkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk2MjEzODIsImV4cCI6MjA5NTE5NzM4Mn0.Ruo6GJHJLRSlUzn_a-VqK3STH3Fo6CAQYDPG9Oh35xI';

const anonClient = createClient(SUPABASE_URL, ANON_KEY);

async function main() {
  console.log('=== PART B: READ-ONLY LIVE DB PROBES ===\n');

  // Probe 4: Anonymous read of doctor_codes and patient_advocate_codes
  console.log('--- 4. Anonymous read of doctor_codes & patient_advocate_codes ---');
  const { data: docCodes, error: docErr, count: docCount } = await anonClient
    .from('doctor_codes')
    .select('*', { count: 'exact' });
  console.log('doctor_codes:', {
    error: docErr ? docErr.message : null,
    count: docCount,
    rowsReturned: docCodes ? docCodes.length : 0,
    sample: docCodes ? docCodes.slice(0, 2) : null
  });

  const { data: advCodes, error: advErr, count: advCount } = await anonClient
    .from('patient_advocate_codes')
    .select('*', { count: 'exact' });
  console.log('patient_advocate_codes:', {
    error: advErr ? advErr.message : null,
    count: advCount,
    rowsReturned: advCodes ? advCodes.length : 0,
    sample: advCodes ? advCodes.slice(0, 2) : null
  });

  // Probe 5: Anonymous read of trials: Approved vs Pending
  console.log('\n--- 5. Anonymous read of trials ---');
  const { data: trials, error: trialsErr, count: trialsCount } = await anonClient
    .from('trials')
    .select('id, title, status', { count: 'exact' });
  if (trialsErr) {
    console.log('trials error:', trialsErr.message);
  } else {
    const statuses = {};
    for (const t of trials) {
      statuses[t.status] = (statuses[t.status] || 0) + 1;
    }
    console.log('trials total count:', trialsCount);
    console.log('trials status breakdown:', statuses);
    console.log('sample trials (first 3):', trials.slice(0, 3));
  }

  // Probe 6: Anonymous read of pharma_drugs: Active / seeking_cro drugs visible?
  console.log('\n--- 6. Anonymous read of pharma_drugs ---');
  const { data: drugs, error: drugsErr, count: drugsCount } = await anonClient
    .from('pharma_drugs')
    .select('id, drug_name, status, proposed_for_research', { count: 'exact' });
  if (drugsErr) {
    console.log('pharma_drugs error:', drugsErr.message);
  } else {
    const drugStatuses = {};
    for (const d of drugs) {
      drugStatuses[d.status] = (drugStatuses[d.status] || 0) + 1;
    }
    console.log('pharma_drugs total count:', drugsCount);
    console.log('pharma_drugs status breakdown:', drugStatuses);
    console.log('sample pharma_drugs (first 3):', drugs.slice(0, 3));
  }

  // Probe 7: Anonymous call to rpc('lookup_doctor_code')
  console.log('\n--- 7. Anonymous call to rpc lookup_doctor_code ---');
  const { data: rpcDoc, error: rpcDocErr } = await anonClient.rpc('lookup_doctor_code', {
    code_input: 'DOC-TEST'
  });
  console.log('rpc lookup_doctor_code:', {
    data: rpcDoc,
    error: rpcDocErr ? `${rpcDocErr.message} (${rpcDocErr.code})` : null
  });

  const { data: rpcAdv, error: rpcAdvErr } = await anonClient.rpc('lookup_advocate_code', {
    code_input: 'ADV-TEST'
  });
  console.log('rpc lookup_advocate_code:', {
    data: rpcAdv,
    error: rpcAdvErr ? `${rpcAdvErr.message} (${rpcAdvErr.code})` : null
  });

  // Probe 8: Does pharma_trial_applications_view exist live?
  console.log('\n--- 8. pharma_trial_applications_view existence and permissions ---');
  const { data: anonView, error: anonViewErr } = await anonClient
    .from('pharma_trial_applications_view')
    .select('*')
    .limit(5);
  console.log('Anonymous query of pharma_trial_applications_view:', {
    error: anonViewErr ? `${anonViewErr.message} (${anonViewErr.code})` : null,
    rowsReturned: anonView ? anonView.length : 0
  });

  // Try with authenticated non-pharma user (e.g. doctor or patient)
  console.log('\n--- 8b. Authenticated Non-Pharma User query of pharma_trial_applications_view ---');
  const doctorClient = createClient(SUPABASE_URL, ANON_KEY);
  const { data: docLogin, error: docLoginErr } = await doctorClient.auth.signInWithPassword({
    email: 'ram.paul@gmail.com',
    password: '123456'
  });
  if (docLoginErr) {
    console.log('Doctor login failed:', docLoginErr.message);
  } else {
    console.log('Doctor logged in as:', docLogin.user.email);
    const { data: docView, error: docViewErr } = await doctorClient
      .from('pharma_trial_applications_view')
      .select('*')
      .limit(10);
    console.log('Doctor query of pharma_trial_applications_view:', {
      error: docViewErr ? `${docViewErr.message} (${docViewErr.code})` : null,
      rowsReturned: docView ? docView.length : 0,
      sampleRows: docView ? docView.slice(0, 2) : null
    });
  }

  // Also check direct trial_applications read for anon
  console.log('\n--- Extra: Direct anonymous read of trial_applications ---');
  const { data: directApps, error: directAppsErr, count: directAppsCount } = await anonClient
    .from('trial_applications')
    .select('id, trial_title, status', { count: 'exact' });
  console.log('Direct trial_applications as anon:', {
    error: directAppsErr ? `${directAppsErr.message} (${directAppsErr.code})` : null,
    count: directAppsCount,
    rows: directApps ? directApps.length : 0
  });
}

main().catch(console.error);
