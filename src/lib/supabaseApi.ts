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
  approval_status?: string;
  proposer_email?: string;
  needs_cro_recruitment?: boolean;
  target_investigator_specialty?: string | null;
  target_investigator_count?: number | string | null;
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
  age?: number;
  diagnosis?: string;
  cancerStage?: string;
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
  trialApprovals: Array<{
    id: string;
    title: string;
    pharmaEmail: string;
    status: string;
    createdAt: string;
    needsCroRecruitment?: boolean;
    targetInvestigatorSpecialty?: string | null;
    targetInvestigatorCount?: number | null;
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
  approvalStatus: row.approval_status ?? "Approved",
  proposerEmail: row.proposer_email,
  needsCroRecruitment: (row as any).needs_cro_recruitment ?? false,
  targetInvestigatorSpecialty: (row as any).target_investigator_specialty ?? undefined,
  targetInvestigatorCount: (row as any).target_investigator_count ?? null,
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
  approval_status: trial.approvalStatus ?? "Approved",
  proposer_email: trial.proposerEmail,
  needs_cro_recruitment: trial.needsCroRecruitment ?? false,
  target_investigator_specialty: trial.targetInvestigatorSpecialty ?? null,
  target_investigator_count: trial.targetInvestigatorCount ?? null,
});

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

export async function fetchNewsItems() {
  const client = await import("./supabase").then((m) => m.supabase);
  if (!client) return [];

  const { data, error } = await client.from("news_items").select("*").order("created_at", { ascending: false });
  if (error) {
    console.error("Unable to fetch news items:", error);
    return [];
  }
  return (data || []).map((item: any) => ({
    ...item,
    tagline: item.tagline || item.excerpt || "",
    description: item.description || item.excerpt || item.summary || "",
    imageUrl: item.image_url || item.image || "",
  }));
}

export type CmsContentPayload = {
  title: string;
  tagline: string;
  description: string;
  imageUrl: string;
  date?: string;
  category?: string;
  eventDate?: string;
  status?: "draft" | "published";
};

export async function fetchConsortiumEvents() {
  const client = await import("./supabase").then((m) => m.supabase);
  if (!client) return [];
  const { data, error } = await client.from("consortium_events").select("*").order("event_date", { ascending: true });
  if (error) {
    console.error("Unable to fetch consortium events:", error);
    return [];
  }
  return data || [];
}

export async function uploadNewsEventImage(file: File) {
  const client = await import("./supabase").then((m) => m.supabase);
  if (!client) throw new Error("Supabase is missing");
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
  if (file.size > 5 * 1024 * 1024) throw new Error("Images must be 5 MB or smaller.");

  const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `content/${crypto.randomUUID()}.${extension}`;
  const { error } = await client.storage.from("news-media").upload(path, file, { upsert: false, contentType: file.type });
  if (error) throw error;
  return client.storage.from("news-media").getPublicUrl(path).data.publicUrl;
}

export async function createCmsNewsItem(payload: CmsContentPayload) {
  const client = assertSupabase();
  const { data, error } = await client.from("news_items").insert({
    id: crypto.randomUUID(),
    title: payload.title,
    tagline: payload.tagline,
    description: payload.description,
    image_url: payload.imageUrl,
    summary: payload.tagline,
    image: payload.imageUrl,
    date: payload.date || new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
    category: payload.category || "Consortium update",
    excerpt: payload.tagline,
    read_time: "2 min read",
    status: payload.status || "published",
  }).select("*").single();
  if (error) throw error;
  return data;
}

export async function updateCmsNewsItem(id: string, payload: CmsContentPayload) {
  const client = assertSupabase();
  const { data, error } = await client.from("news_items").update({
    title: payload.title,
    tagline: payload.tagline,
    description: payload.description,
    image_url: payload.imageUrl,
    summary: payload.tagline,
    image: payload.imageUrl,
    date: payload.date,
    category: payload.category,
    excerpt: payload.tagline,
    status: payload.status || "published",
  }).eq("id", id).select("*").single();
  if (error) throw error;
  return data;
}

export async function deleteCmsNewsItem(id: string) {
  const client = assertSupabase();
  const { error } = await client.from("news_items").delete().eq("id", id);
  if (error) throw error;
}

export async function createConsortiumEvent(payload: CmsContentPayload) {
  const client = assertSupabase();
  const { data, error } = await client.from("consortium_events").insert({
    title: payload.title,
    tagline: payload.tagline,
    description: payload.description,
    image_url: payload.imageUrl,
    event_date: payload.eventDate,
    status: payload.status || "published",
  }).select("*").single();
  if (error) throw error;
  return data;
}

export async function updateConsortiumEvent(id: string, payload: CmsContentPayload) {
  const client = assertSupabase();
  const { data, error } = await client.from("consortium_events").update({
    title: payload.title,
    tagline: payload.tagline,
    description: payload.description,
    image_url: payload.imageUrl,
    event_date: payload.eventDate,
    status: payload.status || "published",
  }).eq("id", id).select("*").single();
  if (error) throw error;
  return data;
}

export async function deleteConsortiumEvent(id: string) {
  const client = assertSupabase();
  const { error } = await client.from("consortium_events").delete().eq("id", id);
  if (error) throw error;
}

export async function applyPatientToTrial(payload: {
  trialId: string;
  trialTitle: string;
  patientName: string;
  patientEmail: string;
  patientPhone?: string;
  doctorName?: string;
  doctorContact?: string;
  applicantType: string;
  applicantEmail: string;
  pharmaEmail: string;
  age: string;
  gender: string;
  cancerType: string;
  cancerStage: string;
  biomarkers: string;
  priorTreatments: string;
  performanceStatus: string;
  summary: string;
  medicalHistoryDoc?: string;
}) {
  const client = assertSupabase();
  const dbPayload = {
    trial_id: payload.trialId,
    trial_title: payload.trialTitle,
    patient_name: payload.patientName,
    patient_email: payload.patientEmail,
    patient_phone: payload.patientPhone || null,
    doctor_name: payload.doctorName || null,
    doctor_contact: payload.doctorContact || null,
    applicant_type: payload.applicantType,
    applicant_email: payload.applicantEmail,
    pharma_email: payload.pharmaEmail,
    age: payload.age,
    gender: payload.gender,
    cancer_type: payload.cancerType,
    cancer_stage: payload.cancerStage,
    biomarkers: payload.biomarkers,
    prior_treatments: payload.priorTreatments,
    performance_status: payload.performanceStatus,
    summary: payload.summary,
    medical_history_doc: payload.medicalHistoryDoc || null,
    status: "Pending Admin Approval"
  };

  const { data, error } = await client.from("trial_applications").insert(dbPayload).select().single();
  if (error) throw error;
  return data;
}

export async function fetchApplicantSubmissions(email: string, _type?: string) {
  const client = assertSupabase();
  const { data, error } = await client
    .from("trial_applications")
    .select("*")
    .eq("applicant_email", email)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data.map(mapDbAppToModel);
}

export async function fetchPharmaApplications(email: string) {
  const client = assertSupabase();
  const cleanEmail = email.trim().toLowerCase();

  // Try secure blinded view first (migration 0005)
  const { data: viewData, error: viewError } = await client
    .from("pharma_trial_applications_view")
    .select("*")
    .ilike("pharma_email", cleanEmail)
    .in("status", ["Pending Pharma Acceptance", "Accepted", "Rejected by Pharma", "Withdrawn"])
    .order("created_at", { ascending: false });

  if (!viewError && viewData) {
    return viewData.map(mapDbAppToModel);
  }

  // Fallback to base table if view not yet created
  const { data, error } = await client
    .from("trial_applications")
    .select("id, trial_id, trial_title, patient_name, patient_email, doctor_name, applicant_email, cancer_type, cancer_stage, status, rejection_reason, created_at")
    .ilike("pharma_email", cleanEmail)
    .in("status", ["Pending Pharma Acceptance", "Accepted", "Rejected by Pharma", "Withdrawn"])
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data.map(mapDbAppToModel);
}

export async function fetchAdminPendingApplications() {
  const client = assertSupabase();
  const { data, error } = await client
    .from("trial_applications")
    .select("*")
    .eq("status", "Pending Admin Approval")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return Promise.all((data || []).map(async (row: any) => {
    const app = mapDbAppToModel(row);
    const doctorEmail = row.doctor_contact || row.applicant_email;
    const [connectionResult, doctorResult, profileResult] = await Promise.all([
      doctorEmail
        ? client.from("patient_doctor_connections").select("status").ilike("patient_email", row.patient_email).ilike("doctor_email", doctorEmail).maybeSingle()
        : Promise.resolve({ data: null }),
      doctorEmail
        ? client.from("doctor_verifications").select("status, doctor_name, hospital_name, nmr_number").ilike("email", doctorEmail).maybeSingle()
        : Promise.resolve({ data: null }),
      client.from("patient_profiles").select("document_path").ilike("email", row.patient_email).maybeSingle(),
    ]);

    const profileDocumentPath = profileResult.data?.document_path;
    const profileDocumentUrl = profileDocumentPath ? await getDocumentUrl(profileDocumentPath) : "";
    return {
      ...app,
      doctorConnectionStatus: connectionResult.data?.status || "Not found",
      doctorVerificationStatus: doctorResult.data?.status || "Not found",
      doctorHospital: doctorResult.data?.hospital_name || "Not provided",
      doctorRegistration: doctorResult.data?.nmr_number || "Not provided",
      patientProfileDocument: profileDocumentUrl || profileDocumentPath || "",
    };
  }));
}

export async function fetchAdminEnrollmentRegistry() {
  const client = assertSupabase();
  const { data, error } = await client
    .from("trial_applications")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data.map(mapDbAppToModel);
}

export async function fetchPatientApplications(email: string) {
  const client = assertSupabase();
  const { data, error } = await client
    .from("trial_applications")
    .select("*")
    .ilike("patient_email", email)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data.map(mapDbAppToModel);
}

export async function updateApplicationStatus(
  id: string,
  status: "Accepted" | "Rejected" | "Withdrawn" | "Pending Admin Approval" | "Pending Pharma Acceptance" | "Rejected by Admin" | "Rejected by Pharma",
  reason?: string,
  reviewer?: { email: string; role: "admin" | "pharma" },
) {
  const client = assertSupabase();
  const updatePayload: any = { status };
  if (reason) updatePayload.rejection_reason = reason;
  if (reviewer?.role === "admin") {
    updatePayload.admin_reviewed_at = new Date().toISOString();
    updatePayload.admin_reviewed_by = reviewer.email;
  }
  if (reviewer?.role === "pharma") {
    updatePayload.pharma_reviewed_at = new Date().toISOString();
    updatePayload.pharma_reviewed_by = reviewer.email;
  }
  
  const { error } = await client.from("trial_applications").update(updatePayload).eq("id", id);
  if (error) throw error;
}

function mapDbAppToModel(dbApp: any): any {
  return {
    id: dbApp.id,
    trialId: dbApp.trial_id,
    trialTitle: dbApp.trial_title,
    patientName: dbApp.patient_name,
    patientEmail: dbApp.patient_email,
    patientPhone: dbApp.patient_phone,
    doctorName: dbApp.doctor_name,
    doctorContact: dbApp.doctor_contact,
    applicantType: dbApp.applicant_type,
    applicantEmail: dbApp.applicant_email,
    pharmaEmail: dbApp.pharma_email,
    age: dbApp.age,
    gender: dbApp.gender,
    cancerType: dbApp.cancer_type,
    cancerStage: dbApp.cancer_stage,
    biomarkers: dbApp.biomarkers,
    priorTreatments: dbApp.prior_treatments,
    performanceStatus: dbApp.performance_status,
    summary: dbApp.summary,
    medicalHistoryDoc: dbApp.medical_history_doc,
    rejectionReason: dbApp.rejection_reason,
    status: dbApp.status,
    createdAt: dbApp.created_at,
  };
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
  const [docRes, pharmRes, croRes, advRes] = await Promise.all([
    client.from("doctor_verifications").update(updatePayload).eq("id", id),
    client.from("pharma_verifications").update(updatePayload).eq("id", id),
    client.from("cro_verifications").update(updatePayload).eq("id", id),
    client.from("patient_advocate_verifications").update(updatePayload).eq("id", id)
  ]);

  if (docRes.error) throw docRes.error;
  if (pharmRes.error) throw pharmRes.error;
  if (croRes.error) throw croRes.error;
  if (advRes.error) throw advRes.error;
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

export async function signUpPatient(payload: PatientRegistrationPayload): Promise<{ userId: string | null; needsEmailVerification: boolean }> {
  const client = assertSupabase();
  const { data, error } = await client.auth.signUp({
    email: payload.email.trim().toLowerCase(),
    password: payload.password || "123456",
    options: {
      emailRedirectTo: `${window.location.origin}/verify-email`,
      data: {
        full_name: payload.name,
        role: "Patient",
      },
    },
  });

  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("rate limit") || message.includes("too many requests")) {
      throw new Error("Supabase has rate-limited email signup requests. Wait a minute and try again, or configure custom SMTP.");
    }

    if (message.includes("already registered") || message.includes("user already exists")) {
      throw new Error("This email is already registered. Please sign in instead of creating a new account.");
    }

    throw error;
  }

  return {
    userId: data.user?.id ?? null,
    needsEmailVerification: Boolean(data.user && !data.session),
  };
}

export async function signUpStakeholder(payload: StakeholderVerificationPayload): Promise<{ userId: string | null; needsEmailVerification: boolean }> {
  const client = assertSupabase();
  const { data, error } = await client.auth.signUp({
    email: payload.email.trim().toLowerCase(),
    password: payload.password || "123456",
    options: {
      emailRedirectTo: `${window.location.origin}/verify-email`,
      data: {
        full_name: payload.doctorName || "Stakeholder",
        role: payload.roleType === "Doctor / Investigator" ? "Doctor" : payload.roleType,
      },
    },
  });

  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("rate limit") || message.includes("too many requests")) {
      throw new Error("Supabase has rate-limited signup requests. Wait a minute and try again, or configure custom SMTP.");
    }

    if (message.includes("already registered") || message.includes("user already exists")) {
      throw new Error("This email is already registered. Use the existing password or reset it in Supabase Auth.");
    }

    throw error;
  }

  return {
    userId: data.user?.id ?? null,
    needsEmailVerification: Boolean(data.user && !data.session),
  };
}

export async function verifySignupOtp(email: string, token: string): Promise<AuthenticatedUser> {
  const client = assertSupabase();
  const cleanEmail = email.trim().toLowerCase();
  const { data, error } = await client.auth.verifyOtp({
    email: cleanEmail,
    token: token.trim(),
    type: "signup",
  });

  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("expired") || message.includes("invalid")) {
      throw new Error("This verification code is invalid or expired. Please check the code or request a new one.");
    }
    throw error;
  }

  const authUser = data.user;
  if (!authUser) {
    throw new Error("Verification completed, but no user session was returned. Please sign in.");
  }

  const rawRole = String(authUser.app_metadata?.role ?? authUser.user_metadata?.role ?? "Patient");
  const normalizedRole = (rawRole === "Investigator" ? "Doctor" : rawRole) as Role;

  return {
    name: String(authUser.user_metadata?.full_name ?? cleanEmail.split("@")[0]),
    email: authUser.email ?? cleanEmail,
    role: normalizedRole,
  };
}

export async function resendVerificationCode(email: string): Promise<void> {
  const client = assertSupabase();
  const { error } = await client.auth.resend({
    type: "signup",
    email: email.trim().toLowerCase(),
    options: {
      emailRedirectTo: `${window.location.origin}/verify-email`,
    },
  });

  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("rate limit") || message.includes("too many requests")) {
      throw new Error("Please wait a moment before requesting another verification code.");
    }
    throw error;
  }
}

const AUTHORIZED_ADMIN_EMAIL = "admin@shaktipeeth.com";

export async function signIn(email: string, password: string, requestedRole: Role): Promise<AuthenticatedUser> {
  const client = assertSupabase();
  const cleanEmail = email.trim().toLowerCase();
  const isAuthorizedAdmin = cleanEmail === AUTHORIZED_ADMIN_EMAIL;
  let authUser: any = null;

  const { data, error } = await client.auth.signInWithPassword({ email: cleanEmail, password });

  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes("email not confirmed")) {
      throw new Error("EMAIL_NOT_CONFIRMED");
    }
    throw error;
  } else {
    authUser = data.user;
  }

  const rawAppRole = String(authUser?.app_metadata?.role ?? "");
  const rawUserRole = String(authUser?.user_metadata?.role ?? "");
  const normalizedAppRole = rawAppRole === "Investigator" ? "Doctor" : rawAppRole;
  const normalizedUserRole = rawUserRole === "Investigator" ? "Doctor" : rawUserRole;
  const role = normalizedAppRole || normalizedUserRole || "Patient";

  if (requestedRole === "Admin") {
    if (!isAuthorizedAdmin || role.toLowerCase() !== "admin") {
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
    name: String(authUser?.user_metadata?.full_name ?? cleanEmail.split("@")[0]?.replace(/[._-]/g, " ") ?? requestedRole),
    email: cleanEmail,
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
  if (!userData?.user) {
    // Graceful fallback for onboarding / pre-auth uploads to use the allowed verifications/ folder
    return uploadAnonymousDocument(file, bucket);
  }
  
  const fileExt = file.name.split('.').pop();
  const fileName = `${userData.user.id}/${Math.random().toString(36).substring(2)}.${fileExt}`;
  
  const { data, error } = await client.storage.from(bucket).upload(fileName, file);
  if (error) throw error;
  
  return data.path;
}

export async function uploadAnonymousDocument(file: File, bucket = 'documents') {
  const client = assertSupabase();
  const fileExt = file.name.split('.').pop();
  const fileName = `verifications/${Math.random().toString(36).substring(2)}.${fileExt}`;
  
  const { data, error } = await client.storage.from(bucket).upload(fileName, file);
  
  // If storage upload fails (likely due to RLS blocking anonymous uploads), 
  // gracefully fallback to Base64 encoding which gets saved in Postgres instead.
  if (error) {
    console.warn("Storage bucket upload failed, falling back to database encoding:", error.message);
    return new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.readAsDataURL(file);
    });
  }
  
  return data.path;
}

export function extractStoragePath(pathOrUrl: string, bucket = 'documents'): string {
  if (!pathOrUrl) return '';
  const bucketMarker = `/${bucket}/`;
  const idx = pathOrUrl.indexOf(bucketMarker);
  if (idx !== -1) {
    let clean = pathOrUrl.substring(idx + bucketMarker.length);
    const qIdx = clean.indexOf('?');
    if (qIdx !== -1) clean = clean.substring(0, qIdx);
    return clean;
  }
  return pathOrUrl;
}

export async function getDocumentUrl(pathOrUrl: string, bucket = 'documents'): Promise<string | null> {
  try {
    if (!pathOrUrl) return null;
    if (pathOrUrl.startsWith("data:")) return pathOrUrl;
    const client = assertSupabase();
    const cleanPath = extractStoragePath(pathOrUrl, bucket);

    // If it's an external web URL (not in Supabase storage), return as-is
    if ((cleanPath.startsWith("http://") || cleanPath.startsWith("https://")) && !cleanPath.includes(bucket)) {
      return cleanPath;
    }

    const { data: signedData, error: signedErr } = await client.storage.from(bucket).createSignedUrl(cleanPath, 3600);
    if (!signedErr && signedData?.signedUrl) {
      return signedData.signedUrl;
    }
    const { data: pubData } = client.storage.from(bucket).getPublicUrl(cleanPath);
    if (pubData?.publicUrl) {
      return pubData.publicUrl;
    }
    return pathOrUrl;
  } catch (e) {
    console.warn("Could not get storage URL:", e);
    return pathOrUrl;
  }
}

export async function downloadDocumentBlob(pathOrUrl: string, bucket = 'documents'): Promise<Blob | null> {
  try {
    if (!pathOrUrl) return null;
    if (pathOrUrl.startsWith("data:")) {
      const res = await fetch(pathOrUrl);
      return await res.blob();
    }
    const client = assertSupabase();
    const cleanPath = extractStoragePath(pathOrUrl, bucket);
    const { data, error } = await client.storage.from(bucket).download(cleanPath);
    if (!error && data) return data;

    // Fallback: try signed URL or direct fetch
    const signedUrl = await getDocumentUrl(cleanPath, bucket);
    if (signedUrl) {
      const res = await fetch(signedUrl);
      if (res.ok) return await res.blob();
    }
    return null;
  } catch (e) {
    console.warn("Could not download storage blob:", e);
    return null;
  }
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
  name?: string;
  email?: string;
  dateOfBirth?: string;
  gender?: string;
  contactNumber?: string;
  state?: string;
  city?: string;
  bloodGroup: string;
  allergies: string;
  currentMedications: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactRelation: string;
  diagnosis?: string;
  cancerStage?: string;
  documentPath?: string;
  extractedInfo?: string;
};

export async function fetchPatientProfile() {
  const client = assertSupabase();
  const { data: userData } = await client.auth.getUser();
  if (!userData.user) return null;

  const { data, error } = await client.from("patient_profiles").select("*").eq("user_id", userData.user.id).maybeSingle();
  if (error) throw error;

  const userEmail = userData.user.email || "";
  let reg: any = null;
  if (userEmail) {
    const { data: regData } = await client.from("patient_registrations").select("*").ilike("email", userEmail).maybeSingle();
    reg = regData;
  }

  if (!data && !reg) return null;

  return {
    name: data?.full_name || reg?.name || "",
    email: data?.email || reg?.email || userEmail,
    dateOfBirth: data?.date_of_birth || reg?.date_of_birth || "",
    gender: data?.gender || reg?.gender || "",
    contact: data?.contact_number || reg?.contact || "",
    state: data?.state || reg?.state || "",
    city: data?.city || reg?.city || "",
    bloodGroup: data?.blood_group || reg?.blood_group || "",
    allergies: data?.allergies || "",
    currentMedications: data?.current_medications || "",
    emergencyContactName: data?.emergency_contact_name || "",
    emergencyContact: data?.emergency_contact_phone || "",
    emergencyContactRelation: data?.emergency_contact_relation || "",
    diagnosis: data?.diagnosis || reg?.diagnosis || "",
    cancerStage: data?.cancer_stage || "",
    documentPath: data?.document_path || "",
    extractedInfo: data?.extracted_info || "",
  };
}

export async function savePatientProfile(profile: PatientProfileTableData) {
  const client = assertSupabase();
  const { data: userData } = await client.auth.getUser();
  if (!userData.user) throw new Error("Must be logged in to save profile");
  
  const userEmail = profile.email || userData.user.email || "";
  const fullName = profile.name || userData.user.user_metadata?.full_name || (userEmail ? userEmail.split("@")[0] : "Patient");

  const payload: any = {
    user_id: userData.user.id,
    email: userEmail,
    full_name: fullName,
    blood_group: profile.bloodGroup,
    allergies: profile.allergies,
    current_medications: profile.currentMedications,
    emergency_contact_name: profile.emergencyContactName,
    emergency_contact_phone: profile.emergencyContactPhone,
    emergency_contact_relation: profile.emergencyContactRelation,
    diagnosis: profile.diagnosis,
    updated_at: new Date().toISOString()
  };

  // Only include these fields if they have a real value — otherwise Supabase UPSERT
  // would overwrite existing saved data with null on every login sync.
  if (profile.cancerStage !== undefined && profile.cancerStage !== "") payload.cancer_stage = profile.cancerStage;
  if (profile.documentPath !== undefined && profile.documentPath !== "") payload.document_path = profile.documentPath;
  if (profile.extractedInfo !== undefined && profile.extractedInfo !== "") payload.extracted_info = profile.extractedInfo;

  if (profile.dateOfBirth) payload.date_of_birth = profile.dateOfBirth;
  if (profile.gender) payload.gender = profile.gender;
  if (profile.contactNumber) payload.contact_number = profile.contactNumber;
  if (profile.state) payload.state = profile.state;
  if (profile.city) payload.city = profile.city;
  
  const { error } = await client.from("patient_profiles").upsert(payload, { onConflict: 'user_id' });
  if (error) {
    console.error("UPSERT ERROR:", error);
    throw new Error(error.message);
  }

  // Also sync to patient_registrations if a registration record exists or create/update it
  try {
    const regPayload: any = {
      name: fullName,
      email: userEmail,
      diagnosis: profile.diagnosis,
      blood_group: profile.bloodGroup
    };
    if (profile.dateOfBirth) regPayload.date_of_birth = profile.dateOfBirth;
    if (profile.gender) regPayload.gender = profile.gender;
    if (profile.contactNumber) regPayload.contact = profile.contactNumber;
    if (profile.state) regPayload.state = profile.state;
    if (profile.city) regPayload.city = profile.city;

    if (userEmail) {
      await client.from("patient_registrations").update(regPayload).ilike("email", userEmail);
    }
  } catch (e) {
    console.warn("Could not sync to patient_registrations:", e);
  }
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

  const rawAppRole = String(data.user.app_metadata?.role ?? "");
  const rawUserRole = String(data.user.user_metadata?.role ?? "");
  const appRole = rawAppRole === "Investigator" ? "Doctor" : rawAppRole;
  const userRole = rawUserRole === "Investigator" ? "Doctor" : rawUserRole;
  const validRoles = ["Patient", "Doctor", "Patient Advocate", "CRO", "Pharma Company", "Admin"];
  const role: Role = appRole.toLowerCase() === "admin" || userRole.toLowerCase() === "admin" 
    ? "Admin" 
    : validRoles.includes(userRole) 
      ? (userRole as Role) 
      : "Patient";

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
  const { data: userData } = await client.auth.getUser();
  if (!userData.user?.email) return [];
  const userEmail = userData.user.email;

  const { data, error } = await client
    .from("trial_applications")
    .select("id, trial_id, trial_title, status, created_at")
    .eq("applicant_email", userEmail)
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
  const { error } = await client.from("contact_messages").insert({
    name: payload.name,
    email: payload.email,
    subject: `Event Registration: ${payload.event || 'Consortium Event'}`,
    message: `Event Registration for ${payload.event || 'Event'} - Organization: ${payload.organization || 'N/A'}`
  });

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
    { data: doctorVerifications },
    { data: pharmaVerifications },
    { data: croVerifications },
    { data: advocateVerifications },
    { data: pendingTrials }
  ] = await Promise.all([
    client.from("patient_registrations").select("id, name, email, created_at").order("created_at", { ascending: false }).limit(20),
    client.from("membership_applications").select("id, name, email, membership_type, status").order("created_at", { ascending: false }).limit(20),
    client.from("trial_applications").select("id, trial_title, patient_email, status").order("created_at", { ascending: false }).limit(20),
    client.from("stakeholder_trial_proposals").select("id, organization, trial_title, email, status").order("created_at", { ascending: false }).limit(20),
    client.from("contact_messages").select("id, name, email, query_type").order("created_at", { ascending: false }).limit(20),
    client.from("doctor_verifications").select("id, doctor_name, hospital_name, email, phone, city, state, specialization, nmr_number, status, rejection_reason, verification_link, verification_document").order("created_at", { ascending: false }).limit(10),
    client.from("pharma_verifications").select("id, contact_name, company_name, email, phone, city, state, specialization, manufacturing_license, status, rejection_reason, verification_link, verification_document").order("created_at", { ascending: false }).limit(10),
    client.from("cro_verifications").select("id, contact_name, company_name, email, phone, city, state, specialization, cro_registration_id, status, rejection_reason, verification_link, verification_document").order("created_at", { ascending: false }).limit(10),
    client.from("patient_advocate_verifications").select("id, advocate_name, organization, email, phone, city, state, specialization, certification_id, org_affiliation, status, rejection_reason, verification_link, verification_document").order("created_at", { ascending: false }).limit(10),
    client.from("trials").select("id, title, proposer_email, approval_status, created_at, needs_cro_recruitment, target_investigator_specialty, target_investigator_count").eq("approval_status", "Pending").order("created_at", { ascending: false }).limit(20)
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
      rejectionReason: v.rejection_reason,
      documentReference: v.verification_link || v.verification_document || undefined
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
      rejectionReason: v.rejection_reason,
      documentReference: v.verification_link || v.verification_document || undefined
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
      rejectionReason: v.rejection_reason,
      documentReference: v.verification_link || v.verification_document || undefined
    })),
    ...(advocateVerifications || []).map(v => ({
      id: v.id,
      roleType: "Patient Advocate",
      fullName: v.advocate_name,
      organization: v.organization,
      email: v.email,
      phone: v.phone,
      city: v.city,
      state: v.state,
      specialization: v.specialization,
      verificationId: v.certification_id,
      status: v.status,
      rejectionReason: v.rejection_reason,
      documentReference: v.verification_link || v.verification_document || undefined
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
    trialApprovals: (pendingTrials || []).map((t) => ({
      id: t.id,
      title: t.title,
      pharmaEmail: t.proposer_email,
      status: t.approval_status,
      createdAt: t.created_at,
      needsCroRecruitment: t.needs_cro_recruitment,
      targetInvestigatorSpecialty: t.target_investigator_specialty,
      targetInvestigatorCount: t.target_investigator_count,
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
    events: [],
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
  try {
    const { data, error } = await client.from("patient_doctor_connections").select("*").ilike("doctor_email", doctorEmail).order("created_at", { ascending: false });
    if (error) return [];
    return (data || []).map(d => ({
      id: d.id,
      patientId: d.patient_id,
      patientEmail: d.patient_email,
      doctorEmail: d.doctor_email,
      status: d.status,
      consentExpiresAt: d.consent_expires_at,
      createdAt: d.created_at
    }));
  } catch (err) {
    return [];
  }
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
  try {
    const { data, error } = await client.from("patient_doctor_connections").select("*").ilike("patient_email", patientEmail).order("created_at", { ascending: false });
    if (error) {
      console.warn("fetchPatientDoctorConnectionsForPatient warning:", error.message);
      return [];
    }
    // Enrich with doctor details from doctor_verifications
    const enrichedData = await Promise.all((data || []).map(async (d) => {
      let doctorName = d.doctor_email;
      let organization = "";
      try {
        const { data: doc } = await client
          .from("doctor_verifications")
          .select("doctor_name, hospital_name")
          .ilike("email", d.doctor_email)
          .maybeSingle();
        if (doc) {
          doctorName = doc.doctor_name || doctorName;
          organization = doc.hospital_name || organization;
        } else {
          const { data: sv } = await client
            .from("stakeholder_verifications")
            .select("full_name, organization")
            .ilike("email", d.doctor_email)
            .maybeSingle();
          if (sv) {
            doctorName = sv.full_name || doctorName;
            organization = sv.organization || organization;
          }
        }
      } catch (e) {
        // Fallback to email if verification lookup fails
      }
      return {
        id: d.id,
        doctorEmail: d.doctor_email,
        doctorName,
        organization,
        status: d.status,
        createdAt: d.created_at,
        consentExpiresAt: d.consent_expires_at
      };
    }));
    return enrichedData;
  } catch (err) {
    console.warn("fetchPatientDoctorConnectionsForPatient error:", err);
    return [];
  }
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
  const cleanCode = doctorCode.trim().toUpperCase();
  const cleanPatientEmail = patientEmail.trim();

  let targetDoctorEmail = "";

  // 1. Try secure RPC lookup first
  const { data: rpcData, error: rpcErr } = await client.rpc("lookup_doctor_code", { p_code: cleanCode });
  if (!rpcErr && Array.isArray(rpcData) && rpcData.length > 0 && rpcData[0]?.doctor_email) {
    targetDoctorEmail = rpcData[0].doctor_email;
  } else {
    // 2. Fallback to direct query if migration 0005 is pending
    const { data, error: codeErr } = await client
      .from("doctor_codes")
      .select("doctor_email")
      .ilike("doctor_code", cleanCode)
      .maybeSingle();

    if (codeErr || !data) throw new Error("Invalid Doctor Code. Please check and try again.");
    targetDoctorEmail = data.doctor_email;
  }

  const { data: existing } = await client
    .from("patient_doctor_connections")
    .select("id")
    .ilike("patient_email", cleanPatientEmail)
    .ilike("doctor_email", targetDoctorEmail)
    .maybeSingle();

  if (existing) {
    throw new Error("Connection request already exists with this Doctor.");
  }

  const { error } = await client.from("patient_doctor_connections").insert({
    patient_email: cleanPatientEmail,
    doctor_email: targetDoctorEmail,
    status: "Pending"
  });
  if (error) throw error;
}

function pickValidValue(...values: any[]): string | null {
  for (const val of values) {
    if (
      val !== null &&
      val !== undefined &&
      typeof val === "string" &&
      val.trim() !== "" &&
      val.trim().toLowerCase() !== "not specified" &&
      val.trim().toLowerCase() !== "not provided" &&
      val.trim().toLowerCase() !== "unknown" &&
      val.trim().toLowerCase() !== "not added yet"
    ) {
      return val.trim();
    }
  }
  return null;
}

export async function fetchDoctorPatients(doctorEmail: string) {
  const client = assertSupabase();
  let conns: any[] = [];
  try {
    const { data, error: connsErr } = await client
      .from("patient_doctor_connections")
      .select("*")
      .ilike("doctor_email", doctorEmail)
      .eq("status", "Approved")
      .order("created_at", { ascending: false });
    if (connsErr) return [];
    conns = data || [];
  } catch (e) {
    return [];
  }
  
  if (!conns || conns.length === 0) return [];
  
  // Try to fetch registrations and profiles to enrich patient info
  let registrations: any[] = [];
  let profiles: any[] = [];
  try {
    const patientEmails = conns.map((c: any) => c.patient_email).filter(Boolean);
    if (patientEmails.length > 0) {
      const [regRes] = await Promise.all([
        client.from("patient_registrations").select("*").in("email", patientEmails)
      ]);
      registrations = regRes.data || [];
      
      const userIds = registrations.map((r: any) => r.user_id).filter(Boolean);
      
      // Fetch by BOTH email (if user_id was null in registrations) AND user_id (if email was null in profiles)
      // Supabase PostgREST allows chaining .or() but using two separate queries and merging is safer and simpler for arrays.
      const [profByEmailRes, profByIdRes] = await Promise.all([
        client.from("patient_profiles").select("*").in("email", patientEmails),
        userIds.length > 0 ? client.from("patient_profiles").select("*").in("user_id", userIds) : Promise.resolve({ data: [] })
      ]);
      
      const combinedProfiles = [...(profByEmailRes.data || []), ...(profByIdRes.data || [])];
      // Deduplicate by ID
      profiles = Array.from(new Map(combinedProfiles.map(p => [p.id, p])).values());
    }
  } catch (e) {
    console.warn("Could not fetch patient info:", e);
  }
  
  return conns.map((conn: any) => {
    const cleanEmail = (conn.patient_email || "").trim().toLowerCase();

    const matchedReg = registrations.find(
      (r: any) => r.email && r.email.trim().toLowerCase() === cleanEmail
    );
    const matchedProf = profiles.find(
      (p: any) => 
        (p.email && p.email.trim().toLowerCase() === cleanEmail) ||
        (matchedReg && p.user_id && p.user_id === matchedReg.user_id) ||
        (p.id && matchedReg && p.user_id === matchedReg.user_id) // Fallback just in case
    );

    // Local storage fallback for client-side demo data / local state
    let localProfile: any = null;
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        const rawLocal = localStorage.getItem(`shaktipeeth-patient-profile:${cleanEmail}`);
        if (rawLocal) localProfile = JSON.parse(rawLocal);
      }
    } catch (e) {}
    
    const email = conn.patient_email || matchedProf?.email || matchedReg?.email || localProfile?.email;
    const name = pickValidValue(matchedProf?.full_name, matchedReg?.name, localProfile?.name) || (email ? email.split("@")[0] : "Patient");
    const diagnosis = pickValidValue(matchedProf?.diagnosis, matchedReg?.diagnosis, localProfile?.diagnosis) || "Not specified";
    const gender = pickValidValue(matchedProf?.gender, matchedReg?.gender, localProfile?.gender) || "Not specified";
    const dateOfBirth = pickValidValue(matchedProf?.date_of_birth, matchedReg?.date_of_birth, localProfile?.dateOfBirth);
    const bloodGroup = pickValidValue(matchedProf?.blood_group, matchedReg?.blood_group, localProfile?.bloodGroup);
    const cancerStage = pickValidValue(matchedReg?.cancer_stage, matchedProf?.cancer_stage, localProfile?.cancerStage);
    const dateDiagnosed = pickValidValue(matchedReg?.date_diagnosed, matchedProf?.date_diagnosed, localProfile?.dateDiagnosed);

    return {
      id: matchedReg?.id || matchedProf?.id || conn.id,
      name,
      email,
      diagnosis,
      gender,
      dateOfBirth,
      bloodGroup,
      cancerStage,
      dateDiagnosed,
      createdAt: matchedReg?.created_at
        ? new Date(matchedReg.created_at).toLocaleDateString()
        : conn.created_at
        ? new Date(conn.created_at).toLocaleDateString()
        : new Date().toLocaleDateString(),
      connectionId: conn.id,
      consentExpiresAt: conn.consent_expires_at
    };
  });
}

export async function updatePatientMedicalDetails(patientEmail: string, details: {
  bloodGroup?: string;
  diagnosis?: string;
  cancerStage?: string;
  gender?: string;
  dateOfBirth?: string;
  allergies?: string;
  currentMedications?: string;
}) {
  const client = assertSupabase();
  const cleanEmail = patientEmail.trim().toLowerCase();

  // 1. Update patient_registrations if record exists
  const regPayload: any = {};
  if (details.gender !== undefined) regPayload.gender = details.gender;
  if (details.dateOfBirth !== undefined) regPayload.date_of_birth = details.dateOfBirth;

  if (Object.keys(regPayload).length > 0) {
    try {
      await client.from("patient_registrations")
        .update(regPayload)
        .ilike("email", cleanEmail);
    } catch (e) {
      console.warn("Could not update patient_registrations:", e);
    }
  }

  // 2. Update patient_profiles if record exists
  try {
    const profPayload: any = { updated_at: new Date().toISOString() };
    if (details.bloodGroup !== undefined) profPayload.blood_group = details.bloodGroup;
    if (details.diagnosis !== undefined) profPayload.diagnosis = details.diagnosis;
    if (details.allergies !== undefined) profPayload.allergies = details.allergies;
    if (details.currentMedications !== undefined) profPayload.current_medications = details.currentMedications;
    if (details.cancerStage !== undefined) profPayload.cancer_stage = details.cancerStage;
    if (details.gender !== undefined) profPayload.gender = details.gender;
    if (details.dateOfBirth !== undefined) profPayload.date_of_birth = details.dateOfBirth;

    const { data: reg } = await client.from("patient_registrations").select("user_id").ilike("email", cleanEmail).maybeSingle();
    if (reg?.user_id) {
      profPayload.user_id = reg.user_id;
      await client.from("patient_profiles").upsert(profPayload, { onConflict: "user_id" });
    }
  } catch (e) {
    console.warn("Could not update patient_profiles:", e);
  }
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
  try {
    const { data, error } = await client.from("patient_consents").select("*, trials(title)").ilike("patient_email", patientEmail).order("consent_requested_at", { ascending: false });
    if (error) {
      console.warn("fetchPatientConsentRequests warning:", error.message);
      return [];
    }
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
  } catch (err) {
    console.warn("fetchPatientConsentRequests error:", err);
    return [];
  }
}

export async function fetchDoctorConsentRequests(doctorEmail: string) {
  const client = assertSupabase();
  try {
    const { data, error } = await client.from("patient_consents").select("*, trials(title)").ilike("doctor_email", doctorEmail).order("consent_requested_at", { ascending: false });
    if (error) return [];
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
  } catch (err) {
    return [];
  }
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
  try {
    const { data, error } = await client.from("trial_applications").select("*").in("patient_email", patientEmails).in("status", ["Accepted", "Enrolled"]);
    if (error) return [];
    return (data || []).map((d: any) => ({
      id: d.id,
      patientEmail: d.patient_email,
      trialId: d.trial_id,
      trialTitle: d.trial_title,
      status: d.status,
      submittedAt: d.submitted_at
    }));
  } catch (err) {
    return [];
  }
}

export async function fetchPatientActiveTreatments(patientEmail: string) {
  const client = assertSupabase();
  const { data, error } = await client
    .from("trial_applications")
    .select("id, trial_id, trial_title, doctor_name, doctor_contact, cancer_type, cancer_stage, status, created_at, pharma_reviewed_at")
    .ilike("patient_email", patientEmail)
    .in("status", ["Accepted", "Enrolled"])
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []).map((item: any) => ({
    id: item.id,
    trialId: item.trial_id,
    trialTitle: item.trial_title,
    doctorName: item.doctor_name,
    doctorContact: item.doctor_contact,
    cancerType: item.cancer_type,
    cancerStage: item.cancer_stage,
    status: item.status,
    startedAt: item.pharma_reviewed_at || item.created_at,
  }));
}

export async function submitTreatmentLog(payload: any) {
  const client = assertSupabase();
  try {
    // Attempt to insert into treatment_logs if the table exists
    const { error } = await client.from("treatment_logs").insert(payload);
    if (error) {
       console.warn("Could not save to treatment_logs (table may not exist):", error.message);
    }
  } catch (err) {
    console.warn("treatment_logs fallback triggered.", err);
  }
}

export async function fetchPatientMedicalDocuments(patientEmail: string) {
  const client = assertSupabase();
  const cleanEmail = patientEmail.trim().toLowerCase();

  // 1. Fetch from patient_profiles for legacy/primary document (document_path)
  let profData: any = null;
  const { data: regData } = await client.from("patient_registrations").select("user_id").ilike("email", cleanEmail).maybeSingle();
  
  if (regData?.user_id) {
    const { data: p1 } = await client.from("patient_profiles").select("document_path, extracted_info, updated_at").eq("user_id", regData.user_id).maybeSingle();
    profData = p1;
  }
  if (!profData) {
    const { data: p2 } = await client.from("patient_profiles").select("document_path, extracted_info, updated_at").ilike("email", cleanEmail).maybeSingle();
    profData = p2;
  }
  // 2. Try to fetch from medical_documents (if table exists/is used)
  let additionalDocs: any[] = [];
  try {
    const { data: medDocs } = await client.from("medical_documents").select("*").ilike("patient_email", cleanEmail);
    if (medDocs) additionalDocs = medDocs;
  } catch (e) {}

  const results: any[] = [];

  // Helper: get a signed URL for a storage path or URL
  async function toSignedUrl(storagePath: string): Promise<string> {
    if (!storagePath) return "";
    if (storagePath.startsWith("blob:") || storagePath.startsWith("data:")) return storagePath;
    const url = await getDocumentUrl(storagePath);
    return url || storagePath;
  }

  // Add main profile document if exists
  if (profData && profData.document_path) {
    const fileName = profData.document_path.split('/').pop() || "Medical Record";
    const signedUrl = await toSignedUrl(profData.document_path);
    results.push({
      id: "profile_doc_" + Date.now(),
      documentType: fileName,
      documentUrl: signedUrl || profData.document_path,
      storagePath: profData.document_path,
      uploadedAt: profData.updated_at ? new Date(profData.updated_at).toLocaleDateString() : new Date().toLocaleDateString(),
      extractedInfo: profData.extracted_info
    });
  }

  // Add additional documents
  for (const doc of additionalDocs) {
    const signedUrl = await toSignedUrl(doc.document_url || "");
    results.push({
      id: doc.id,
      documentType: doc.document_type || "Document",
      documentUrl: signedUrl || doc.document_url,
      storagePath: doc.document_url,
      uploadedAt: doc.uploaded_at ? new Date(doc.uploaded_at).toLocaleDateString() : new Date().toLocaleDateString()
    });
  }

  // Also check local storage fallback
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const rawLocal = localStorage.getItem(`shaktipeeth-patient-profile:${cleanEmail}`);
      if (rawLocal) {
        const localProfile = JSON.parse(rawLocal);
        if (localProfile.documentPath && !results.find(r => r.storagePath === localProfile.documentPath)) {
          const fileName = localProfile.documentPath.split('/').pop() || "Local Medical Record";
          const signedUrl = await toSignedUrl(localProfile.documentPath);
          results.push({
            id: "local_doc_" + Date.now() + Math.random(),
            documentType: fileName,
            documentUrl: signedUrl || localProfile.documentPath,
            storagePath: localProfile.documentPath,
            uploadedAt: new Date().toLocaleDateString(),
            extractedInfo: localProfile.extractedInfo
          });
        }
      }
    }
  } catch (e) {}

  return results;
}

// ============================================================
// PATIENT ADVOCATE - Code & Connection Functions
// Mirrors the doctor_codes / patient_doctor_connections pattern
// ============================================================

export async function signUpAdvocate(payload: AdvocateVerificationPayload): Promise<{ userId: string | null; needsEmailVerification: boolean }> {
  const client = assertSupabase();
  const { data, error } = await client.auth.signUp({
    email: payload.email.trim().toLowerCase(),
    password: payload.password || "123456",
    options: {
      emailRedirectTo: `${window.location.origin}/verify-email`,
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

  return {
    userId: data.user?.id ?? null,
    needsEmailVerification: Boolean(data.user && !data.session),
  };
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

export async function logAuditEvent(eventType: string, actorEmail: string, targetEmail: string, details: Record<string, any> = {}) {
  try {
    const client = assertSupabase();
    await client.from("audit_logs").insert({
      event_type: eventType,
      actor_email: actorEmail,
      target_email: targetEmail,
      details: details,
    });
  } catch (err) {
    console.warn("Failed to log audit event:", err);
  }
}

export async function inviteAdvocateByCode(patientEmail: string, advocateCode: string) {
  const client = assertSupabase();
  const cleanCode = advocateCode.trim().toUpperCase();
  const cleanPatientEmail = patientEmail.trim();

  let targetAdvocateEmail = "";

  // 1. Try secure RPC lookup first
  const { data: rpcData, error: rpcErr } = await client.rpc("lookup_advocate_code", { p_code: cleanCode });
  if (!rpcErr && Array.isArray(rpcData) && rpcData.length > 0 && rpcData[0]?.advocate_email) {
    targetAdvocateEmail = rpcData[0].advocate_email;
  } else {
    // 2. Fallback to direct query if migration 0005 is pending
    const { data, error: codeErr } = await client
      .from("patient_advocate_codes")
      .select("advocate_email")
      .ilike("advocate_code", cleanCode)
      .maybeSingle();

    if (codeErr || !data) throw new Error("Invalid Advocate Code. Please check and try again.");
    targetAdvocateEmail = data.advocate_email;
  }

  const { data: existing } = await client
    .from("patient_advocate_connections")
    .select("id")
    .ilike("patient_email", cleanPatientEmail)
    .ilike("advocate_email", targetAdvocateEmail)
    .maybeSingle();

  if (existing) {
    throw new Error("Connection request already exists with this Patient Advocate.");
  }

  const { error } = await client.from("patient_advocate_connections").insert({
    patient_email: cleanPatientEmail,
    advocate_email: targetAdvocateEmail,
    status: "Pending",
  });
  if (error) throw error;
  
  await logAuditEvent("PA_CONNECTION_REQUEST", cleanPatientEmail, targetAdvocateEmail, { status: "Pending" });
}

export async function fetchAdvocatePatientConnections(advocateEmail: string) {
  const client = assertSupabase();
  try {
    const { data, error } = await client
      .from("patient_advocate_connections")
      .select("*")
      .ilike("advocate_email", advocateEmail.trim())
      .order("created_at", { ascending: false });
    if (error) {
      console.warn("fetchAdvocatePatientConnections warning:", error.message);
      return [];
    }

    // Enrich with patient info (conditionally exposed)
    const connections = data || [];
    let registrations: any[] = [];
    let profiles: any[] = [];
    try {
      const patientEmails = connections.map(c => c.patient_email).filter(Boolean);
      if (patientEmails.length > 0) {
        const [regRes] = await Promise.all([
          client.from("patient_registrations").select("user_id, email, city, name, contact").in("email", patientEmails)
        ]);
        registrations = regRes.data || [];
        
        const userIds = registrations.map((r: any) => r.user_id).filter(Boolean);
        
        const [profByEmailRes, profByIdRes] = await Promise.all([
          client.from("patient_profiles").select("user_id, email, cancer_stage, diagnosis, full_name").in("email", patientEmails),
          userIds.length > 0 ? client.from("patient_profiles").select("user_id, email, cancer_stage, diagnosis, full_name").in("user_id", userIds) : Promise.resolve({ data: [] })
        ]);
        
        const combinedProfiles = [...(profByEmailRes.data || []), ...(profByIdRes.data || [])];
        profiles = Array.from(new Map(combinedProfiles.map(p => [p.email || p.user_id, p])).values());
      }
    } catch (e) {}

    return Promise.all(connections.map(async (d) => {
      const cleanEmail = (d.patient_email || "").trim().toLowerCase();
      const reg = registrations.find((r: any) => r.email?.trim().toLowerCase() === cleanEmail);
      const prof = profiles.find((p: any) => 
        (p.email && p.email.trim().toLowerCase() === cleanEmail) || 
        (reg && p.user_id === reg.user_id)
      );

      const isAccepted = d.status === "Accepted" || d.status === "Approved";
      
      let localProfile: any = null;
      try {
        if (typeof window !== "undefined" && window.localStorage) {
          const rawLocal = localStorage.getItem(`shaktipeeth-patient-profile:${cleanEmail}`);
          if (rawLocal) localProfile = JSON.parse(rawLocal);
        }
      } catch (e) {}

      // Exposed patient details for connection requests
      const patientName = pickValidValue(prof?.full_name, reg?.name) || (cleanEmail ? cleanEmail.split("@")[0] : "Patient");
      const diagnosis = pickValidValue(prof?.diagnosis, reg?.diagnosis, localProfile?.diagnosis) || "Not specified";
      const cancerStage = pickValidValue(reg?.cancer_stage, prof?.cancer_stage, localProfile?.cancerStage) || "Not specified";
      const city = reg?.city || prof?.city || localProfile?.city || "";

      // Contact details: available upon acceptance
      const patientContact = isAccepted ? (pickValidValue(reg?.contact) || "Not specified") : "Available upon acceptance";

      if (isAccepted) {
        // Log that PA accessed PII data
        await logAuditEvent("PA_DATA_ACCESS", advocateEmail.trim(), cleanEmail, { connectionId: d.id });
      }

      return {
        id: d.id,
        patientEmail: d.patient_email,   // kept for internal use (linking recommendations)
        advocateEmail: d.advocate_email,
        status: d.status,
        consentExpiresAt: d.consent_expires_at,
        createdAt: d.created_at,
        
        patientName,
        patientContact,
        diagnosis,
        cancerStage,
        city,
      };
    }));
  } catch (err) {
    console.warn("fetchAdvocatePatientConnections error:", err);
    return [];
  }
}

export async function updateAdvocateConnectionStatus(id: string, status: "Accepted" | "Rejected" | "Disconnected") {
  const client = assertSupabase();
  const updatePayload: Record<string, unknown> = { status };
  if (status === "Accepted") {
    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + 6);
    updatePayload.consent_expires_at = expiresAt.toISOString();
  }
  const { data, error } = await client.from("patient_advocate_connections").update(updatePayload).eq("id", id).select().single();
  if (error) throw error;
  
  if (data) {
    const eventType = status === "Accepted" ? "PA_CONNECTION_ACCEPTED" : status === "Disconnected" ? "PA_CONNECTION_DISCONNECTED" : "PA_CONNECTION_REJECTED";
    await logAuditEvent(eventType, data.advocate_email, data.patient_email, { connectionId: id, status });
  }
}

export async function disconnectAdvocateConnection(id: string, patientEmail: string) {
  const client = assertSupabase();
  const { data, error } = await client.from("patient_advocate_connections").update({ status: "Disconnected" }).eq("id", id).ilike("patient_email", patientEmail).select().single();
  if (error) throw error;
  
  if (data) {
    await logAuditEvent("PA_CONNECTION_DISCONNECTED", patientEmail, data.advocate_email, { connectionId: id, status: "Disconnected" });
  }
}

// ============================================================
// ADVOCATE → PATIENT DOCTOR RECOMMENDATIONS
// ============================================================

/** PA sends a doctor recommendation to a patient */
export async function sendDoctorRecommendation(payload: {
  advocateEmail: string;
  patientEmail: string;
  doctorCode: string;
  doctorName?: string;
  message?: string;
}) {
  const client = assertSupabase();
  const cleanCode = payload.doctorCode.trim().toUpperCase();

  let targetDoctorEmail = "";
  let doctorName = payload.doctorName || "";

  // 1. Try secure RPC lookup first
  const { data: rpcData, error: rpcErr } = await client.rpc("lookup_doctor_code", { p_code: cleanCode });
  if (!rpcErr && Array.isArray(rpcData) && rpcData.length > 0 && rpcData[0]?.doctor_email) {
    targetDoctorEmail = rpcData[0].doctor_email;
    if (!doctorName) doctorName = rpcData[0].doctor_name;
  } else {
    // 2. Fallback to direct query if migration 0005 is pending
    const { data: docData, error: codeErr } = await client
      .from("doctor_codes")
      .select("doctor_email")
      .ilike("doctor_code", cleanCode)
      .maybeSingle();
    if (codeErr || !docData) throw new Error("Invalid Doctor Code. Please check and try again.");
    targetDoctorEmail = docData.doctor_email;

    if (!doctorName) {
      try {
        const { data: doc } = await client
          .from("doctor_verifications")
          .select("doctor_name")
          .ilike("email", targetDoctorEmail)
          .maybeSingle();
        if (doc?.doctor_name) {
          doctorName = doc.doctor_name;
        } else {
          const { data: sv } = await client
            .from("stakeholder_verifications")
            .select("full_name")
            .ilike("email", targetDoctorEmail)
            .maybeSingle();
          doctorName = sv?.full_name || targetDoctorEmail;
        }
      } catch {
        doctorName = targetDoctorEmail;
      }
    }
  }

  // Check not already recommended
  const { data: existing } = await client
    .from("advocate_doctor_recommendations")
    .select("id")
    .ilike("patient_email", payload.patientEmail)
    .ilike("doctor_code", cleanCode)
    .not("status", "eq", "dismissed")
    .maybeSingle();
  if (existing) throw new Error("You have already recommended this doctor to this patient.");

  const { error } = await client.from("advocate_doctor_recommendations").insert({
    advocate_email: payload.advocateEmail,
    patient_email: payload.patientEmail,
    doctor_code: cleanCode,
    doctor_name: doctorName,
    message: payload.message || null,
    status: "sent",
  });
  if (error) throw error;
}

/** Patient fetches doctor recommendations sent by their PA */
export async function fetchDoctorRecommendationsForPatient(patientEmail: string) {
  const client = assertSupabase();
  try {
    const { data, error } = await client
      .from("advocate_doctor_recommendations")
      .select("*")
      .ilike("patient_email", patientEmail.trim())
      .order("created_at", { ascending: false });
    if (error) {
      console.warn("fetchDoctorRecommendationsForPatient warning:", error.message);
      return [];
    }
    return (data || []).map((d: any) => ({
      id: d.id,
      advocateEmail: d.advocate_email,
      doctorCode: d.doctor_code,
      doctorName: d.doctor_name,
      message: d.message,
      status: d.status,
      createdAt: d.created_at,
    }));
  } catch (err) {
    return [];
  }
}

/** Mark a recommendation as used (patient connected) or dismissed */
export async function markRecommendationStatus(id: string, status: "used" | "dismissed") {
  const client = assertSupabase();
  const { error } = await client
    .from("advocate_doctor_recommendations")
    .update({ status })
    .eq("id", id);
  if (error) throw error;
}

export async function fetchPatientAdvocateConnectionsForPatient(patientEmail: string) {
  const client = assertSupabase();
  try {
    const { data, error } = await client
      .from("patient_advocate_connections")
      .select("*")
      .ilike("patient_email", patientEmail)
      .order("created_at", { ascending: false });
    if (error) {
      console.warn("fetchPatientAdvocateConnectionsForPatient warning:", error.message);
      return [];
    }
    return (data || []).map((d) => ({
      id: d.id,
      advocateEmail: d.advocate_email,
      status: d.status,
      createdAt: d.created_at,
      consentExpiresAt: d.consent_expires_at,
    }));
  } catch (err) {
    console.warn("fetchPatientAdvocateConnectionsForPatient error:", err);
    return [];
  }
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

export async function createPharmaDrug(payload: { pharmaEmail: string; companyName: string; drugName: string; therapeuticArea: string; targetIndication?: string; mechanismOfAction?: string; phase: string; description: string; }) {
  const client = assertSupabase();
  const { error } = await client.from("pharma_drugs").insert({
    pharma_email: payload.pharmaEmail,
    company_name: payload.companyName,
    drug_name: payload.drugName,
    therapeutic_area: payload.therapeuticArea,
    target_indication: payload.targetIndication,
    mechanism_of_action: payload.mechanismOfAction,
    phase: payload.phase,
    description: payload.description,
  });
  if (error) throw error;
}

export async function fetchCroPharmaCollaborations(userEmail: string, role: "CRO" | "Pharma Company") {
  const client = assertSupabase();
  const column = role === "CRO" ? "cro_email" : "pharma_email";
  
  try {
    const { data, error } = await client
      .from("cro_pharma_collaboration_details")
      .select("*")
      .ilike(column, userEmail)
      .order("created_at", { ascending: false });
      
    if (!error && data) return data;
  } catch {
    // Fall back to table query if view is unavailable
  }

  const { data: raw, error: rawError } = await client
    .from("cro_pharma_collaborations")
    .select("*, pharma_drugs(drug_name, target_indication, phase, company_name)")
    .ilike(column, userEmail)
    .order("created_at", { ascending: false });

  if (rawError) {
    console.error("fetchCroPharmaCollaborations error:", rawError);
    return [];
  }
  return (raw || []).map((c: any) => ({
    ...c,
    drug_name: c.pharma_drugs?.drug_name || "Unknown Drug",
    target_indication: c.pharma_drugs?.target_indication || "",
    phase: c.pharma_drugs?.phase || "",
    company_name: c.pharma_drugs?.company_name || ""
  }));
}

export async function requestCollaboration(payload: { croEmail: string; pharmaEmail: string; drugId: string; initiatedBy: "CRO" | "Pharma Company"; message: string; numberOfDoctors: number; totalBudget: string; }) {
  const client = assertSupabase();
  const { error } = await client.from("cro_pharma_collaborations").insert({
    cro_email: payload.croEmail,
    pharma_email: payload.pharmaEmail,
    drug_id: payload.drugId,
    initiated_by: payload.initiatedBy,
    message: payload.message,
    number_of_doctors: payload.numberOfDoctors,
    proposed_budget: payload.totalBudget,
  });
  if (error) throw error;
}

export async function proposeDrugForResearch(drugId: string) {
  const client = assertSupabase();
  const { error } = await client.from("pharma_drugs").update({ status: "Pending Approval" }).eq("id", drugId);
  if (error) throw error;
}

export async function fetchAdminPendingResearchDrugs() {
  const client = assertSupabase();
  const { data, error } = await client.from("pharma_drugs").select("*").eq("status", "Pending Approval").order("created_at", { ascending: false });
  if (error) {
    console.error("fetchAdminPendingResearchDrugs error:", error);
    return [];
  }
  return data || [];
}

export async function approveDrugForResearch(drugId: string, status: "Approved for Research" | "Rejected") {
  const client = assertSupabase();
  const { error } = await client.from("pharma_drugs").update({ status }).eq("id", drugId);
  if (error) throw error;
}

export async function assignDoctorsToResearch(collaborationId: string, assignedDoctors: string) {
  const client = assertSupabase();
  const { error } = await client.from("cro_pharma_collaborations").update({ assigned_doctors: assignedDoctors }).eq("id", collaborationId);
  if (error) throw error;
}

export async function updateCollaborationStatus(id: string, status: "Accepted" | "Rejected") {
  const client = assertSupabase();
  if (status === "Accepted") {
    const { data: current, error: fetchErr } = await client.from("cro_pharma_collaborations").select("drug_id").eq("id", id).maybeSingle();
    if (fetchErr) throw fetchErr;

    const { error } = await client.from("cro_pharma_collaborations").update({ status: "Accepted" }).eq("id", id);
    if (error) throw error;

    // Auto-reject any other pending bids for the same drug
    if (current?.drug_id) {
      const { error: rejectErr } = await client
        .from("cro_pharma_collaborations")
        .update({ status: "Rejected" })
        .eq("drug_id", current.drug_id)
        .neq("id", id)
        .eq("status", "Pending");
      if (rejectErr) console.warn("Failed to auto-reject competing bids:", rejectErr);
    }
  } else {
    const { error } = await client.from("cro_pharma_collaborations").update({ status }).eq("id", id);
    if (error) throw error;
  }
}

export async function fetchDoctorResearchOpportunities() {
  const client = assertSupabase();
  const { data, error } = await client
    .from("doctor_research_opportunities")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) {
    console.error("fetchDoctorResearchOpportunities error:", error);
    throw error;
  }
  return data || [];
}

export async function applyToResearchCollaboration(payload: {
  collaborationId: string;
  doctorEmail: string;
  doctorName: string;
  specialization?: string;
  hospitalName?: string;
  notes: string;
}) {
  const client = assertSupabase();
  const { error } = await client.from("cro_research_applications").insert({
    collaboration_id: payload.collaborationId,
    doctor_email: payload.doctorEmail,
    doctor_name: payload.doctorName,
    specialization: payload.specialization || null,
    hospital_name: payload.hospitalName || null,
    notes: payload.notes,
    status: "Pending",
  });
  if (error) throw error;
}

export async function fetchDoctorResearchApplications(doctorEmail: string) {
  const client = assertSupabase();
  const { data, error } = await client
    .from("cro_research_applications")
    .select("*")
    .ilike("doctor_email", doctorEmail);
  if (error) throw error;
  return data || [];
}

export async function fetchCroResearchApplicants(collaborationId: string) {
  const client = assertSupabase();
  const { data, error } = await client
    .from("cro_research_applications")
    .select("*")
    .eq("collaboration_id", collaborationId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function decideResearchApplicant(
  applicationId: string,
  collaborationId: string,
  status: "Accepted" | "Rejected"
) {
  const client = assertSupabase();
  const { error } = await client
    .from("cro_research_applications")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", applicationId);
  if (error) throw error;

  if (status === "Accepted") {
    // Re-compute all accepted doctors and update cro_pharma_collaborations.assigned_doctors
    const { data: acceptedApps, error: appsErr } = await client
      .from("cro_research_applications")
      .select("doctor_name, doctor_email")
      .eq("collaboration_id", collaborationId)
      .eq("status", "Accepted");
    if (appsErr) console.warn("Could not query accepted applications:", appsErr);

    const names = (acceptedApps || [])
      .map((a: any) => a.doctor_name || a.doctor_email)
      .filter(Boolean);

    await client
      .from("cro_pharma_collaborations")
      .update({ assigned_doctors: names.join(", ") })
      .eq("id", collaborationId);
  }
}

export async function fetchDoctorNotifications(email: string) {
  const client = assertSupabase();
  const { data, error } = await client
    .from("notifications")
    .select("*")
    .ilike("recipient_email", email)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}


export async function approveTrial(id: string) {
  const client = assertSupabase();
  const { error } = await client.from("trials").update({ approval_status: "Approved" }).eq("id", id);
  if (error) throw error;
}

export async function rejectTrial(id: string) {
  const client = assertSupabase();
  const { error } = await client.from("trials").delete().eq("id", id);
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
    needs_cro_recruitment: Boolean(payload.needsCroRecruitment),
    target_investigator_specialty: payload.targetInvestigatorSpecialty || null,
    target_investigator_count: payload.targetInvestigatorCount || null,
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
export async function fetchCroRecruitmentOpportunities() {
  const client = assertSupabase();
  const { data, error } = await client.from("trials").select("*")
    .eq("approval_status", "Approved").eq("needs_cro_recruitment", true)
    .in("status", ["Recruiting", "Active"]);
  if (error) throw error;
  return data || [];
}

async function fetchCroVerificationId(croEmail: string) {
  const client = assertSupabase();
  const { data, error } = await client.from("cro_verifications").select("id, status").ilike("email", croEmail).eq("status", "Approved").maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("CRO verification must be approved before requesting recruitment.");
  return data.id as string;
}

export async function requestCroRecruitment(trialId: string, croEmail: string, pharmaEmail: string, message: string) {
  const client = assertSupabase();
  const croId = await fetchCroVerificationId(croEmail);
  const { error } = await client.from("trial_cro_requests").upsert({ trial_id: trialId, cro_id: croId, pharma_email: pharmaEmail, message, status: "Requested" }, { onConflict: "trial_id,cro_id" });
  if (error) throw error;
}

export async function fetchCroRecruitmentRequests(pharmaEmail: string) {
  const client = assertSupabase();
  const { data, error } = await client.from("trial_cro_requests").select("*, trials(title, target_investigator_specialty, target_investigator_count), cro_verifications(company_name, contact_name, email, city, state)").ilike("pharma_email", pharmaEmail).order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function decideCroRecruitmentRequest(request: any, status: "Accepted" | "Rejected") {
  const client = assertSupabase();
  const { error } = await client.from("trial_cro_requests").update({ status, updated_at: new Date().toISOString() }).eq("id", request.id);
  if (error) throw error;
  if (status === "Accepted") {
    const { error: assignmentError } = await client.from("trial_cro_assignments").upsert({ trial_id: request.trial_id, cro_id: request.cro_id, pharma_email: request.pharma_email, status: "Active" }, { onConflict: "trial_id,cro_id" });
    if (assignmentError) throw assignmentError;
  }
}

export async function forceCloseCroAssignment(assignmentId: string) {
  const client = assertSupabase();
  const { error } = await client.from("trial_cro_assignments").update({ status: "Closed", closed_at: new Date().toISOString() }).eq("id", assignmentId);
  if (error) throw error;
}

export async function fetchAdminCroAssignments() {
  const client = assertSupabase();
  const { data, error } = await client.from("trial_cro_assignments").select("id, trial_id, pharma_email, status, trials(title), cro_verifications(company_name, email)").order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function fetchCroCampaigns(croEmail: string) {
  const client = assertSupabase();
  const croId = await fetchCroVerificationId(croEmail);
  const { data, error } = await client.from("trial_cro_assignments").select("*, trials(*)").eq("cro_id", croId).eq("status", "Active");
  if (error) throw error;
  return data || [];
}

export async function fetchVerifiedDoctorDirectory() {
  const client = assertSupabase();
  const { data, error } = await client.from("doctor_verifications").select("id, doctor_name, email, hospital_name, city, state, specialization").eq("status", "Approved");
  if (error) throw error;
  return data || [];
}

export async function fetchCroDoctorInvitations(croEmail: string) {
  const client = assertSupabase();
  const croId = await fetchCroVerificationId(croEmail);
  const { data, error } = await client.from("cro_doctor_invitations").select("*, trials(title), doctor_verifications(doctor_name, email, hospital_name, city, state, specialization)").eq("cro_id", croId).order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function inviteDoctorToTrial(trialId: string, croEmail: string, doctorId: string, message: string) {
  const client = assertSupabase();
  const croId = await fetchCroVerificationId(croEmail);
  const { data: assignment, error: assignmentError } = await client.from("trial_cro_assignments").select("id").eq("trial_id", trialId).eq("cro_id", croId).eq("status", "Active").maybeSingle();
  if (assignmentError) throw assignmentError;
  if (!assignment) throw new Error("CRO must have an active recruitment assignment for this trial.");
  const { error } = await client.from("cro_doctor_invitations").upsert({ trial_id: trialId, cro_id: croId, doctor_id: doctorId, message, status: "Invited" }, { onConflict: "trial_id,cro_id,doctor_id" });
  if (error) throw error;
}

export async function fetchDoctorCroInvitations(doctorEmail: string) {
  const client = assertSupabase();
  const { data: doctor, error: doctorError } = await client.from("doctor_verifications").select("id").ilike("email", doctorEmail).maybeSingle();
  if (doctorError) throw doctorError;
  if (!doctor) return [];
  const { data, error } = await client.from("cro_doctor_invitations").select("*, trials(title, area, phase, location, state), cro_verifications(company_name, email)").eq("doctor_id", doctor.id).eq("status", "Invited").order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function respondToCroDoctorInvitation(invitation: any, accepted: boolean) {
  const client = assertSupabase();
  const status = accepted ? "Accepted" : "Declined";
  const { error } = await client.from("cro_doctor_invitations").update({ status, responded_at: new Date().toISOString() }).eq("id", invitation.id);
  if (error) throw error;
  if (accepted) {
    const { error: investigatorError } = await client.from("trial_investigators").upsert({ trial_id: invitation.trial_id, doctor_id: invitation.doctor_id, cro_id: invitation.cro_id }, { onConflict: "trial_id,doctor_id" });
    if (investigatorError) throw investigatorError;
  }
}

export async function fetchInvestigatorTrials(doctorEmail: string) {
  const client = assertSupabase();
  const { data: doctor, error: doctorError } = await client.from("doctor_verifications").select("id").ilike("email", doctorEmail).maybeSingle();
  if (doctorError) throw doctorError;
  if (!doctor) return [];
  const { data, error } = await client.from("trial_investigators").select("trials(*)").eq("doctor_id", doctor.id);
  if (error) throw error;
  return (data || []).map((row: any) => row.trials).filter(Boolean);
}
