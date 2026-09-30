const { createClient } = require('@supabase/supabase-js');

const url = 'https://mxauxqzrhsxonaxuhhld.supabase.co';
const key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14YXV4cXpyaHN4b25heHVoaGxkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk2MjEzODIsImV4cCI6MjA5NTE5NzM4Mn0.Ruo6GJHJLRSlUzn_a-VqK3STH3Fo6CAQYDPG9Oh35xI';

const supabase = createClient(url, key);

async function testNotifs() {
  const cols = ['id', 'recipient_email', 'type', 'title', 'message', 'read', 'created_at'];
  for (const c of cols) {
    const { error } = await supabase.from('notifications').select(c).limit(0);
    console.log(`notifications.${c}: ${error ? error.message : 'OK'}`);
  }
}
testNotifs();
