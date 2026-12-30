import { supabase } from "../supabase";
import { trialSeed } from "../../data";
import type { Trial, TrialStatus } from "../../types";
import { fetchLiveClinicalTrialsFromGov } from "../clinicalTrialsGovApi";
import { assertSupabase, fromTrial, toTrial, type TrialRow } from "./shared";

export async function fetchTrials(searchTerm?: string) {
  let remoteTrials: Trial[] = [];

  try {
    const client = assertSupabase();
    // Default to fetching only Approved trials for general users
    const { data, error } = await client
      .from("trials")
      .select("*")
      .eq("approval_status", "Approved")
      .order("created_at", { ascending: false });

    if (!error && data) {
      remoteTrials = data.map((row) => toTrial(row as TrialRow));
    }
  } catch (err) {
    console.warn("Supabase fetch failed or unconfigured:", err);
  }

  return remoteTrials;
}

/**
 * @deprecated Deprecated as trialSeed is empty; trials are created via createTrial or clinical trials sync.
 */
export async function seedTrialCatalog() {
  if (!trialSeed || trialSeed.length === 0) {
    return 0;
  }
  const client = assertSupabase();
  const payload = trialSeed.map((trial) => fromTrial(trial));
  const { error } = await client.from("trials").upsert(payload, { onConflict: "id" });

  if (error) {
    throw error;
  }

  return payload.length;
}

export async function createTrial(trial: Trial) {
  const client = assertSupabase();
  const { data, error } = await client.from("trials").insert(fromTrial(trial)).select("*").single();

  if (error) {
    throw error;
  }
  
  return toTrial(data as TrialRow);
}


export async function fetchTrialRecord(id: string) {
  const client = assertSupabase();
  const { data, error } = await client.from("trials").select("*").eq("id", id).single();

  if (error) {
    throw error;
  }

  return toTrial(data as TrialRow);
}

export async function updateTrialRecord(trial: Trial) {
  const client = assertSupabase();
  const { data, error } = await client.from("trials").update(fromTrial(trial)).eq("id", trial.id).select("*").single();

  if (error) {
    throw error;
  }

  return toTrial(data as TrialRow);
}

export async function updateTrialStatusRecord(trialId: string, status: TrialStatus) {
  const client = assertSupabase();
  const { error } = await client.from("trials").update({ status }).eq("id", trialId);

  if (error) {
    throw error;
  }
}



export async function deleteTrialRecord(trialId: string) {
  const client = assertSupabase();
  const { error } = await client.from("trials").delete().eq("id", trialId);

  if (error) {
    throw error;
  }
}


export async function approveTrial(id: string) {
  const client = assertSupabase();
  const { error } = await client.from("trials").update({ approval_status: "Approved" }).eq("id", id);
  if (error) throw error;
}

export async function rejectTrial(id: string) {
  const client = assertSupabase();
  const { error } = await client.from("trials").update({ approval_status: "Rejected" }).eq("id", id);
  if (error) throw error;
}

export async function proposeTrial(payload: any) {
  const client = assertSupabase();
  // Using the same format as fromTrial but setting approval_status to Pending
  const { error } = await client.from("trials").insert({
    id: payload.id || `TRIAL-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
    title: payload.title,
    area: payload.area,
    phase: payload.phase,
    location: payload.location,
    state: payload.state,
    status: payload.status || "Recruiting",
    sponsor_type: payload.sponsorType,
    sponsor: payload.sponsor,
    principal_investigator: payload.principalInvestigator,
    description: payload.description,
    full_description: payload.fullDescription,
    eligibility: payload.eligibility,
    inclusion: payload.inclusion || [],
    exclusion: payload.exclusion || [],
    sites: payload.sites || [],
    approval_status: "Pending",
    proposer_email: payload.proposerEmail,
    drug_id: payload.drugId || null,
    needs_cro_recruitment: false,
    target_investigator_specialty: null,
    target_investigator_count: null,
  });
  if (error) throw error;
}

export async function fetchPharmaTrials(email: string) {
  const client = assertSupabase();
  const { data, error } = await client
    .from("trials")
    .select("*")
    .eq("proposer_email", email)
    .order("created_at", { ascending: false });
    
  if (error) {
    console.warn("Error fetching pharma trials", error);
    return [];
  }
  return data || [];
}

// CRO investigator recruitment. These functions only query trial, CRO, and
// verified-doctor data; they never query patient tables or patient records.
