import { createClient } from "@supabase/supabase-js";

const normalizeSupabaseUrl = (url: string) => url.replace(/\/rest\/v1\/?$/, "").replace(/\/$/, "");

const supabaseUrl = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL ?? "");
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY ?? "";

if (import.meta.env.DEV) {
  console.log("=== SUPABASE INIT ===");
  console.log("VITE_SUPABASE_URL:", supabaseUrl || "UNDEFINED");
  console.log("VITE_SUPABASE_ANON_KEY:", supabaseAnonKey ? supabaseAnonKey.substring(0, 10) + "..." : "UNDEFINED");
  console.log("=====================");
}

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
