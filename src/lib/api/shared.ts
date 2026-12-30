import { supabase } from "../supabase";
import type { Role, SponsorType, Trial, TrialPhase, TrialStatus } from "../../types";
import { quotePostgrestFilterValue } from "../../utils/postgrest";
export { quotePostgrestFilterValue };

export type TrialRow = {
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
  patients: Array<{
    id: string;
    name: string;
    email: string;
    diagnosis: string;
    cancerStage?: string;
    city?: string;
    state?: string;
    createdAt: string;
  }>;
  memberships: Array<{
    id: string;
    type: string;
    name: string;
    organization?: string;
    email: string;
    message?: string;
    status: string;
    createdAt?: string;
  }>;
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
  messages: Array<{
    id: string;
    name: string;
    email: string;
    organization?: string;
    queryType: string;
    message?: string;
    status?: string;
    createdAt?: string;
  }>;
  events: Array<{ id: string; name: string; email: string; event: string }>;
};

export const assertSupabase = () => {
  if (!supabase) {
    throw new Error("Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.");
  }

  return supabase;
};

export const toTrial = (row: TrialRow): Trial => ({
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

export const fromTrial = (trial: Trial): TrialRow => ({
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


export function mapDbAppToModel(dbApp: any): any {
  return {
    id: dbApp.id,
    trialId: dbApp.trial_id,
    trialTitle: dbApp.trial_title,
    patientName: dbApp.patient_name,
    patientEmail: dbApp.patient_email,
    patientPhone: dbApp.patient_phone,
    doctorName: dbApp.doctor_name,
    doctorContact: dbApp.doctor_contact,
    hospitalName: dbApp.hospital_name || "Not specified",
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


export function pickValidValue(...values: any[]): string | null {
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
