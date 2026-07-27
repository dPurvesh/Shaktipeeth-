import { supabase } from "./supabase";
import { trialSeed } from "../data";
import type { Role, SponsorType, Trial, TrialPhase, TrialStatus } from "../types";
import { fetchLiveClinicalTrialsFromGov } from "./clinicalTrialsGovApi";

type TrialRow = {
  id: string;
  title: string;
  area: string;
  phase: TrialPhase;
  location: string;
  state: string;
  status: TrialStatus;
  sponsor_type: SponsorType;
  sponsor: string;
  principal_investigator: string;
  description: string;
  full_description: string;
  eligibility: string;
  inclusion: string[];
  exclusion: string[];
  sites: string[];
};

export type PatientRegistrationPayload = {
  name: string;
  dateOfBirth: string;
  gender: string;
  state: string;
  city: string;
  contact: string;
  email: string;
  password?: string;
  consent: boolean;
};

export type TrialInquiryPayload = {
  name: string;
  email: string;
  diagnosis: string;
  city: string;
  consent: boolean;
};

export type MembershipApplicationPayload = {
  name: string;
  organization: string;
  type: string;
  email: string;
  message: string;
  consent: boolean;
};

export type ContactMessagePayload = {
  name: string;
  email: string;
  organization: string;
  queryType: string;
  message: string;
  consent: boolean;
};

export type EventRegistrationPayload = {
  name: string;
  email: string;
  organization: string;
  event: string;
  consent: boolean;
};

export type StakeholderTrialProposalPayload = {
  organization: string;
  contactName: string;
  email: string;
  stakeholderType: string;
  trialTitle: string;
  therapeuticArea: string;
  city: string;
  recruitmentGoal: number;
  message: string;
  consent: boolean;
};

export type StakeholderVerificationPayload = {
  roleType: "Doctor / Investigator" | "Pharma Company" | "CRO";
  doctorName: string;
  hospitalName: string;
  email: string;
  password?: string;
  phone: string;
  city: string;
  state: string;
  specialization: string;
  verificationId: string;
  verificationLink?: string;
  verificationDocument?: string;
  message: string;
  consent: boolean;
};

export type AdvocateVerificationPayload = {
  advocateName: string;
  organization: string;
  email: string;
  password?: string;
  phone: string;
  city: string;
  state: string;
  specialization: string;
  certificationId: string;
  orgAffiliation?: string;
  verificationLink?: string;
  verificationDocument?: string;
  message: string;
  consent: boolean;
};

export type TrialApplicationRecord = {
  id: string;
  trialId: string;
  trialTitle: string;
  status: "Submitted" | "Under Review" | "Matched";
  submittedAt: string;
};

export type AuthenticatedUser = {
  name: string;
  email: string;
  role: Role;
  id?: string;
};

export type AdminSubmissionSummary = {
  patients: Array<{ id: string; name: string; email: string; diagnosis: string; createdAt: string }>;
  memberships: Array<{ id: string; type: string; name: string; email: string; status: string }>;
  applications: Array<{ id: string; trialTitle: string; email: string; status: string }>;
  stakeholderProposals: Array<{ id: string; organization: string; trialTitle: string; email: string; status: string }>;
  verificationRequests: Array<{
    id: string;
    roleType: string;
    fullName: string;
    organization: string;
    email: string;
    phone: string;
    city: string;
    state: string;
    specialization: string;
    verificationId: string;
    documentReference?: string;
    message?: string;
    status: string;
    rejectionReason?: string;
  }>;
  advocateVerificationRequests: Array<{
    id: string;
    advocateName: string;
    organization: string;
    email: string;
    phone: string;
    city: string;
    state: string;
    specialization: string;
    certificationId: string;
    orgAffiliation?: string;
    status: string;
    rejectionReason?: string;
  }>;
  messages: Array<{ id: string; name: string; email: string; queryType: string }>;
  events: Array<{ id: string; name: string; email: string; event: string }>;
};

const assertSupabase = () => {
  if (!supabase) {
    throw new Error("Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.");
  }

  return supabase;
};

const toTrial = (row: TrialRow): Trial => ({
  id: row.id,
  title: row.title,
  area: row.area,
  phase: row.phase,
  location: row.location,
  state: row.state,
  status: row.status,
  sponsorType: row.sponsor_type,
  sponsor: row.sponsor,
  principalInvestigator: row.principal_investigator,
  description: row.description,
  fullDescription: row.full_description,
  eligibility: row.eligibility,
  inclusion: row.inclusion ?? [],
  exclusion: row.exclusion ?? [],
  sites: row.sites ?? [],
});

const fromTrial = (trial: Trial): TrialRow => ({
  id: trial.id,
  title: trial.title,
  area: trial.area,
  phase: trial.phase,
  location: trial.location,
  state: trial.state,
  status: trial.status,
  sponsor_type: trial.sponsorType,
  sponsor: trial.sponsor,
  principal_investigator: trial.principalInvestigator,
  description: trial.description,
  full_description: trial.fullDescription,
  eligibility: trial.eligibility,
  inclusion: trial.inclusion,
  exclusion: trial.exclusion,
  sites: trial.sites,
});

export async function fetchTrials(searchTerm?: string) {
  let remoteTrials: Trial[] = [];

  try {
    const client = assertSupabase();
    const { data, error } = await client.from("trials").select("*").order("created_at", { ascending: false });

    if (!error && data) {
      remoteTrials = data.map((row) => toTrial(row as TrialRow));
    }
  } catch (err) {
    console.warn("Supabase fetch failed or unconfigured, using fallback datasets:", err);
  }

  // Fetch real live studies from ClinicalTrials.gov API v2 (Free public REST API)
  const liveGovTrials = await fetchLiveClinicalTrialsFromGov(searchTerm || "cancer", "India", 10);

  const combined = [
    ...remoteTrials,
    ...liveGovTrials.filter((gov) => !remoteTrials.some((rt) => rt.id === gov.id)),
    ...trialSeed.filter((seed) => !remoteTrials.some((rt) => rt.id === seed.id) && !liveGovTrials.some((gt) => gt.id === seed.id)),
  ];

  return combined;
}

export async function seedTrialCatalog() {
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

export async function fetchNewsItems() {
  const client = await import("./supabase").then((m) => m.supabase);
  if (!client) return [];

  const { data, error } = await client.from("news_items").select("*").order("created_at", { ascending: false });
  if (error) {
    console.error("Error fetching news:", error);
    return [];
  }
  return data;
}

export async function createNewsItem(item: { title: string; date: string; category: string; summary: string; image?: string; status: string }) {
  const client = await import("./supabase").then((m) => m.supabase);
  if (!client) throw new Error("Supabase is missing");

  // Format date correctly if empty
  const payload = { ...item, date: item.date || new Date().toISOString() };
  if (!payload.image) {
    payload.image = "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&q=80"; // fallback
  }

  const { data, error } = await client.from("news_items").insert(payload).select("*").single();
  if (error) {
    throw error;
  }
  return data;
}

export async function updateNewsItemStatus(id: string, status: string) {
  const client = await import("./supabase").then((m) => m.supabase);
  if (!client) throw new Error("Supabase is missing");

  const { data, error } = await client.from("news_items").update({ status }).eq("id", id).select("*").single();
  if (error) {
    throw error;
  }
  return data;
}

export async function fetchResources() {
  const client = await import("./supabase").then((m) => m.supabase);
  if (!client) return [];

  const { data, error } = await client.from("resources").select("*").order("created_at", { ascending: false });
  if (error) {
    console.error("Error fetching resources:", error);
    return [];
  }
  return data;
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

export async function updateMembershipApplicationStatus(id: string, status: string) {
  const client = assertSupabase();
  const { error } = await client.from("membership_applications").update({ status }).eq("id", id);

  if (error) {
    throw error;
  }
}

export async function updateStakeholderVerificationStatus(id: string, status: string, reason?: string) {
  const client = assertSupabase();
  const updatePayload = { status, rejection_reason: reason || null };
  const [docRes, pharmRes, croRes] = await Promise.all([
    client.from("doctor_verifications").update(updatePayload).eq("id", id),
    client.from("pharma_verifications").update(updatePayload).eq("id", id),
    client.from("cro_verifications").update(updatePayload).eq("id", id)
  ]);

  if (docRes.error) throw docRes.error;
  if (pharmRes.error) throw pharmRes.error;
  if (croRes.error) throw croRes.error;
}

export async function updateAdvocateVerificationStatus(id: string, status: string, reason?: string) {
  const client = assertSupabase();
  const { error } = await client
    .from("patient_advocate_verifications")
    .update({ status, rejection_reason: reason || null })
    .eq("id", id);
  if (error) throw error;
}

export async function submitAdvocateVerification(payload: AdvocateVerificationPayload) {
  const client = assertSupabase();
  const { error } = await client.from("patient_advocate_verifications").insert({
    advocate_name: payload.advocateName,
    organization: payload.organization,
    email: payload.email,
    phone: payload.phone,
    city: payload.city,
    state: payload.state,
    specialization: payload.specialization,
    certification_id: payload.certificationId,
    org_affiliation: payload.orgAffiliation || null,
    verification_link: payload.verificationLink || null,
    verification_document: payload.verificationDocument || null,
    message: payload.message,
    consent: payload.consent,
    status: "Pending verification",
  });
  if (error) throw error;
}

export async function deleteTrialRecord(trialId: string) {
  const client = assertSupabase();
  const { error } = await client.from("trials").delete().eq("id", trialId);

  if (error) {
    throw error;
  }
}

export async function signUpPatient(payload: PatientRegistrationPayload) {
  const client = assertSupabase();
  const { data, error } = await client.auth.signUp({
    email: payload.email,
    password: payload.password || "123456",
    options: {
      data: {
        full_name: payload.name,
        role: "Patient",
      },
    },
  });

  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("rate limit") || message.includes("too many requests")) {
      throw new Error("Supabase has rate-limited email signup requests. Wait a minute and try again, or disable email confirmations for local testing.");
    }

    if (message.includes("already registered") || message.includes("user already exists")) {
      throw new Error("This email is already registered. Please sign in instead of creating a new account.");
    }

    throw error;
  }

  return data.user?.id ?? null;
}

export async function signUpStakeholder(payload: StakeholderVerificationPayload) {
  const client = assertSupabase();
  const { data, error } = await client.auth.signUp({
    email: payload.email,
    password: payload.password || "123456",
    options: {
      data: {
        full_name: payload.doctorName || "Stakeholder",
        role: payload.roleType === "Doctor / Investigator" ? "Investigator" : payload.roleType,
      },
    },
  });

  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("rate limit") || message.includes("too many requests")) {
      throw new Error("Supabase has rate-limited signup requests. Wait a minute and try again, or disable email confirmations for local testing.");
    }

    if (message.includes("already registered") || message.includes("user already exists")) {
      throw new Error("This email is already registered. Use the existing password or reset it in Supabase Auth.");
    }

    throw error;
  }

  return data.user?.id ?? null;
}

export async function signIn(email: string, password: string, requestedRole: Role): Promise<AuthenticatedUser> {
  const client = assertSupabase();
  const { data, error } = await client.auth.signInWithPassword({ email, password });

  if (error) {
    throw error;
  }

  const appRole = String(data.user?.app_metadata?.role ?? "");
  const userRole = String(data.user?.user_metadata?.role ?? "");
  const role = appRole || userRole || "Patient";

  if (requestedRole === "Admin") {
    const isWhitelisted = email === "admin@gmail.com" || email === "newadmin@gmail.com" || email === "superadmin@gmail.com";
    if (!isWhitelisted && role.toLowerCase() !== "admin") {
      await client.auth.signOut();
      throw new Error("This account is not configured as an Admin in Supabase Auth app_metadata.");
    }
  }

  // Prevent logging in as a different stakeholder role than what's in the database
  if (requestedRole !== "Admin" && requestedRole !== "Patient" && role !== "Patient" && role !== requestedRole) {
    await client.auth.signOut();
    throw new Error(`Account role mismatch. This account is registered as a ${role}, not a ${requestedRole}.`);
  }

  return {
    name: String(data.user?.user_metadata?.full_name ?? email.split("@")[0]?.replace(/[._-]/g, " ") ?? requestedRole),
    email,
    role: requestedRole === "Admin" ? "Admin" : (role as Role),
  };
}

export async function signOut() {
  const client = assertSupabase();
  await client.auth.signOut();
}

export async function changeUserPassword(newPassword: string) {
  const client = assertSupabase();
  const { error } = await client.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

export async function uploadDocument(file: File, bucket = 'documents') {
  const client = assertSupabase();
  const { data: userData } = await client.auth.getUser();
  if (!userData.user) throw new Error("Must be logged in to upload documents.");
  
  const fileExt = file.name.split('.').pop();
  const fileName = `${userData.user.id}/${Math.random().toString(36).substring(2)}.${fileExt}`;
  
  const { data, error } = await client.storage.from(bucket).upload(fileName, file);
  if (error) throw error;
  
  return data.path;
}

export async function fetchStakeholderVerificationStatus(email: string) {
  const client = assertSupabase();
  
  const [docRes, pharmRes, croRes, advRes] = await Promise.all([
    client.from("doctor_verifications").select("status").eq("email", email).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    client.from("pharma_verifications").select("status").eq("email", email).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    client.from("cro_verifications").select("status").eq("email", email).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    client.from("patient_advocate_verifications").select("status").eq("email", email).order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);

  if (docRes.error) throw docRes.error;
  if (pharmRes.error) throw pharmRes.error;
  if (croRes.error) throw croRes.error;
  if (advRes.error) throw advRes.error;

  return (docRes.data?.status || pharmRes.data?.status || croRes.data?.status || advRes.data?.status || null) as string | null;
}

export type PatientProfileTableData = {
  bloodGroup: string;
  allergies: string;
  currentMedications: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactRelation: string;
  diagnosis?: string;
  documentPath?: string;
  extractedInfo?: string;
};

export async function fetchPatientProfile() {
  const client = assertSupabase();
  const { data: userData } = await client.auth.getUser();
  if (!userData.user) return null;
  const { data, error } = await client.from("patient_profiles").select("*").eq("user_id", userData.user.id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  
  return {
    bloodGroup: data.blood_group || "",
    allergies: data.allergies || "",
    currentMedications: data.current_medications || "",
    emergencyContactName: data.emergency_contact_name || "",
    emergencyContactPhone: data.emergency_contact_phone || "",
    emergencyContactRelation: data.emergency_contact_relation || "",
    diagnosis: data.diagnosis || "",
    documentPath: data.document_path || "",
    extractedInfo: data.extracted_info || "",
  };
}

export async function savePatientProfile(profile: PatientProfileTableData) {
  const client = assertSupabase();
  const { data: userData } = await client.auth.getUser();
  if (!userData.user) throw new Error("Must be logged in to save profile");
  
  const payload = {
    user_id: userData.user.id,
    blood_group: profile.bloodGroup,
    allergies: profile.allergies,
    current_medications: profile.currentMedications,
    emergency_contact_name: profile.emergencyContactName,
    emergency_contact_phone: profile.emergencyContactPhone,
    emergency_contact_relation: profile.emergencyContactRelation,
    diagnosis: profile.diagnosis,
    document_path: profile.documentPath,
    extracted_info: profile.extractedInfo,
    updated_at: new Date().toISOString()
  };
  
  const { error } = await client.from("patient_profiles").upsert(payload, { onConflict: 'user_id' });
  if (error) throw error;
}

export async function toggleTrialBookmark(trialId: string, isBookmarked: boolean) {
  const client = assertSupabase();
  const { data: userData } = await client.auth.getUser();
  if (!userData.user) throw new Error("Must be logged in");
  
  if (isBookmarked) {
    const { error } = await client.from("patient_bookmarks").insert({ user_id: userData.user.id, trial_id: trialId });
    if (error && error.code !== '23505') throw error; // Ignore unique constraint violation
  } else {
    const { error } = await client.from("patient_bookmarks").delete().eq("user_id", userData.user.id).eq("trial_id", trialId);
    if (error) throw error;
  }
}

export async function fetchPatientBookmarks() {
  const client = assertSupabase();
  const { data: userData } = await client.auth.getUser();
  if (!userData.user) return [];
  const { data, error } = await client.from("patient_bookmarks").select("trial_id").eq("user_id", userData.user.id);
  if (error) throw error;
  return data.map(r => r.trial_id as string);
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const client = assertSupabase();
  const { data } = await client.auth.getUser();

  if (!data.user?.email) {
    return null;
  }

  const appRole = String(data.user.app_metadata?.role ?? "");
  const userRole = String(data.user.user_metadata?.role ?? "");
  const role: Role = appRole.toLowerCase() === "admin" ? "Admin" : userRole === "Investigator" ? "Investigator" : "Patient";

  return {
    name: String(data.user.user_metadata?.full_name ?? data.user.email.split("@")[0]?.replace(/[._-]/g, " ") ?? "User"),
    email: data.user.email,
    role,
    id: data.user.id
  };
}

export async function submitPatientRegistration(payload: PatientRegistrationPayload, userId: string | null) {
  const client = assertSupabase();
  try {
    const { error } = await client.from("patient_registrations").insert({
      user_id: userId,
      name: payload.name,
      date_of_birth: payload.dateOfBirth,
      gender: payload.gender,
      state: payload.state,
      city: payload.city,
      contact: payload.contact,
      email: payload.email,
      consent: payload.consent,
    });

    if (error) {
      console.error("Supabase insert error details:", JSON.stringify(error, null, 2));
      throw error;
    }
  } catch (err) {
    console.error("submitPatientRegistration caught an error:", err);
    throw err;
  }
}

export async function submitTrialApplication(trial: Trial, patientEmail?: string) {
  const client = assertSupabase();
  const { data: userData } = await client.auth.getUser();
  const payload = {
    user_id: userData.user?.id ?? null,
    trial_id: trial.id,
    trial_title: trial.title,
    patient_email: patientEmail ?? userData.user?.email ?? null,
    consent_note: "User clicked Express Interest / Apply after seeing consent information note.",
  };

  const attemptInsert = async (dataPayload: Record<string, unknown>) =>
    client
      .from("trial_applications")
      .insert(dataPayload)
      .select("id, trial_id, trial_title, status, created_at")
      .single();

  let data;
  let error;

  ({ data, error } = await attemptInsert(payload));

  if (error && String(error.message || "").toLowerCase().includes("consent_note")) {
    // Backward compatibility: older schema without consent_note
    const { consent_note: _consent, ...fallbackPayload } = payload as Record<string, unknown>;
    ({ data, error } = await attemptInsert(fallbackPayload));
  }

  if (error || !data) throw error ?? new Error("Trial application insert returned no data.");

  return {
    id: data.id as string,
    trialId: data.trial_id as string,
    trialTitle: data.trial_title as string,
    status: data.status as TrialApplicationRecord["status"],
    submittedAt: new Date(data.created_at as string).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
  };
}

export async function fetchMyApplications() {
  const client = assertSupabase();
  const { data, error } = await client
    .from("trial_applications")
    .select("id, trial_id, trial_title, status, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []).map((row) => ({
    id: row.id as string,
    trialId: row.trial_id as string,
    trialTitle: row.trial_title as string,
    status: row.status as TrialApplicationRecord["status"],
    submittedAt: new Date(row.created_at as string).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
  }));
}

export async function submitTrialInquiry(payload: TrialInquiryPayload) {
  const client = assertSupabase();
  const { error } = await client.from("trial_inquiries").insert(payload);

  if (error) {
    throw error;
  }
}

export async function submitMembershipApplication(payload: MembershipApplicationPayload) {
  const client = assertSupabase();
  const { error } = await client.from("membership_applications").insert({
    name: payload.name,
    organization: payload.organization,
    membership_type: payload.type,
    email: payload.email,
    message: payload.message,
    consent: payload.consent,
  });

  if (error) {
    throw error;
  }
}

export async function submitContactMessage(payload: ContactMessagePayload) {
  const client = assertSupabase();
  const { error } = await client.from("contact_messages").insert({
    name: payload.name,
    email: payload.email,
    organization: payload.organization,
    query_type: payload.queryType,
    message: payload.message,
    consent: payload.consent,
  });

  if (error) {
    throw error;
  }
}

export async function submitEventRegistration(payload: EventRegistrationPayload) {
  const client = assertSupabase();
  const { error } = await client.from("event_registrations").insert(payload);

  if (error) {
    throw error;
  }
}

export async function submitStakeholderTrialProposal(payload: StakeholderTrialProposalPayload) {
  const client = assertSupabase();
  const { error } = await client.from("stakeholder_trial_proposals").insert({
    organization: payload.organization,
    contact_name: payload.contactName,
    email: payload.email,
    stakeholder_type: payload.stakeholderType,
    trial_title: payload.trialTitle,
    therapeutic_area: payload.therapeuticArea,
    city: payload.city,
    recruitment_goal: payload.recruitmentGoal,
    message: payload.message,
    consent: payload.consent,
  });

  if (error) {
    const fallbackMessage = [
      `Stakeholder trial proposal from ${payload.organization}`,
      `Contact: ${payload.contactName}`,
      `Type: ${payload.stakeholderType}`,
      `Trial: ${payload.trialTitle}`,
      `Area: ${payload.therapeuticArea}`,
      `City: ${payload.city}`,
      `Recruitment goal: ${payload.recruitmentGoal}`,
      `Note: ${payload.message}`,
    ].join("\n");
    const { error: fallbackError } = await client.from("contact_messages").insert({
      name: payload.contactName,
      email: payload.email,
      organization: payload.organization,
      query_type: "Stakeholder Trial Proposal",
      message: fallbackMessage,
      consent: payload.consent,
    });

    if (fallbackError) {
      throw error;
    }
  }
}

export async function submitStakeholderVerification(payload: StakeholderVerificationPayload) {
  const client = assertSupabase();
  let error;
  
  if (payload.roleType === "Doctor / Investigator") {
    const { error: err } = await client.from("doctor_verifications").insert({
      doctor_name: payload.doctorName,
      hospital_name: payload.hospitalName,
      email: payload.email,
      phone: payload.phone,
      city: payload.city,
      state: payload.state,
      specialization: payload.specialization,
      nmr_number: payload.verificationId,
      verification_link: payload.verificationLink,
      verification_document: payload.verificationDocument,
      message: payload.message,
      consent: payload.consent,
    });
    error = err;
  } else if (payload.roleType === "Pharma Company") {
    const { error: err } = await client.from("pharma_verifications").insert({
      contact_name: payload.doctorName,
      company_name: payload.hospitalName,
      email: payload.email,
      phone: payload.phone,
      city: payload.city,
      state: payload.state,
      specialization: payload.specialization,
      manufacturing_license: payload.verificationId,
      verification_link: payload.verificationLink,
      verification_document: payload.verificationDocument,
      message: payload.message,
      consent: payload.consent,
    });
    error = err;
  } else if (payload.roleType === "CRO") {
    const { error: err } = await client.from("cro_verifications").insert({
      contact_name: payload.doctorName,
      company_name: payload.hospitalName,
      email: payload.email,
      phone: payload.phone,
      city: payload.city,
      state: payload.state,
      specialization: payload.specialization,
      cro_registration_id: payload.verificationId,
      verification_link: payload.verificationLink,
      verification_document: payload.verificationDocument,
      message: payload.message,
      consent: payload.consent,
    });
    error = err;
  }

  if (error) {
    if (error.code === "23505") {
      // Unique constraint hit; treat as success.
      return;
    }
    const fallbackMessage = [
      `Stakeholder verification request`,
      `Role: ${payload.roleType}`,
      `Name: ${payload.doctorName}`,
      `Organization: ${payload.hospitalName}`,
      `Phone: ${payload.phone}`,
      `Location: ${payload.city}, ${payload.state}`,
      `Specialization: ${payload.specialization}`,
      `Verification ID: ${payload.verificationId}`,
      `Document reference: ${payload.verificationLink || 'No link provided'}`,
      `Message: ${payload.message}`,
    ].join("\n");
    const { error: fallbackError } = await client.from("contact_messages").insert({
      name: payload.doctorName,
      email: payload.email,
      organization: payload.hospitalName,
      query_type: "Stakeholder Verification Request",
      message: fallbackMessage,
      consent: payload.consent,
    });

    if (fallbackError) {
      throw error;
    }
  }
}

export async function fetchAdminSubmissionSummary(): Promise<AdminSubmissionSummary> {
  const client = assertSupabase();
  const [
    { data: patients },
    { data: memberships },
    { data: applications },
    { data: proposals },
    { data: messages },
    { data: events },
    { data: doctorVerifications },
    { data: pharmaVerifications },
    { data: croVerifications },
    { data: advocateVerifications }
  ] = await Promise.all([
    client.from("patient_registrations").select("id, name, email, created_at").order("created_at", { ascending: false }).limit(20),
    client.from("membership_applications").select("id, name, email, membership_type, status").order("created_at", { ascending: false }).limit(20),
    client.from("trial_applications").select("id, trial_title, patient_email, status").order("created_at", { ascending: false }).limit(20),
    client.from("stakeholder_trial_proposals").select("id, organization, trial_title, email, status").order("created_at", { ascending: false }).limit(20),
    client.from("contact_messages").select("id, name, email, query_type").order("created_at", { ascending: false }).limit(20),
    client.from("event_registrations").select("id, name, email, event").order("created_at", { ascending: false }).limit(20),
    client.from("doctor_verifications").select("id, doctor_name, hospital_name, email, phone, city, state, specialization, nmr_number, status, rejection_reason").order("created_at", { ascending: false }).limit(10),
    client.from("pharma_verifications").select("id, contact_name, company_name, email, phone, city, state, specialization, manufacturing_license, status, rejection_reason").order("created_at", { ascending: false }).limit(10),
    client.from("cro_verifications").select("id, contact_name, company_name, email, phone, city, state, specialization, cro_registration_id, status, rejection_reason").order("created_at", { ascending: false }).limit(10),
    client.from("patient_advocate_verifications").select("id, advocate_name, organization, email, phone, city, state, specialization, certification_id, org_affiliation, status, rejection_reason").order("created_at", { ascending: false }).limit(10),
  ]);

  const mappedVerifications = [
    ...(doctorVerifications || []).map(v => ({
      id: v.id,
      roleType: "Doctor / Investigator",
      fullName: v.doctor_name,
      organization: v.hospital_name,
      email: v.email,
      phone: v.phone,
      city: v.city,
      state: v.state,
      specialization: v.specialization,
      verificationId: v.nmr_number,
      status: v.status,
      rejectionReason: v.rejection_reason
    })),
    ...(pharmaVerifications || []).map(v => ({
      id: v.id,
      roleType: "Pharma Company",
      fullName: v.contact_name,
      organization: v.company_name,
      email: v.email,
      phone: v.phone,
      city: v.city,
      state: v.state,
      specialization: v.specialization,
      verificationId: v.manufacturing_license,
      status: v.status,
      rejectionReason: v.rejection_reason
    })),
    ...(croVerifications || []).map(v => ({
      id: v.id,
      roleType: "CRO",
      fullName: v.contact_name,
      organization: v.company_name,
      email: v.email,
      phone: v.phone,
      city: v.city,
      state: v.state,
      specialization: v.specialization,
      verificationId: v.cro_registration_id,
      status: v.status,
      rejectionReason: v.rejection_reason
    }))
  ];

  return {
    patients: (patients || []).map((p) => ({
      id: p.id,
      name: p.name,
      email: p.email,
      diagnosis: "Not specified",
      createdAt: p.created_at,
    })),
    memberships: (memberships || []).map((m) => ({
      id: m.id,
      type: m.membership_type,
      name: m.name,
      email: m.email,
      status: m.status,
    })),
    applications: (applications || []).map((a) => ({
      id: a.id,
      trialTitle: a.trial_title,
      email: a.patient_email,
      status: a.status,
    })),
    stakeholderProposals: (proposals || []).map((p) => ({
      id: p.id,
      organization: p.organization,
      trialTitle: p.trial_title,
      email: p.email,
      status: p.status,
    })),
    verificationRequests: mappedVerifications,
    advocateVerificationRequests: (advocateVerifications || []).map(v => ({
      id: v.id,
      advocateName: v.advocate_name,
      organization: v.organization,
      email: v.email,
      phone: v.phone,
      city: v.city,
      state: v.state,
      specialization: v.specialization,
      certificationId: v.certification_id,
      orgAffiliation: v.org_affiliation || undefined,
      status: v.status,
      rejectionReason: v.rejection_reason || undefined,
    })),
    messages: (messages || []).map((row) => ({
      id: row.id as string,
      name: row.name as string,
      email: row.email as string,
      queryType: row.query_type as string,
    })),
    events: (events || []).map((row) => ({
      id: row.id as string,
      name: row.name as string,
      email: row.email as string,
      event: row.event as string,
    })),
  };
}

export type StakeholderKpiCounts = {
  activeSiteFeasibilities: number;
  recruitmentPipelines: number;
  consortiumPartners: number;
  pendingReviews: number;
};

export async function fetchStakeholderKpiCounts(): Promise<StakeholderKpiCounts> {
  const client = assertSupabase();

  // Active site feasibilities: count of trials that are recruiting or active
  const trialsRes = await client.from('trials').select('id', { count: 'exact', head: true }).in('status', ['Recruiting', 'Active']);
  if (trialsRes.error) throw trialsRes.error;
  const activeSiteFeasibilities = Number(trialsRes.count ?? 0);

  // Recruitment pipelines: total trial applications
  const appsRes = await client.from('trial_applications').select('id', { count: 'exact', head: true });
  if (appsRes.error) throw appsRes.error;
  const recruitmentPipelines = Number(appsRes.count ?? 0);

  // Consortium partners: total membership applications
  const membersRes = await client.from('membership_applications').select('id', { count: 'exact', head: true });
  if (membersRes.error) throw membersRes.error;
  const consortiumPartners = Number(membersRes.count ?? 0);

  // Pending reviews: stakeholder verification requests across 3 tables in 'Pending verification' state
  const [docRes, pharmRes, croRes] = await Promise.all([
    client.from('doctor_verifications').select('id', { count: 'exact', head: true }).eq('status', 'Pending verification'),
    client.from('pharma_verifications').select('id', { count: 'exact', head: true }).eq('status', 'Pending verification'),
    client.from('cro_verifications').select('id', { count: 'exact', head: true }).eq('status', 'Pending verification')
  ]);
  
  if (docRes.error) throw docRes.error;
  if (pharmRes.error) throw pharmRes.error;
  if (croRes.error) throw croRes.error;
  
  const pendingReviews = (docRes.count ?? 0) + (pharmRes.count ?? 0) + (croRes.count ?? 0);

  return { activeSiteFeasibilities, recruitmentPipelines, consortiumPartners, pendingReviews };
}

// --- DOCTOR WORKFLOWS ---

export async function fetchDoctorPatientConnections(doctorEmail: string) {
  const client = assertSupabase();
  const { data, error } = await client.from("patient_doctor_connections").select("*").ilike("doctor_email", doctorEmail).order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []).map(d => ({
    id: d.id,
    patientId: d.patient_id,
    patientEmail: d.patient_email,
    doctorEmail: d.doctor_email,
    status: d.status,
    consentExpiresAt: d.consent_expires_at,
    createdAt: d.created_at
  }));
}

export async function updatePatientConnectionStatus(id: string, status: "Approved" | "Rejected") {
  const client = assertSupabase();
  const updatePayload: any = { status };
  if (status === "Approved") {
    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + 6); // 6 months consent
    updatePayload.consent_expires_at = expiresAt.toISOString();
  }
  const { error } = await client.from("patient_doctor_connections").update(updatePayload).eq("id", id);
  if (error) throw error;
}

export async function fetchPatientDoctorConnectionsForPatient(patientEmail: string) {
  const client = assertSupabase();
  const { data, error } = await client.from("patient_doctor_connections").select("*").ilike("patient_email", patientEmail).order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []).map(d => ({
    id: d.id,
    doctorEmail: d.doctor_email,
    status: d.status,
    createdAt: d.created_at,
    consentExpiresAt: d.consent_expires_at
  }));
}

export async function getOrGenerateDoctorCode(email: string): Promise<string> {
  const client = assertSupabase();
  const { data } = await client.from("doctor_codes").select("doctor_code").eq("doctor_email", email).maybeSingle();
  
  if (data?.doctor_code) {
    return data.doctor_code;
  }
  
  const newCode = "DOC-" + Math.random().toString(36).substring(2, 8).toUpperCase();
  const { error } = await client.from("doctor_codes").insert({
    doctor_code: newCode,
    doctor_email: email
  });
  
  if (error && error.code === '23505') {
     const { data: retryData } = await client.from("doctor_codes").select("doctor_code").eq("doctor_email", email).maybeSingle();
     return retryData?.doctor_code || newCode;
  } else if (error) {
     throw error;
  }
  
  return newCode;
}

export async function inviteDoctorByCode(patientEmail: string, doctorCode: string) {
  const client = assertSupabase();
  
  const { data, error: codeErr } = await client.from("doctor_codes").select("doctor_email").eq("doctor_code", doctorCode).maybeSingle();
  if (codeErr || !data) throw new Error("Invalid Doctor Code.");

  const { error } = await client.from("patient_doctor_connections").insert({
    patient_email: patientEmail,
    doctor_email: data.doctor_email,
    status: "Pending"
  });
  if (error) throw error;
}

export async function fetchDoctorPatients(doctorEmail: string) {
  const client = assertSupabase();
  const { data: conns, error: connsErr } = await client.from("patient_doctor_connections")
    .select("patient_email")
    .ilike("doctor_email", doctorEmail)
    .eq("status", "Approved");
  if (connsErr) throw connsErr;
  
  if (!conns || conns.length === 0) return [];
  
  const emails = conns.map(c => c.patient_email);
  const { data: patients, error: patErr } = await client.from("patient_registrations")
    .select("*")
    .in("email", emails);
  if (patErr) throw patErr;
  
  return patients.map(p => ({
    id: p.id,
    name: p.name,
    email: p.email,
    diagnosis: "Not specified",
    createdAt: p.created_at
  }));
}

export async function sendConsentRequest(patientEmail: string, doctorEmail: string, trialId: string, sponsorName: string) {
  const client = assertSupabase();
  const { error } = await client.from("patient_consents").insert({
    patient_email: patientEmail,
    doctor_email: doctorEmail,
    trial_id: trialId,
    sponsor_name: sponsorName,
    consent_status: "pending"
  });
  if (error) throw error;
}

export async function fetchPatientConsentRequests(patientEmail: string) {
  const client = assertSupabase();
  const { data, error } = await client.from("patient_consents").select("*, trials(title)").ilike("patient_email", patientEmail).order("consent_requested_at", { ascending: false });
  if (error) throw error;
  return (data || []).map((d: any) => ({
    id: d.id,
    doctorEmail: d.doctor_email,
    trialId: d.trial_id,
    trialTitle: d.trials?.title || "Unknown Trial",
    sponsorName: d.sponsor_name,
    status: d.consent_status,
    requestedAt: d.consent_requested_at,
    givenAt: d.consent_given_at
  }));
}

export async function fetchDoctorConsentRequests(doctorEmail: string) {
  const client = assertSupabase();
  const { data, error } = await client.from("patient_consents").select("*, trials(title)").ilike("doctor_email", doctorEmail).order("consent_requested_at", { ascending: false });
  if (error) throw error;
  return (data || []).map((d: any) => ({
    id: d.id,
    patientEmail: d.patient_email,
    trialId: d.trial_id,
    trialTitle: d.trials?.title || "Unknown Trial",
    sponsorName: d.sponsor_name,
    status: d.consent_status,
    requestedAt: d.consent_requested_at,
    givenAt: d.consent_given_at
  }));
}

export async function updateConsentStatus(id: string, status: "approved" | "declined") {
  const client = assertSupabase();
  const updatePayload = {
    consent_status: status,
    consent_given_at: status === "approved" ? new Date().toISOString() : null
  };
  const { error } = await client.from("patient_consents").update(updatePayload).eq("id", id);
  if (error) throw error;
}

export async function submitPIApplication(email: string, name: string, trialTitle: string) {
  const client = assertSupabase();
  const { error } = await client.from("stakeholder_trial_proposals").insert({
    email,
    contact_name: name,
    organization: "Investigator Applicant",
    stakeholder_type: "Doctor / Investigator",
    trial_title: trialTitle,
    status: "Pending review",
    message: "Automated PI Application from Doctor Dashboard"
  });
  if (error) throw error;
}

export async function fetchActiveTreatments(doctorEmail: string) {
  const client = assertSupabase();
  const patients = await fetchDoctorPatients(doctorEmail);
  if (patients.length === 0) return [];
  const patientEmails = patients.map(p => p.email);
  const { data, error } = await client.from("trial_applications").select("*").in("patient_email", patientEmails).eq("status", "Enrolled");
  if (error) throw error;
  return (data || []).map((d: any) => ({
    id: d.id,
    patientEmail: d.patient_email,
    trialId: d.trial_id,
    trialTitle: d.trial_title,
    status: d.status,
    submittedAt: d.submitted_at
  }));
}

export async function fetchPatientMedicalDocuments(patientEmail: string) {
  // Mocking for now since there is no documents table specified
  return [];
}

// ============================================================
// PATIENT ADVOCATE - Code & Connection Functions
// Mirrors the doctor_codes / patient_doctor_connections pattern
// ============================================================

export async function signUpAdvocate(payload: AdvocateVerificationPayload) {
  const client = assertSupabase();
  const { data, error } = await client.auth.signUp({
    email: payload.email,
    password: payload.password || "123456",
    options: {
      data: {
        full_name: payload.advocateName || "Patient Advocate",
        role: "Patient Advocate",
      },
    },
  });

  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("rate limit") || message.includes("too many requests")) {
      throw new Error("Supabase has rate-limited signup requests. Wait a minute and try again.");
    }
    if (message.includes("already registered") || message.includes("user already exists")) {
      throw new Error("This email is already registered. Use the existing password or reset it in Supabase Auth.");
    }
    throw error;
  }

  return data.user?.id ?? null;
}

export async function getOrGenerateAdvocateCode(email: string): Promise<string> {
  const client = assertSupabase();
  const { data } = await client
    .from("patient_advocate_codes")
    .select("advocate_code")
    .eq("advocate_email", email)
    .maybeSingle();

  if (data?.advocate_code) {
    return data.advocate_code;
  }

  const newCode = "ADV-" + Math.random().toString(36).substring(2, 8).toUpperCase();
  const { error } = await client.from("patient_advocate_codes").insert({
    advocate_code: newCode,
    advocate_email: email,
  });

  if (error && error.code === "23505") {
    // Unique conflict — fetch again
    const { data: retryData } = await client
      .from("patient_advocate_codes")
      .select("advocate_code")
      .eq("advocate_email", email)
      .maybeSingle();
    return retryData?.advocate_code || newCode;
  } else if (error) {
    throw error;
  }

  return newCode;
}

export async function inviteAdvocateByCode(patientEmail: string, advocateCode: string) {
  const client = assertSupabase();

  const { data, error: codeErr } = await client
    .from("patient_advocate_codes")
    .select("advocate_email")
    .eq("advocate_code", advocateCode)
    .maybeSingle();

  if (codeErr || !data) throw new Error("Invalid Advocate Code. Please check and try again.");

  const { error } = await client.from("patient_advocate_connections").insert({
    patient_email: patientEmail,
    advocate_email: data.advocate_email,
    status: "Pending",
  });
  if (error) throw error;
}

export async function fetchAdvocatePatientConnections(advocateEmail: string) {
  const client = assertSupabase();
  const { data, error } = await client
    .from("patient_advocate_connections")
    .select("*")
    .ilike("advocate_email", advocateEmail)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []).map((d) => ({
    id: d.id,
    patientEmail: d.patient_email,
    advocateEmail: d.advocate_email,
    status: d.status,
    consentExpiresAt: d.consent_expires_at,
    createdAt: d.created_at,
  }));
}

export async function updateAdvocateConnectionStatus(id: string, status: "Approved" | "Rejected") {
  const client = assertSupabase();
  const updatePayload: Record<string, unknown> = { status };
  if (status === "Approved") {
    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + 6);
    updatePayload.consent_expires_at = expiresAt.toISOString();
  }
  const { error } = await client.from("patient_advocate_connections").update(updatePayload).eq("id", id);
  if (error) throw error;
}

export async function fetchPatientAdvocateConnectionsForPatient(patientEmail: string) {
  const client = assertSupabase();
  const { data, error } = await client
    .from("patient_advocate_connections")
    .select("*")
    .ilike("patient_email", patientEmail)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []).map((d) => ({
    id: d.id,
    advocateEmail: d.advocate_email,
    status: d.status,
    createdAt: d.created_at,
    consentExpiresAt: d.consent_expires_at,
  }));
}

// ============================================================
// CRO & PHARMA COLLABORATION FUNCTIONS
// ============================================================

export async function fetchPharmaDrugs(pharmaEmail?: string) {
  const client = assertSupabase();
  let query = client.from("pharma_drugs").select("*").order("created_at", { ascending: false });
  if (pharmaEmail) {
    query = query.ilike("pharma_email", pharmaEmail);
  }
  const { data, error } = await query;
  if (error) {
    console.error("fetchPharmaDrugs error:", error);
    return [];
  }
  return data || [];
}

export async function createPharmaDrug(payload: { pharmaEmail: string; companyName: string; drugName: string; therapeuticArea: string; phase: string; description: string; }) {
  const client = assertSupabase();
  const { error } = await client.from("pharma_drugs").insert({
    pharma_email: payload.pharmaEmail,
    company_name: payload.companyName,
    drug_name: payload.drugName,
    therapeutic_area: payload.therapeuticArea,
    phase: payload.phase,
    description: payload.description,
  });
  if (error) throw error;
}

export async function fetchCroPharmaCollaborations(userEmail: string, role: "CRO" | "Pharma Company") {
  const client = assertSupabase();
  const column = role === "CRO" ? "cro_email" : "pharma_email";
  
  const { data, error } = await client
    .from("cro_pharma_collaboration_details")
    .select("*")
    .ilike(column, userEmail)
    .order("created_at", { ascending: false });
    
  if (error) {
    console.error("fetchCroPharmaCollaborations error:", error);
    return [];
  }
  return data || [];
}

export async function requestCollaboration(payload: { croEmail: string; pharmaEmail: string; drugId: string; initiatedBy: "CRO" | "Pharma Company"; message: string; }) {
  const client = assertSupabase();
  const { error } = await client.from("cro_pharma_collaborations").insert({
    cro_email: payload.croEmail,
    pharma_email: payload.pharmaEmail,
    drug_id: payload.drugId,
    initiated_by: payload.initiatedBy,
    message: payload.message,
  });
  if (error) throw error;
}

export async function updateCollaborationStatus(id: string, status: "Accepted" | "Rejected") {
  const client = assertSupabase();
  const { error } = await client.from("cro_pharma_collaborations").update({ status }).eq("id", id);
  if (error) throw error;
}
