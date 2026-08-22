import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error("Missing Supabase credentials");
}

const client = createClient(supabaseUrl, supabaseKey);

async function addColumn() {
  const { data, error } = await client.rpc('add_column_if_not_exists', {
    table_name: 'patient_profiles',
    column_name: 'cancer_stage',
    data_type: 'text'
  });
  console.log("RPC result:", data, error);
}

addColumn();
