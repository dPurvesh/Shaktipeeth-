import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { resolve } from "path";

const env = readFileSync(resolve(process.cwd(), ".env"), "utf8");
const url = env.match(/VITE_SUPABASE_URL=(.*)/)?.[1] || "";
const key = env.match(/VITE_SUPABASE_ANON_KEY=(.*)/)?.[1] || "";

const supabase = createClient(url, key);

async function check() {
  console.log("=== MASTER SCHEMA LIVE SUPABASE VERIFICATION ===");
  const activeTables = [
    "trials",
    "patient_profiles",
    "patient_bookmarks",
    "trial_applications",
    "doctor_codes",
    "patient_advocate_codes",
    "patient_doctor_connections",
    "patient_advocate_connections",
    "doctor_verifications",
    "pharma_verifications",
    "cro_verifications",
    "patient_advocate_verifications",
    "pharma_drugs",
    "cro_pharma_collaborations",
    "stakeholder_trial_proposals",
    "membership_applications",
    "contact_messages",
    "news_items",
    "resources"
  ];

  let successCount = 0;
  for (const table of activeTables) {
    const { data, error, count } = await supabase.from(table).select("*", { count: "exact" }).limit(1);
    if (error) {
      console.log(`❌ [TABLE: ${table}] ERROR (${error.code}): ${error.message}`);
    } else {
      successCount++;
      console.log(`✅ [TABLE: ${table}] OK (Rows: ${count ?? 0})`);
    }
  }

  console.log(`\n=== SUMMARY: ${successCount} / ${activeTables.length} Active Tables Verified Accessible ===`);
}

check();
