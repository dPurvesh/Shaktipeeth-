import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { resolve } from "path";

const env = readFileSync(resolve(process.cwd(), ".env"), "utf8");
const url = env.match(/VITE_SUPABASE_URL=(.*)/)?.[1] || "";
const key = env.match(/VITE_SUPABASE_ANON_KEY=(.*)/)?.[1] || "";

const supabase = createClient(url, key);

async function check() {
  const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
    email: 'thor@gmail.com',
    password: 'password123'
  });
  
  if (authErr) {
    const { error: authErr2 } = await supabase.auth.signInWithPassword({
      email: 'thor@gmail.com',
      password: '123456'
    });
    if (authErr2) {
       console.log("Auth failed:", authErr2);
       return;
    }
  }

  const patientEmail = 'thor@gmail.com';
  const { data: connections, error } = await supabase.from("patient_doctor_connections").select("*").ilike("patient_email", patientEmail).order("created_at", { ascending: false });
  if (error) {
     console.error("fetch connections error", error);
     return;
  }
  
  console.log("raw connections length:", connections?.length);
  
  if (!connections || connections.length === 0) return [];
  
  const doctorEmails = connections.map(c => c.doctor_email);
  const { data: doctors, error: docsError } = await supabase
    .from("doctor_verifications")
    .select("email, doctor_name, hospital_name")
    .in("email", doctorEmails);
    
  console.log("doctors query error:", docsError);
  console.log("doctors query data length:", doctors?.length);
    
  const docMap = new Map((doctors || []).map(d => [d.email.toLowerCase(), d]));

  const final = connections.map(d => {
    const docInfo = docMap.get(d.doctor_email.toLowerCase());
    return {
      id: d.id,
      doctorEmail: d.doctor_email,
      doctorName: docInfo?.doctor_name || d.doctor_email.split("@")[0],
      organization: docInfo?.hospital_name || "Not specified",
      status: d.status
    };
  });
  
  const { data: consents, error: consentErr } = await supabase.from("patient_consents").select("*, trials(title)").ilike("patient_email", patientEmail).order("consent_requested_at", { ascending: false });
  console.log("consent error:", consentErr);

  const { data: advConns, error: advErr } = await supabase.from("patient_advocate_connections").select("*").ilike("patient_email", patientEmail).order("created_at", { ascending: false });
  console.log("advocate error:", advErr);
  
}

check();
