const https = require('https');

const url = 'https://mxauxqzrhsxonaxuhhld.supabase.co/rest/v1/?apikey=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14YXV4cXpyaHN4b25heHVoaGxkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk2MjEzODIsImV4cCI6MjA5NTE5NzM4Mn0.Ruo6GJHJLRSlUzn_a-VqK3STH3Fo6CAQYDPG9Oh35xI';

https.get(url, (res) => {
  let rawData = '';
  res.on('data', (chunk) => { rawData += chunk; });
  res.on('end', () => {
    try {
      const parsed = JSON.parse(rawData);
      const defs = parsed.definitions || {};
      const targetTables = [
        'pharma_drugs',
        'trials',
        'cro_pharma_collaborations',
        'notifications',
        'cro_doctor_invitations',
        'cro_research_applications',
        'trial_cro_requests',
        'trial_cro_assignments',
        'trial_investigators'
      ];

      for (const t of targetTables) {
        if (defs[t]) {
          console.log(`\n=== Table: ${t} ===`);
          const props = defs[t].properties || {};
          const cols = Object.keys(props).map(c => {
            const p = props[c];
            return `${c} (${p.type || p.format || 'unknown'})`;
          });
          console.log(cols.join(', '));
        } else {
          console.log(`\n=== Table: ${t} === NOT FOUND in definitions`);
        }
      }
    } catch (e) {
      console.error(e.message);
    }
  });
}).on('error', (e) => {
  console.error(e);
});
