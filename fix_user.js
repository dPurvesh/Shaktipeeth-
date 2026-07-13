import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';

// Read from .env
const env = readFileSync('.env', 'utf8');
const urlMatch = env.match(/VITE_SUPABASE_URL=(.*)/);
const keyMatch = env.match(/VITE_SUPABASE_ANON_KEY=(.*)/);

if (urlMatch && keyMatch) {
  const supabase = createClient(urlMatch[1].trim(), keyMatch[1].trim());
  
  async function fix() {
    const { data, error } = await supabase.auth.signUp({
      email: "rajesh.kumar@aiims.edu",
      password: "123456",
      options: {
        data: {
          full_name: "Dr. Rajesh Kumar",
          role: "Investigator"
        }
      }
    });
    console.log("Fixed:", error ? error.message : "Success");
  }
  fix();
}
