import {
  Activity,
  BadgeCheck,
  BookOpen,
  Building2,
  CalendarDays,
  ClipboardCheck,
  Dna,
  FileCheck2,
  FlaskConical,
  Handshake,
  HeartPulse,
  Hospital,
  Landmark,
  Megaphone,
  Microscope,
  Network,
  Pill,
  ShieldCheck,
  Stethoscope,
  Syringe,
  UsersRound,
} from "lucide-react";
import type { IconCardItem, NavItem, NewsItem, ResourceItem, Trial } from "./types";

export const organization = "Shaktipeeth: Clinical Trial Consortium India";

export const tagline =
  "Accelerating Clinical Research. Expanding Patient Access. Transforming Cancer Care.";

export const mission =
  "To advance clinical research in India by building a collaborative network of key stakeholders that accelerates clinical trials, strengthens research capacity, and expands equitable access to novel therapies — ensuring the right treatment reaches the right patient at the right time.";

export const vision =
  "To establish India as a globally recognized hub for ethical, high-quality, and patient-centered clinical trials through coordinated collaboration and scientific excellence.";

export const navItems: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Clinical Trials", href: "/clinical-trials" },
  { label: "About", href: "/about" },
  { label: "Resources", href: "/resources" },
  { label: "News & Events", href: "/news-events" },
  { label: "Contact", href: "/contact" },
];

export const stats = [
  { label: "Recruiting Trials", value: "Actively Enrolling", description: "Open studies in oncology and rare conditions" },
  { label: "Patient Access", value: "Zero Cost for Patients", description: "No fees for trial search or navigator guidance" },
  { label: "Ethical Standards", value: "IEC Approved", description: "Every protocol reviewed for patient safety" },
  { label: "Privacy Protection", value: "DPDP 2023", description: "Medical records encrypted and confidential" },
];

export const whatWeDo: IconCardItem[] = [
  {
    title: "Patient & Family Guidance",
    description:
      "Clear explanations of medical studies, personal navigator help, and assistance finding trials close to home.",
    icon: Handshake,
  },
  {
    title: "Support for Treating Doctors",
    description:
      "A verified directory of recruiting studies to help oncologists connect patients with advanced therapy options.",
    icon: BookOpen,
  },
  {
    title: "Hospital Site Readiness",
    description:
      "Practical standard operating procedures (SOPs) and checklists to help regional centers conduct ethical trials.",
    icon: Megaphone,
  },
  {
    title: "Transparent Trial Operations",
    description:
      "Connecting biopharma sponsors and CROs with qualified research sites for compliant multi-center studies in India.",
    icon: Landmark,
  },
];

export const focusAreas = [
  { title: "Lung Cancer (Targeted & Advanced)", icon: Stethoscope },
  { title: "Breast Oncology (HER2+ & Triple Negative)", icon: Dna },
  { title: "Head, Neck & Oral Cancers", icon: HeartPulse },
  { title: "Blood & Lymph Cancers (Leukemia & Lymphoma)", icon: Pill },
  { title: "Digestive & Gastrointestinal Cancers", icon: Syringe },
  { title: "Rare Diseases & Specialized Conditions", icon: FlaskConical },
  { title: "Immunotherapy & Cell Therapies", icon: ShieldCheck },
];

export const stakeholders: IconCardItem[] = [
  {
    title: "Investigators",
    description: "Leading oncologists, researchers, and academic centers committed to advancing ethical clinical research.",
    icon: Microscope,
  },
  {
    title: "Hospitals",
    description: "Clinical trial sites seeking to build capacity, improve readiness, and serve patients closer to home.",
    icon: Hospital,
  },
  {
    title: "Pharma/Biotech",
    description: "Industry partners developing novel therapies who require efficient, diverse, high-quality trial networks.",
    icon: Building2,
  },
  {
    title: "CROs",
    description: "Operational partners supporting trial execution, monitoring, data quality, and regulatory processes.",
    icon: ClipboardCheck,
  },
  {
    title: "Regulators",
    description: "Collaborative engagement with regulatory agencies to promote compliance, quality, and patient protection.",
    icon: BadgeCheck,
  },
  {
    title: "Patient Advocacy Groups",
    description: "Organizations representing patient voices and supporting informed, dignified research participation.",
    icon: UsersRound,
  },
];

export const membershipTypes: IconCardItem[] = [
  {
    title: "Investigators and Researchers",
    description: "Access trial opportunities, training, SOPs, feasibility support, and collaborative protocol discussions.",
    icon: Microscope,
  },
  {
    title: "Hospitals and Research Institutions",
    description: "Build site readiness, connect with sponsors, and standardize quality processes across departments.",
    icon: Hospital,
  },
  {
    title: "Pharmaceutical and Biotechnology Companies",
    description: "Engage a credible India-wide research network for efficient oncology and rare disease studies.",
    icon: Building2,
  },
  {
    title: "Contract Research Organizations",
    description: "Partner on operations, monitoring, data management, and capacity building across trial sites.",
    icon: ClipboardCheck,
  },
  {
    title: "Patient Advocacy Organizations",
    description: "Ensure trial awareness, patient-friendly communication, and equitable access remain central.",
    icon: HeartPulse,
  },
  {
    title: "Policy Makers and Public Health Leaders",
    description: "Contribute to a sustainable, ethical, evidence-driven research ecosystem for India.",
    icon: Landmark,
  },
];

export const trialSeed: Trial[] = [];

export const newsItems: NewsItem[] = [
  {
    id: "india-oncology-network-launch",
    title: "Shaktipeeth announces oncology trial readiness network",
    date: "15 May 2026",
    category: "Consortium Update",
    summary: "The consortium begins a structured readiness program across major oncology centers in six Indian cities.",
    image: "https://images.unsplash.com/photo-1559757175-5700dde675bc?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "rare-disease-workshop",
    title: "Rare cancer and rare disease trial design workshop",
    date: "28 June 2026",
    category: "Workshop",
    summary: "A practical training session for investigators on adaptive designs, registries, and patient-centric consent.",
    image: "https://images.unsplash.com/photo-1576086213369-97a306d36557?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "patient-awareness-webinar",
    title: "Patient awareness webinar: understanding clinical trials",
    date: "12 July 2026",
    category: "Patient Education",
    summary: "Clinicians and patient advocates explain trial participation, rights, safety oversight, and common questions.",
    image: "https://images.unsplash.com/photo-1587825140708-dfaf72ae4b04?auto=format&fit=crop&w=900&q=80",
  },
];

export const resources: ResourceItem[] = [
  {
    title: "Clinical Trial Site Readiness Checklist",
    category: "SOPs, Guidelines, Checklists",
    description: "A practical readiness checklist for investigators and hospital leadership.",
    format: "Checklist",
  },
  {
    title: "Plain-language Patient Consent Guide",
    category: "Patient Education Articles",
    description: "Explains consent, patient rights, safety reporting, and voluntary participation.",
    format: "PDF",
  },
  {
    title: "Oncology Trial Feasibility Template",
    category: "SOPs, Guidelines, Checklists",
    description: "A structured template for trial feasibility assessment and site selection.",
    format: "DOCX",
  },
  {
    title: "Ethical Trial Governance in India",
    category: "Regulatory Guidance Documents",
    description: "Summary guidance for ethics committee review and regulatory coordination.",
    format: "PDF",
  },
  {
    title: "Rare Disease Registry Methods",
    category: "Publications & Research Papers",
    description: "Research note on registry-linked trial design for rare conditions.",
    format: "PDF",
  },
  {
    title: "Investigator Training: Adverse Event Reporting",
    category: "Training & Workshop Announcements",
    description: "Recorded training for clinical teams on safety documentation and escalation.",
    format: "Video",
  },
];

export const timeline = [
  {
    year: "2024",
    title: "Concept and stakeholder mapping",
    description: "Clinical leaders, patient advocates, and operational partners shaped the initial consortium model.",
  },
  {
    year: "2025",
    title: "Pilot site readiness program",
    description: "Hospitals in Mumbai, Delhi, Chennai, Bengaluru, Kolkata, and Pune began readiness assessments.",
  },
  {
    year: "2026",
    title: "National platform launch",
    description: "Shaktipeeth opens member applications and starts multicenter oncology and rare disease coordination.",
  },
  {
    year: "2027",
    title: "Expanded patient access network",
    description: "Planned scale-up of patient navigation, multilingual education, and trial matching services.",
  },
];

export const partnerCategories = [
  "Academic Medical Centers",
  "Regional Cancer Hospitals",
  "Biotechnology & Trial Sponsors",
  "Clinical Operations (CROs)",
  "Patient Advocacy Organizations",
  "Ethics & Regulatory Bodies",
];

export const partnerLogos: string[] = [];

export const adminTrialAreaData = [
  { area: "Oncology", trials: 18 },
  { area: "Precision", trials: 9 },
  { area: "Rare", trials: 7 },
  { area: "Cellular", trials: 4 },
  { area: "ADCs", trials: 4 },
];

export const registrationsData = [
  { month: "Jan", patients: 210 },
  { month: "Feb", patients: 260 },
  { month: "Mar", patients: 310 },
  { month: "Apr", patients: 420 },
  { month: "May", patients: 510 },
  { month: "Jun", patients: 620 },
];

export const applicationsData = [
  { name: "Precision Lung", value: 148 },
  { name: "TNBC", value: 112 },
  { name: "Rare Sarcoma", value: 78 },
  { name: "Cellular", value: 54 },
];

export const ecosystemNodes = [
  { label: "Patients", icon: HeartPulse },
  { label: "Investigators", icon: Microscope },
  { label: "Hospitals", icon: Hospital },
  { label: "Sponsors", icon: Building2 },
  { label: "CROs", icon: FileCheck2 },
  { label: "Regulators", icon: Landmark },
  { label: "Advocacy", icon: UsersRound },
  { label: "Policy", icon: Network },
  { label: "Data", icon: Activity },
  { label: "Education", icon: BookOpen },
];

export const states = ["Maharashtra", "Delhi", "Tamil Nadu", "Karnataka", "West Bengal", "Pune"];
export const therapeuticAreas = ["Oncology", "Precision Oncology", "Rare Diseases", "Cellular Therapeutics", "Immunotherapy", "ADCs"];
