import {
  assertSupabase,
  mapDbAppToModel,
  quotePostgrestFilterValue,
  type ContactMessagePayload,
  type EventRegistrationPayload,
  type MembershipApplicationPayload,
  type PatientRegistrationPayload,
  type StakeholderTrialProposalPayload,
  type TrialApplicationRecord,
  type TrialInquiryPayload,
} from "./shared";
import type { Trial } from "../../types";
import { getDocumentUrl } from "./storage";

export async function applyPatientToTrial(payload: {
  trialId: string;
  trialTitle: string;
  patientName: string;
  patientEmail: string;
  patientPhone?: string;
  doctorName?: string;
  doctorContact?: string;
  hospitalName?: string;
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
  consentNote?: string;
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
    hospital_name: payload.hospitalName || null,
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
    consent_note: payload.consentNote || "Submitted by treating physician with patient consent.",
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

  // Strictly use blinded view (migration 0005/0007/0009) — never fall back to base table PII
  const { data: viewData, error: viewError } = await client
    .from("pharma_trial_applications_view")
    .select("*")
    .ilike("pharma_email", cleanEmail)
    .in("status", ["Pending Pharma Acceptance", "Accepted", "Rejected by Pharma", "Withdrawn"])
    .order("created_at", { ascending: false });

  if (viewError) throw viewError;
  return (viewData ?? []).map(mapDbAppToModel);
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
  
  const { data, error } = await client
    .from("trial_applications")
    .update(updatePayload)
    .eq("id", id)
    .select("id");
  if (error) throw error;
  if (!data || data.length === 0) {
    throw new Error("Application could not be updated. It may have changed status or you may lack permission.");
  }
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
  const quotedEmail = quotePostgrestFilterValue(userData.user.email.trim());

  const { data, error } = await client
    .from("trial_applications")
    .select("id, trial_id, trial_title, status, created_at")
    .or(`patient_email.ilike.${quotedEmail},applicant_email.ilike.${quotedEmail}`)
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
  const { error } = await client.from("event_registrations").insert({
    name: payload.name,
    email: payload.email,
    organization: payload.organization || null,
    event: payload.event || "Consortium Event",
    consent: payload.consent ?? true,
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
