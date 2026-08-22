const fs = require('fs');
const path = require('path');

const files = [
  'src/pages/PatientPortal.tsx',
  'src/lib/supabaseApi.ts',
  'fix_doctor_dashboard_rls.sql'
];

let output = '# Requested Codebase Files\n\n';

for (const file of files) {
  const absolutePath = path.resolve(file);
  const content = fs.readFileSync(absolutePath, 'utf8');
  const ext = path.extname(file).slice(1);
  const lang = ext === 'tsx' || ext === 'ts' ? 'typescript' : ext;
  
  output += `## ${file}\n\n`;
  output += `\`\`\`${lang}\n${content}\n\`\`\`\n\n`;
}

const artifactPath = 'C:/Users/prajv/.gemini/antigravity-ide/brain/aa68beae-87a8-4c84-b600-2e54ac8c676e/codebase_files.md';
fs.writeFileSync(artifactPath, output);
console.log('Artifact created at ' + artifactPath);
