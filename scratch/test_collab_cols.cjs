const { createClient } = require('@supabase/supabase-js');

const url = 'https://mxauxqzrhsxonaxuhhld.supabase.co';
const key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14YXV4cXpyaHN4b25heHVoaGxkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk2MjEzODIsImV4cCI6MjA5NTE5NzM4Mn0.Ruo6GJHJLRSlUzn_a-VqK3STH3Fo6CAQYDPG9Oh35xI';

const supabase = createClient(url, key);

async function testCols() {
  // Let's test what columns cro_pharma_collaborations has by selecting with limit 0
  const colsToTest = [
    'id', 'cro_email', 'pharma_email', 'drug_id', 'initiated_by', 
    'message', 'proposal_notes', 'number_of_doctors', 'assigned_doctors', 
    'status', 'created_at', 'proposed_budget'
  ];

  for (const c of colsToTest) {
    const { error } = await supabase.from('cro_pharma_collaborations').select(c).limit(0);
    console.log(`Column ${c}: ${error ? 'MISSING (' + error.message + ')' : 'EXISTS'}`);
  }
}

testCols();
