import { supabase } from "./supabase";
import { trialSeed } from "../data";
import type { Role, SponsorType, Trial, TrialPhase, TrialStatus } from "../types";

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
  age: number;
  gender: string;
  diagnosis: string;
  location: string;
  contact: string;
  email: string;
  password: string;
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
  roleType: "Doctor / Investigator" | "Hospital" | "Pharmaceutical Company" | "CRO";
  fullName: string;
  organization: string;
  email: string;
  password: string;
  phone: string;
  city: string;
  state: string;
  specialization: string;
  verificationId: string;
  documentReference: string;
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
    verificationId: string;
    status: string;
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

export async function fetchTrials() {
  const client = assertSupabase();
  const { data, error } = await client.from("trials").select("*").order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  const remoteTrials = (data ?? []).map((row) => toTrial(row as TrialRow));

  if (remoteTrials.length === 0) {
    return trialSeed;
  }

  return [
    ...remoteTrials,
    ...trialSeed.filter((trial) => !remoteTrials.some((remoteTrial) => remoteTrial.id === trial.id)),
  ];
}

export async function createTrial(trial: Trial) {
  const client = assertSupabase();
  const { data, error } = await client.from("trials").insert(fromTrial(trial)).select("*").single();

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

export async function updateStakeholderVerificationStatus(id: string, status: string) {
  const client = assertSupabase();
  const { error } = await client.from("stakeholder_verification_requests").update({ status }).eq("id", id);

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

export async function signUpPatient(payload: PatientRegistrationPayload) {
  const client = assertSupabase();
  const { data, error } = await client.auth.signUp({
    email: payload.email,
    password: payload.password,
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
    password: payload.password,
    options: {
      data: {
        full_name: payload.fullName,
        role: "Investigator",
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

  if (requestedRole === "Admin" && role.toLowerCase() !== "admin") {
    await client.auth.signOut();
    throw new Error("This account is not configured as an Admin in Supabase Auth app_metadata.");
  }

  return {
    name: String(data.user?.user_metadata?.full_name ?? email.split("@")[0]?.replace(/[._-]/g, " ") ?? requestedRole),
    email,
    role: requestedRole === "Admin" ? "Admin" : role === "Investigator" ? "Investigator" : "Patient",
  };
}

export async function signOut() {
  const client = assertSupabase();
  await client.auth.signOut();
}

export async function fetchStakeholderVerificationStatus(email: string) {
  const client = assertSupabase();
  const { data, error } = await client
    .from("stakeholder_verification_requests")
    .select("status")
    .eq("email", email)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return (data?.status as string | undefined) ?? null;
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
  };
}

export async function submitPatientRegistration(payload: PatientRegistrationPayload, userId: string | null) {
  const client = assertSupabase();
  const { error } = await client.from("patient_registrations").insert({
    user_id: userId,
    name: payload.name,
    age: payload.age,
    gender: payload.gender,
    diagnosis: payload.diagnosis,
    location: payload.location,
    contact: payload.contact,
    email: payload.email,
    consent: payload.consent,
  });

  if (error) {
    throw error;
  }
}

export async function submitTrialApplication(trial: Trial, patientEmail?: string) {
  const client = assertSupabase();
  const { data: userData } = await client.auth.getUser();
  const { data, error } = await client
    .from("trial_applications")
    .insert({
      user_id: userData.user?.id ?? null,
      trial_id: trial.id,
      trial_title: trial.title,
      patient_email: patientEmail ?? userData.user?.email ?? null,
      consent_note: "User clicked Express Interest / Apply after seeing consent information note.",
    })
    .select("id, trial_id, trial_title, status, created_at")
    .single();

  if (error) {
    throw error;
  }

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
  // Prevent duplicate verification requests by email or verification ID
  const { data: existing, error: existingError } = await client
    .from("stakeholder_verification_requests")
    .select("id")
    .or(`lower(email).eq.${payload.email.toLowerCase()},verification_id.eq.${payload.verificationId}`)
    .limit(1)
    .maybeSingle();

  if (existingError) {
    throw existingError;
  }

  if (existing) {
    throw new Error("A stakeholder with this email or verification ID already exists. If this is you, please sign in or contact support.");
  }
  const { error } = await client.from("stakeholder_verification_requests").insert({
    role_type: payload.roleType,
    full_name: payload.fullName,
    organization: payload.organization,
    email: payload.email,
    phone: payload.phone,
    city: payload.city,
    state: payload.state,
    specialization: payload.specialization,
    verification_id: payload.verificationId,
    document_reference: payload.documentReference,
    message: payload.message,
    consent: payload.consent,
  });

  if (error) {
    const fallbackMessage = [
      `Stakeholder verification request`,
      `Role: ${payload.roleType}`,
      `Name: ${payload.fullName}`,
      `Organization: ${payload.organization}`,
      `Phone: ${payload.phone}`,
      `Location: ${payload.city}, ${payload.state}`,
      `Specialization: ${payload.specialization}`,
      `Verification ID: ${payload.verificationId}`,
      `Document reference: ${payload.documentReference}`,
      `Message: ${payload.message}`,
    ].join("\n");
    const { error: fallbackError } = await client.from("contact_messages").insert({
      name: payload.fullName,
      email: payload.email,
      organization: payload.organization,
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
  const [patients, memberships, applications, proposals, verifications, messages, events] = await Promise.all([
    client.from("patient_registrations").select("id, name, email, diagnosis, created_at").order("created_at", { ascending: false }).limit(8),
    client.from("membership_applications").select("id, membership_type, organization, email, status").order("created_at", { ascending: false }).limit(8),
    client.from("trial_applications").select("id, trial_title, patient_email, status").order("created_at", { ascending: false }).limit(8),
    client.from("stakeholder_trial_proposals").select("id, organization, trial_title, email, status").order("created_at", { ascending: false }).limit(8),
    client
      .from("stakeholder_verification_requests")
      .select("id, role_type, full_name, organization, email, verification_id, status")
      .order("created_at", { ascending: false })
      .limit(8),
    client.from("contact_messages").select("id, name, email, query_type").order("created_at", { ascending: false }).limit(8),
    client.from("event_registrations").select("id, name, email, event").order("created_at", { ascending: false }).limit(8),
  ]);

  const errors = [patients.error, memberships.error, applications.error, messages.error, events.error].filter(Boolean);
  if (errors.length > 0) {
    throw errors[0];
  }

  return {
    patients: (patients.data ?? []).map((row) => ({
      id: row.id as string,
      name: row.name as string,
      email: row.email as string,
      diagnosis: row.diagnosis as string,
      createdAt: new Date(row.created_at as string).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
    })),
    memberships: (memberships.data ?? []).map((row) => ({
      id: row.id as string,
      type: row.membership_type as string,
      name: row.organization as string,
      email: row.email as string,
      status: row.status as string,
    })),
    applications: (applications.data ?? []).map((row) => ({
      id: row.id as string,
      trialTitle: row.trial_title as string,
      email: (row.patient_email as string | null) ?? "Not provided",
      status: row.status as string,
    })),
    stakeholderProposals: proposals.error
      ? []
      : (proposals.data ?? []).map((row) => ({
          id: row.id as string,
          organization: row.organization as string,
          trialTitle: row.trial_title as string,
          email: row.email as string,
          status: row.status as string,
        })),
    verificationRequests: verifications.error
      ? []
      : (verifications.data ?? []).map((row) => ({
          id: row.id as string,
          roleType: row.role_type as string,
          fullName: row.full_name as string,
          organization: row.organization as string,
          email: row.email as string,
          verificationId: row.verification_id as string,
          status: row.status as string,
        })),
    messages: (messages.data ?? []).map((row) => ({
      id: row.id as string,
      name: row.name as string,
      email: row.email as string,
      queryType: row.query_type as string,
    })),
    events: (events.data ?? []).map((row) => ({
      id: row.id as string,
      name: row.name as string,
      email: row.email as string,
      event: row.event as string,
    })),
  };
}
