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
  { label: "About", href: "/about" },
  { label: "Clinical Trials", href: "/clinical-trials" },
  { label: "Patient Portal", href: "/patient-portal" },
  { label: "Stakeholder Portal", href: "/stakeholder-portal" },
  { label: "Membership", href: "/membership" },
  { label: "Resources", href: "/resources" },
  { label: "News & Events", href: "/news-events" },
  { label: "Partners", href: "/partners" },
  { label: "Contact", href: "/contact" },
];

export const stats = [
  { label: "Active and planned trials", value: "42" },
  { label: "Network hospitals", value: "28" },
  { label: "Patients enrolled", value: "3,800+" },
  { label: "States covered", value: "16" },
];

export const whatWeDo: IconCardItem[] = [
  {
    title: "Stakeholder Collaboration",
    description:
      "Connecting investigators, hospitals, sponsors, CROs, patient advocates, and policy makers to encourage coordinated clinical research.",
    icon: Handshake,
  },
  {
    title: "Knowledge Exchange",
    description:
      "Facilitating discussion, shared learning, research governance, and best practice exchange across trial-ready institutions.",
    icon: BookOpen,
  },
  {
    title: "Clinical Trial Awareness",
    description:
      "Promoting clear understanding of ethical research among clinicians, institutions, patients, caregivers, and communities.",
    icon: Megaphone,
  },
  {
    title: "Policy Dialogue",
    description:
      "Encouraging constructive engagement between research leaders and policy makers to support responsible trial development.",
    icon: Landmark,
  },
];

export const focusAreas = [
  { title: "Medical Oncology", icon: Stethoscope },
  { title: "Precision Oncology", icon: Dna },
  { title: "Rare Diseases", icon: HeartPulse },
  { title: "Cellular Therapeutics", icon: FlaskConical },
  { title: "Immunotherapy", icon: ShieldCheck },
  { title: "ADCs", icon: Syringe },
  { title: "Early-phase Drug Development", icon: Pill },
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

export const trialSeed: Trial[] = [
  {
    id: "precision-lung-mumbai",
    title: "Precision Targeted Therapy Study for EGFR-mutated Advanced Lung Cancer",
    area: "Precision Oncology",
    phase: "Phase II",
    location: "Mumbai",
    state: "Maharashtra",
    status: "Recruiting",
    sponsorType: "Academic",
    sponsor: "Tata Memorial Centre Academic Research Unit",
    principalInvestigator: "Dr. Ananya Mehta",
    description:
      "Evaluating a targeted treatment sequence for adults with EGFR-mutated non-small cell lung cancer after first-line therapy.",
    fullDescription:
      "This multicenter study evaluates response, safety, and quality-of-life outcomes for a precision treatment pathway in patients with advanced EGFR-mutated non-small cell lung cancer. The study includes molecular review, tumor board discussion, and longitudinal follow-up across network sites.",
    eligibility: "Adults aged 18 years and above with confirmed advanced or metastatic non-small cell lung cancer and documented EGFR mutation.",
    inclusion: [
      "Confirmed histology or cytology of non-small cell lung cancer.",
      "Documented EGFR mutation from an accredited laboratory.",
      "ECOG performance status 0-2.",
      "Adequate organ function as assessed by the treating investigator.",
    ],
    exclusion: [
      "Uncontrolled infection or unstable medical illness.",
      "Prior intolerance to the investigational drug class.",
      "Pregnancy or breastfeeding.",
    ],
    sites: ["Tata Memorial Hospital, Mumbai", "ACTREC, Navi Mumbai", "Deenanath Mangeshkar Hospital, Pune"],
  },
  {
    id: "breast-immunotherapy-delhi",
    title: "Immunotherapy Combination Study in Triple-negative Breast Cancer",
    area: "Immunotherapy",
    phase: "Phase III",
    location: "Delhi",
    state: "Delhi",
    status: "Active",
    sponsorType: "Pharma/Biotech",
    sponsor: "Collaborative Oncology Biotech Program",
    principalInvestigator: "Dr. Raghav Sharma",
    description:
      "Comparing standard chemotherapy with an immunotherapy combination in eligible patients with high-risk triple-negative breast cancer.",
    fullDescription:
      "This randomized study assesses whether adding immune checkpoint therapy to standard systemic treatment improves disease control in patients with high-risk triple-negative breast cancer. Participants receive guideline-aligned monitoring, patient education, and structured adverse event support.",
    eligibility: "Women and men aged 18 years and above with high-risk or locally advanced triple-negative breast cancer.",
    inclusion: [
      "Pathologically confirmed triple-negative breast cancer.",
      "Measurable disease or high-risk early disease as per protocol.",
      "No active autoimmune condition requiring systemic therapy.",
      "Able to understand the consent process.",
    ],
    exclusion: [
      "Prior treatment with checkpoint inhibitor therapy.",
      "Active uncontrolled hepatitis, HIV, or tuberculosis.",
      "Any condition that may interfere with protocol adherence.",
    ],
    sites: ["AIIMS, New Delhi", "Rajiv Gandhi Cancer Institute, Delhi", "Max Institute of Cancer Care, Delhi"],
  },
  {
    id: "rare-sarcoma-chennai",
    title: "Rare Sarcoma Registry and Adaptive Therapy Platform",
    area: "Rare Diseases",
    phase: "Phase II",
    location: "Chennai",
    state: "Tamil Nadu",
    status: "Recruiting",
    sponsorType: "Government",
    sponsor: "Indian Rare Cancer Research Collaborative",
    principalInvestigator: "Dr. Kavitha Nair",
    description:
      "A registry-linked adaptive trial platform for rare sarcoma subtypes, molecular testing, and matched therapy options.",
    fullDescription:
      "This platform trial combines prospective rare sarcoma registry data with molecular profiling and adaptive treatment cohorts. The aim is to improve access to expert review and identify biologically matched therapy options for rare cancer patients in India.",
    eligibility: "Patients aged 12 years and above with a rare sarcoma subtype, recurrent disease, or limited standard treatment options.",
    inclusion: [
      "Confirmed rare sarcoma diagnosis reviewed by specialist pathology.",
      "Tumor tissue available for molecular profiling where feasible.",
      "Patient or guardian able to provide informed consent.",
    ],
    exclusion: [
      "Serious comorbidity that makes protocol treatment unsafe.",
      "Concurrent enrollment in a conflicting interventional trial.",
      "Unable to complete required follow-up visits.",
    ],
    sites: ["Cancer Institute (WIA), Chennai", "Apollo Cancer Centre, Chennai", "CMC Vellore"],
  },
  {
    id: "cart-bengaluru",
    title: "Cellular Therapeutics Feasibility Study in Relapsed Blood Cancers",
    area: "Cellular Therapeutics",
    phase: "Phase I",
    location: "Bengaluru",
    state: "Karnataka",
    status: "Recruiting",
    sponsorType: "Academic",
    sponsor: "National Cellular Therapy Network",
    principalInvestigator: "Dr. Neeraj Iyer",
    description:
      "Assessing early safety, manufacturing feasibility, and monitoring pathways for cellular therapy in relapsed hematologic cancers.",
    fullDescription:
      "This early-phase study examines the feasibility of delivering cellular therapeutics within accredited Indian hospital networks. The protocol focuses on safety monitoring, patient selection, cellular product logistics, and multidisciplinary care coordination.",
    eligibility: "Adults with relapsed or refractory selected hematologic malignancies after standard therapy options have been reviewed.",
    inclusion: [
      "Confirmed relapsed or refractory hematologic cancer subtype as per protocol.",
      "Suitable organ function for lymphodepleting therapy.",
      "Caregiver support and ability to remain near the treating center during monitoring.",
    ],
    exclusion: [
      "Active uncontrolled central nervous system disease.",
      "Severe uncontrolled infection.",
      "Recent investigational therapy within the prohibited washout period.",
    ],
    sites: ["Narayana Health City, Bengaluru", "Kidwai Memorial Institute of Oncology, Bengaluru", "Manipal Hospital, Bengaluru"],
  },
  {
    id: "adc-ovarian-kolkata",
    title: "Antibody-drug Conjugate Study in Platinum-resistant Ovarian Cancer",
    area: "ADCs",
    phase: "Phase II",
    location: "Kolkata",
    state: "West Bengal",
    status: "Completed",
    sponsorType: "CRO",
    sponsor: "Eastern Oncology Trial Operations Group",
    principalInvestigator: "Dr. Sreya Banerjee",
    description:
      "Studying safety and response signals of an antibody-drug conjugate in patients with platinum-resistant ovarian cancer.",
    fullDescription:
      "This multicenter trial evaluated an antibody-drug conjugate in heavily pretreated ovarian cancer. The study included central biomarker review, toxicity management guidance, and structured post-study follow-up for participants.",
    eligibility: "Patients with recurrent ovarian, fallopian tube, or primary peritoneal cancer after platinum-based therapy.",
    inclusion: [
      "Radiologically measurable disease.",
      "Prior platinum-based therapy documented in medical records.",
      "Adequate marrow, renal, and hepatic function.",
    ],
    exclusion: [
      "Untreated symptomatic brain metastases.",
      "Clinically significant cardiac disease.",
      "Known severe hypersensitivity to ADC components.",
    ],
    sites: ["Tata Medical Center, Kolkata", "Medica Cancer Hospital, Kolkata", "Ruby General Hospital, Kolkata"],
  },
  {
    id: "gastric-immunotherapy-hyderabad",
    title: "Perioperative Immunotherapy Study in Resectable Gastric and Gastroesophageal Junction Cancer",
    area: "Immunotherapy",
    phase: "Phase II",
    location: "Hyderabad",
    state: "Telangana",
    status: "Recruiting",
    sponsorType: "Academic",
    sponsor: "Telangana Institute of Oncology Research",
    principalInvestigator: "Dr. Sahana Reddy",
    description:
      "Evaluating a perioperative immunotherapy-plus-chemotherapy approach for patients with potentially resectable gastric or GEJ adenocarcinoma.",
    fullDescription:
      "This investigator-initiated study examines the feasibility and early efficacy of combining immunotherapy with standard perioperative chemotherapy in resectable gastric and gastroesophageal junction cancer. The protocol includes surgical coordination, biomarker collection, toxicity monitoring, and postoperative follow-up across participating centers.",
    eligibility: "Adults with histologically confirmed resectable gastric or gastroesophageal junction adenocarcinoma planned for curative-intent treatment.",
    inclusion: [
      "ECOG performance status 0-1.",
      "Adequate organ function for perioperative treatment.",
      "No prior systemic therapy for the current diagnosis.",
      "Surgical review confirming potentially resectable disease.",
    ],
    exclusion: [
      "Active autoimmune disease requiring systemic therapy.",
      "Uncontrolled infection or clinically significant comorbidity.",
      "Evidence of metastatic disease at screening.",
    ],
    sites: ["Nizam's Institute of Medical Sciences, Hyderabad", "Yashoda Hospitals, Hyderabad", "Apollo Hospitals, Hyderabad"],
  },
  {
    id: "glioblastoma-precision-pune",
    title: "Molecularly Guided Therapy Study for Recurrent Glioblastoma",
    area: "Precision Oncology",
    phase: "Phase II",
    location: "Pune",
    state: "Maharashtra",
    status: "Active",
    sponsorType: "Government",
    sponsor: "National Neuro-Oncology Translational Program",
    principalInvestigator: "Dr. Meera Kulkarni",
    description:
      "Testing molecularly matched treatment options for patients with recurrent glioblastoma after standard surgery, radiation, and temozolomide.",
    fullDescription:
      "This molecular tumor-board driven platform trial matches patients with recurrent glioblastoma to targeted treatment cohorts based on genomic findings, prior treatment history, and performance status. The study emphasizes multidisciplinary review, imaging-based response assessment, and structured symptom support.",
    eligibility: "Adults with recurrent glioblastoma or glioblastoma-like high-grade glioma after completion of standard frontline therapy.",
    inclusion: [
      "Pathology confirmation of glioblastoma or equivalent high-grade glioma.",
      "Radiologic evidence of recurrence or progression.",
      "Availability of archival tissue or fresh biopsy for molecular review.",
    ],
    exclusion: [
      "Rapid clinical deterioration that prevents protocol treatment.",
      "Need for urgent neurosurgical intervention at screening.",
      "Uncontrolled steroid requirement beyond protocol limits.",
    ],
    sites: ["Deenanath Mangeshkar Hospital, Pune", "Ruby Hall Clinic, Pune", "Sahyadri Hospital, Pune"],
  },
  {
    id: "thalassemia-gene-therapy-chennai",
    title: "Early-phase Gene Therapy Registry for Transfusion-dependent Beta Thalassemia",
    area: "Rare Diseases",
    phase: "Phase I",
    location: "Chennai",
    state: "Tamil Nadu",
    status: "Recruiting",
    sponsorType: "Academic",
    sponsor: "Indian Rare Disease Translational Network",
    principalInvestigator: "Dr. Arvind Menon",
    description:
      "A first-in-network registry-linked early-phase study evaluating gene-based therapy pathways for transfusion-dependent beta thalassemia.",
    fullDescription:
      "This rare disease program combines registry enrollment, molecular confirmation, transfusion history review, and feasibility assessment for gene-therapy referral pathways in patients with transfusion-dependent beta thalassemia. The study is designed to strengthen screening, counseling, and long-term follow-up capacity across participating sites.",
    eligibility: "Patients with confirmed transfusion-dependent beta thalassemia who are being evaluated for advanced therapy referral.",
    inclusion: [
      "Documented beta thalassemia diagnosis with transfusion dependence.",
      "Adequate cardiac, renal, and hepatic evaluation for protocol screening.",
      "Ability to attend repeated follow-up assessments.",
    ],
    exclusion: [
      "Active severe infection or unstable medical illness.",
      "Inability to complete the required counseling and screening pathway.",
      "Concurrent participation in a conflicting interventional study.",
    ],
    sites: ["Christian Medical College, Chennai", "Institute of Child Health, Chennai", "Apollo Children's Hospital, Chennai"],
  },
];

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
  "Academic Cancer Centers",
  "Hospital Networks",
  "Biotechnology Innovators",
  "Clinical Operations Partners",
  "Patient Advocacy Groups",
  "Policy and Public Health Forums",
];

export const partnerLogos = [
  "TMC",
  "AIIMS",
  "ACTREC",
  "CMC",
  "NH",
  "KIDWAI",
  "RGCIRC",
  "WIA",
  "TMCK",
  "PUNE",
];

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
