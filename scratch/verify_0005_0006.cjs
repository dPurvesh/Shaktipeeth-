const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://mxauxqzrhsxonaxuhhld.supabase.co';
const ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14YXV4cXpyaHN4b25heHVoaGxkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk2MjEzODIsImV4cCI6MjA5NTE5NzM4Mn0.Ruo6GJHJLRSlUzn_a-VqK3STH3Fo6CAQYDPG9Oh35xI';

async function verifyAll() {
  console.log('====================================================');
  console.log('LIVE VERIFICATION POST 0005 & 0006');
  console.log('====================================================\n');

  // 1. View leak check with Doctor account (ram.paul@gmail.com)
  const doctorClient = createClient(SUPABASE_URL, ANON_KEY);
  await doctorClient.auth.signInWithPassword({ email: 'ram.paul@gmail.com', password: '123456' });
  const { data: docView, error: docErr } = await doctorClient
    .from('pharma_trial_applications_view')
    .select('*');
  
  console.log('1. Doctor query of pharma_trial_applications_view:');
  console.log('   Rows returned:', docView ? docView.length : 0);
  console.log('   Leak closed:', docView && docView.length === 0 ? 'YES (PASS)' : 'STILL LEAKING (FAIL)');
  if (docErr) console.log('   Error (if any):', docErr.message);

  // 2. View check with Pharma account (shiv@generoma.in)
  const pharmaClient = createClient(SUPABASE_URL, ANON_KEY);
  await pharmaClient.auth.signInWithPassword({ email: 'shiv@generoma.in', password: '123456' });
  const { data: pharmaView, error: pharmaErr } = await pharmaClient
    .from('pharma_trial_applications_view')
    .select('*');
  
  console.log('\n2. Pharma query of pharma_trial_applications_view:');
  console.log('   Rows returned:', pharmaView ? pharmaView.length : 0);
  if (pharmaView && pharmaView.length > 0) {
    const allMatch = pharmaView.every(r => 
      (r.pharma_email && r.pharma_email.toLowerCase() === 'shiv@generoma.in') ||
      (r.assigned_pharma_email && r.assigned_pharma_email.toLowerCase() === 'shiv@generoma.in')
    );
    console.log('   Scoped only to assigned pharma:', allMatch ? 'YES (PASS)' : 'FAIL');
  }

  // 3. Purge check for E2E_TEST_ rows in trial_applications
  const { data: testRows, error: testErr, count: testCount } = await doctorClient
    .from('trial_applications')
    .select('*', { count: 'exact' })
    .ilike('trial_title', 'E2E_TEST_%');
  
  console.log('\n3. E2E_TEST_ rows remaining in trial_applications:');
  console.log('   Count:', testCount ?? (testRows ? testRows.length : 0));
  console.log('   Status:', (testCount === 0 || (testRows && testRows.length === 0)) ? 'CLEANED (PASS)' : 'STILL PRESENT');

  // 4. Storage Bucket Hardening Check
  const anonClient = createClient(SUPABASE_URL, ANON_KEY);
  const { data: storageObjects, error: storageErr } = await anonClient
    .from('objects')
    .select('*')
    .eq('bucket_id', 'documents');
  
  // Also check storage API directly
  const { data: fileList, error: fileErr } = await anonClient.storage.from('documents').list();
  console.log('\n4. Storage Anonymous Access:');
  console.log('   Storage files visible to anon:', fileList ? fileList.length : 0);
  console.log('   Storage error (if blocked):', fileErr ? fileErr.message : 'No error');
  console.log('   Anonymous storage protected:', (fileErr || !fileList || fileList.length === 0) ? 'YES (PASS)' : 'EXPOSED');
}

verifyAll().catch(console.error);
