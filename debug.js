import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

const envPath = path.resolve('.env');
const env = fs.readFileSync(envPath, 'utf8');

let url = '';
let key = '';

env.split('\n').forEach(line => {
  if (line.startsWith('VITE_SUPABASE_URL=')) url = line.split('=')[1].trim();
  if (line.startsWith('VITE_SUPABASE_ANON_KEY=')) key = line.split('=')[1].trim();
});

const client = createClient(url, key);

async function debug() {
  console.log("Fetching patient_profiles for priya.sharma@gmail.com...");
  
  // 1. Fetch by email
  const { data: byEmail, error: byEmailErr } = await client.from("patient_profiles").select("*").eq("email", "priya.sharma@gmail.com");
  console.log("By Email:", JSON.stringify({ data: byEmail, error: byEmailErr }, null, 2));

  // 2. Fetch all profiles just to see what exists
  const { data: allProf, error: allProfErr } = await client.from("patient_profiles").select("email, user_id, full_name").limit(10);
  console.log("All Profiles (sample):", JSON.stringify({ data: allProf, error: allProfErr }, null, 2));

  // 3. Check registrations
  const { data: reg, error: regErr } = await client.from("patient_registrations").select("email, user_id, name").eq("email", "priya.sharma@gmail.com");
  console.log("Registrations:", JSON.stringify({ data: reg, error: regErr }, null, 2));
}

debug();
