import type { LucideIcon } from "lucide-react";

export type TrialStatus = "Recruiting" | "Active" | "Completed";
export type TrialPhase = "Phase I" | "Phase II" | "Phase III" | "Phase IV";
export type SponsorType = "Academic" | "Pharma/Biotech" | "Government" | "CRO";
export type Role = "Patient" | "Investigator" | "Patient Advocate" | "Admin" | "CRO" | "Pharma Company";

export interface Trial {
  id: string;
  title: string;
  area: string;
  phase: TrialPhase;
  location: string;
  state: string;
  status: TrialStatus;
  sponsorType: SponsorType;
  sponsor: string;
  principalInvestigator: string;
  description: string;
  fullDescription: string;
  eligibility: string;
  inclusion: string[];
  exclusion: string[];
  sites: string[];
  approvalStatus?: string;
  proposerEmail?: string;
  needsCroRecruitment?: boolean;
  targetInvestigatorSpecialty?: string;
  targetInvestigatorCount?: number | null;
}

export interface TrialApplication {
  id: string;
  trialId: string;
  trialTitle: string;
  patientName: string;
  patientEmail: string;
  patientPhone: string;
  doctorName: string;
  doctorContact: string;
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
  rejectionReason?: string;
  status: "Pending Admin Approval" | "Pending Pharma Acceptance" | "Accepted" | "Rejected by Admin" | "Rejected by Pharma" | "Withdrawn" | "Submitted";
  createdAt: string;
}

export interface NewsItem {
  id: string;
  title: string;
  date: string;
  category: string;
  summary: string;
  image: string;
}

export interface ResourceItem {
  title: string;
  category: string;
  description: string;
  format: "PDF" | "DOCX" | "Video" | "Checklist";
}

export interface NavItem {
  label: string;
  href: string;
}

export interface IconCardItem {
  title: string;
  description: string;
  icon: LucideIcon;
}
