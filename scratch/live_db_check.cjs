const { createClient } = require('@supabase/supabase-js');

const url = 'https://mxauxqzrhsxonaxuhhld.supabase.co';
const anonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14YXV4cXpyaHN4b25heHVoaGxkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk2MjEzODIsImV4cCI6MjA5NTE5NzM4Mn0.Ruo6GJHJLRSlUzn_a-VqK3STH3Fo6CAQYDPG9Oh35xI';

const supabase = createClient(url, anonKey);

async function main() {
  console.log('=== CHECKING TABLES ===');
  
  // 1. pharma_drugs
  const { data: pharmaDrugs, error: e1 } = await supabase.from('pharma_drugs').select('*').limit(5);
  console.log('\n--- pharma_drugs ---');
  if (e1) console.error('Error pharma_drugs:', e1.message);
  else {
    console.log('Columns from sample row:', Object.keys(pharmaDrugs[0] || {}));
    console.log('Total count sample rows:', pharmaDrugs.length);
    console.log('Sample row:', pharmaDrugs[0]);
  }

  // 2. trials
  const { data: trials, error: e2 } = await supabase.from('trials').select('*').limit(5);
  console.log('\n--- trials ---');
  if (e2) console.error('Error trials:', e2.message);
  else {
    console.log('Columns from sample row:', Object.keys(trials[0] || {}));
    console.log('Sample row:', trials[0]);
  }

  // 3. cro_pharma_collaborations
  const { data: collabs, error: e3 } = await supabase.from('cro_pharma_collaborations').select('*').limit(5);
  console.log('\n--- cro_pharma_collaborations ---');
  if (e3) console.error('Error cro_pharma_collaborations:', e3.message);
  else {
    console.log('Columns from sample row:', Object.keys(collabs[0] || {}));
    console.log('Collabs count:', collabs.length);
    if (collabs.length > 0) console.log('Sample row:', collabs[0]);
  }

  // 4. notifications
  const { data: notifs, error: e4 } = await supabase.from('notifications').select('*').limit(5);
  console.log('\n--- notifications ---');
  if (e4) console.error('Error notifications:', e4.message);
  else {
    console.log('Columns from sample row:', Object.keys(notifs[0] || {}));
    console.log('Notifications count:', notifs.length);
    if (notifs.length > 0) console.log('Sample row:', notifs[0]);
  }

  // 5. cro_doctor_invitations
  const { data: docInvs, error: e5 } = await supabase.from('cro_doctor_invitations').select('*').limit(5);
  console.log('\n--- cro_doctor_invitations ---');
  if (e5) console.error('Error cro_doctor_invitations:', e5.message);
  else {
    console.log('Columns from sample row:', Object.keys(docInvs[0] || {}));
    console.log('Count:', docInvs.length);
  }

  // 6. cro_research_applications (check if exists)
  const { data: resApps, error: e6 } = await supabase.from('cro_research_applications').select('*').limit(1);
  console.log('\n--- cro_research_applications ---');
  if (e6) console.log('cro_research_applications exists?', false, 'Reason:', e6.message);
  else console.log('cro_research_applications exists?', true, 'Columns:', Object.keys(resApps[0] || {}));

  // 7. Check all status values in pharma_drugs
  const { data: allDrugs, error: e7 } = await supabase.from('pharma_drugs').select('status, drug_name');
  if (!e7 && allDrugs) {
    const statuses = allDrugs.map(d => d.status);
    console.log('\nCurrent status values in pharma_drugs:', [...new Set(statuses)], allDrugs);
  }

  // 8. Check all status values in cro_pharma_collaborations
  const { data: allCollabs, error: e8 } = await supabase.from('cro_pharma_collaborations').select('status');
  if (!e8 && allCollabs) {
    console.log('Current status values in cro_pharma_collaborations:', [...new Set(allCollabs.map(c => c.status))]);
  }

  // 9. Check trial_cro_requests and trial_cro_assignments
  const { data: croReqs, error: e9 } = await supabase.from('trial_cro_requests').select('*').limit(1);
  console.log('\ntrial_cro_requests exists?', !e9, e9 ? e9.message : Object.keys(croReqs[0] || {}));

  const { data: croAssigns, error: e10 } = await supabase.from('trial_cro_assignments').select('*').limit(1);
  console.log('trial_cro_assignments exists?', !e10, e10 ? e10.message : Object.keys(croAssigns[0] || {}));
}

main().catch(console.error);
