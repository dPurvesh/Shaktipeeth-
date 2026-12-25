import { zodResolver } from "@hookform/resolvers/zod";
import {
  Activity,
  ArrowRight,
  Bell,
  BookOpen,
  Bookmark,
  CheckCircle2,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  FileCheck2,
  FileQuestion,
  FileText,
  HelpCircle,
  Lock,
  LogIn,
  LogOut,
  Mail,
  MessageCircle,
  Phone,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Upload,
  User,
  UserCog,
  UserPlus,
  XCircle,
  Link as LinkIcon,
  Files,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import { DataNotice } from "../components/DataNotice";
import { SectionHeader } from "../components/SectionHeader";
import { StatusBadge } from "../components/StatusBadge";
import { PasswordStrength } from "../components/PasswordStrength";
import { EmailOtpVerification } from "../components/EmailOtpVerification";
import { SearchableSelect } from "../components/SearchableSelect";
import {
  citySchema,
  emailSchema,
  loginPasswordSchema,
  nameSchema,
  phoneSchema,
  registrationPasswordSchema,
} from "../utils/validation";
import { CANCER_TYPES, OTHER_CANCER_LABEL, parseDiagnosisValue, formatDiagnosisForStorage } from "../constants/cancerTypes";
import { useApp } from "../context/AppContext";
import {
  fetchPatientBookmarks,
  fetchPatientProfile,
  savePatientProfile,
  toggleTrialBookmark,
  uploadDocument,
  getDocumentUrl,
  downloadDocumentBlob,
} from "../lib/supabaseApi";
import type { Trial, TrialPhase, TrialStatus } from "../types";
import { calculateAge } from "../utils/calculateAge";
import { extractMedicalInfo } from "../utils/extractMedicalInfo";
import { getDocumentPreviewUrl } from "../utils/documentPreview";
import { fetchPatientDoctorConnectionsForPatient, fetchPatientConsentRequests, inviteDoctorByCode, updateConsentStatus, inviteAdvocateByCode, fetchPatientAdvocateConnectionsForPatient, fetchPatientApplications, fetchPatientActiveTreatments, updateApplicationStatus, fetchDoctorRecommendationsForPatient, markRecommendationStatus, disconnectAdvocateConnection } from "../lib/supabaseApi";

const INDIAN_STATES_AND_UTS = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal"
];

const emailField = emailSchema;

const registrationSchema = z.object({
  name: nameSchema("Full name"),
  dateOfBirth: z.string().min(1, "Date of birth is required.").refine(v => !isNaN(Date.parse(v)) && new Date(v) < new Date(), "Date of birth must be in the past").refine(v => { const age = calculateAge(v); return age >= 0 && age <= 120; }, "Age must be realistically under 120"),
  gender: z.string().min(1, "Please select a gender."),
  state: z.string().min(1, "Please select a state."),
  city: citySchema,
  contact: phoneSchema,
  email: emailField,
  password: registrationPasswordSchema,
  consent: z.boolean().refine(Boolean, "Consent is required to create a patient profile."),
});

const loginSchema = z.object({
  email: emailField,
  password: loginPasswordSchema,
});

const profileSchema = registrationSchema.omit({ consent: true, password: true }).extend({
  emergencyContact: z.string().optional().or(z.literal("")),
  emergencyContactName: z.string().optional().or(z.literal("")),
  emergencyContactRelation: z.string().optional().or(z.literal("")),
  bloodGroup: z.string().optional().or(z.literal("")),
  allergies: z.string().optional().or(z.literal("")),
  currentMedications: z.string().optional().or(z.literal("")),
  diagnosis: z.string().optional().or(z.literal("")),
  cancerStage: z.string().optional().or(z.literal("")),
  documentPath: z.string().optional(),
  extractedInfo: z.string().optional(),
});

const applicationSchema = z.object({
  doctorName: z.string().min(2, "Please enter your doctor's name."),
  doctorContact: z.string().min(8, "Please enter your doctor's contact details."),
  notes: z.string().min(10, "Please add a short medical summary."),
  consent: z.boolean().refine(Boolean, "Digital informed consent is required."),
});

type RegistrationValues = z.infer<typeof registrationSchema>;
type LoginValues = z.infer<typeof loginSchema>;
type ProfileValues = z.infer<typeof profileSchema>;
type ApplicationValues = z.infer<typeof applicationSchema>;


type PortalTab = "dashboard" | "trials" | "applications" | "active-treatments" | "profile" | "education" | "connections" | "documents" | "settings";

type BackendApplicationStatus =
  | "Submitted"
  | "Pending Admin Approval"
  | "Pending Pharma Acceptance"
  | "Accepted"
  | "Rejected by Admin"
  | "Rejected by Pharma"
  | "Rejected"
  | "Withdrawn";

const patientStatusDisplayMap: Record<string, string> = {
  "Submitted": "Application Submitted",
  "Pending Admin Approval": "Under Review",
  "Pending Pharma Acceptance": "Sponsor Review",
  "Accepted": "Enrolled",
  "Rejected by Admin": "Not Selected",
  "Rejected by Pharma": "Not Selected",
  "Rejected": "Not Selected",
  "Withdrawn": "Withdrawn",
};

const progressSteps = [
  "Application Submitted",
  "Under Review",
  "Sponsor Review",
  "Enrolled",
];

function getPatientStatusInfo(status: string) {
  const displayLabel = patientStatusDisplayMap[status] || status;
  let activeIndex = 0;
  let isTerminal = false;

  switch (status) {
    case "Submitted":
      activeIndex = 0;
      break;
    case "Pending Admin Approval":
      activeIndex = 1;
      break;
    case "Pending Pharma Acceptance":
      activeIndex = 2;
      break;
    case "Accepted":
      activeIndex = 3;
      break;
    case "Rejected by Admin":
    case "Rejected by Pharma":
    case "Rejected":
    case "Withdrawn":
      activeIndex = -1;
      isTerminal = true;
      break;
    default:
      activeIndex = 0;
  }

  return { displayLabel, activeIndex, isTerminal };
}

interface PortalApplication {
  id: string;
  trialId: string;
  trialTitle: string;
  hospital: string;
  status: BackendApplicationStatus;
  submittedAt: string;
  appointment?: string;
  investigator?: string;
  lastUpdate?: string;
}

const statusSteps = progressSteps;

const educationItems = [
  {
    title: "What is a Clinical Trial?",
    icon: BookOpen,
    text: "A clinical trial is a carefully reviewed research study that tests better ways to prevent, diagnose, or treat disease.",
  },
  {
    title: "Your Rights as a Patient",
    icon: ShieldCheck,
    text: "Participation is voluntary. You can ask questions, take time to decide, and withdraw consent at any stage.",
  },
  {
    title: "Safety and Monitoring",
    icon: CheckCircle2,
    text: "Ethics committees, investigators, and safety teams monitor studies so patient welfare remains central.",
  },
  {
    title: "Frequently Asked Questions",
    icon: HelpCircle,
    text: "Learn about costs, travel, follow-up visits, privacy, trial medicines, and what happens after screening.",
  },
];

const tabItems: Array<{ id: PortalTab; label: string; icon: any }> = [
  { id: "dashboard", label: "Dashboard", icon: SlidersHorizontal },
  { id: "trials", label: "Find Trials", icon: Search },
  { id: "applications", label: "Applications", icon: FileCheck2 },
  { id: "active-treatments", label: "Active Treatment", icon: Activity },
  { id: "profile", label: "Profile", icon: UserCog },
  { id: "connections", label: "My Doctors", icon: LinkIcon },
  { id: "documents", label: "Documents", icon: Files },
  { id: "education", label: "Education", icon: BookOpen },
  { id: "settings", label: "Settings", icon: Settings },
];


const emptyProfile: ProfileValues = {
  name: "",
  dateOfBirth: "",
  gender: "",
  diagnosis: "",
  cancerStage: "",
  state: "",
  city: "",
  contact: "",
  email: "",
  bloodGroup: "",
  allergies: "",
  currentMedications: "",
  emergencyContact: "",
  emergencyContactName: "",
  emergencyContactRelation: "",
  documentPath: "",
  extractedInfo: "",
};

const profileStorageKey = (email: string) => `shaktipeeth-patient-profile:${email.trim().toLowerCase()}`;

const loadSavedProfile = (email: string): ProfileValues | null => {
  try {
    const raw = localStorage.getItem(profileStorageKey(email));
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as Partial<ProfileValues>;
    return {
      ...emptyProfile,
      ...parsed,
      email: email.trim().toLowerCase(),
    };
  } catch {
    return null;
  }
};

const saveProfileToStorage = (profile: ProfileValues) => {
  try {
    localStorage.setItem(profileStorageKey(profile.email), JSON.stringify(profile));
  } catch {
    // Ignore storage failures (private browsing, quota, etc.)
  }
};

export function PatientPortal() {
  const {
    applications,
    applyToTrial,
    highContrast,
    language,
    login,
    logout,
    setLanguage,
    showToast,
    submitPatientRegistration,
    verifyEmailCode,
    resendVerificationCode,
    toggleHighContrast,
    trials,
    user,
  } = useApp();

  const navigate = useNavigate();
  const routerLocation = useLocation();

  const [loading, setLoading] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<PortalTab>("dashboard");
  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null);
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [doctorCodeInput, setDoctorCodeInput] = useState("");
  const [doctorConnections, setDoctorConnections] = useState<any[]>([]);
  const [consentRequests, setConsentRequests] = useState<any[]>([]);
  const [advocateCodeInput, setAdvocateCodeInput] = useState("");
  const [advocateConnections, setAdvocateConnections] = useState<any[]>([]);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [activeTreatments, setActiveTreatments] = useState<any[]>([]);
  const [doctorRecommendations, setDoctorRecommendations] = useState<any[]>([]);

  useEffect(() => {
    let active = true;
    async function loadData() {
      if (!user) return;
      try {
        const conns = await fetchPatientDoctorConnectionsForPatient(user.email);
        if (active) setDoctorConnections(conns);
      } catch (e) {
        console.error("Error loading doctor connections:", e);
      }
      try {
        const consents = await fetchPatientConsentRequests(user.email);
        if (active) setConsentRequests(consents);
      } catch (e) {
        console.error("Error loading consent requests:", e);
      }
      try {
        const advConns = await fetchPatientAdvocateConnectionsForPatient(user.email);
        if (active) setAdvocateConnections(advConns);
      } catch (e) {
        console.error("Error loading advocate connections:", e);
      }
      try {
        const recs = await fetchDoctorRecommendationsForPatient(user.email);
        if (active) setDoctorRecommendations(recs);
      } catch (e) {
        console.error("Error loading doctor recommendations:", e);
      }
    }
    if (activeTab === "connections" || activeTab === "dashboard") {
       void loadData();
    }
    
    async function loadEnrollments() {
      if (!user) return;
      try {
        const data = await fetchPatientApplications(user.email);
        if (active) setEnrollments(data);
      } catch (e) {
        console.error("Error loading patient enrollments:", e);
      }
    }
    if (activeTab === "applications" || activeTab === "dashboard") {
      void loadEnrollments();
    }

    async function loadActiveTreatments() {
      if (!user) return;
      try {
        const data = await fetchPatientActiveTreatments(user.email);
        if (active) setActiveTreatments(data);
      } catch (e) {
        console.error("Error loading active treatments:", e);
      }
    }
    if (activeTab === "active-treatments" || activeTab === "dashboard") {
      void loadActiveTreatments();
    }
    return () => { active = false; };
  }, [user, activeTab]);

  async function handleInviteDoctor() {
    if (!user || !doctorCodeInput) return;
    try {
      await inviteDoctorByCode(user.email, doctorCodeInput);
      showToast("Connection request sent to doctor", "success");
      setDoctorCodeInput("");
      const conns = await fetchPatientDoctorConnectionsForPatient(user.email);
      setDoctorConnections(conns);
    } catch (e: any) {
      showToast(e.message || "Failed to send connection request", "error");
    }
  }

  const handleDisconnectAdvocate = async (connectionId: string) => {
    if (!user) return;
    try {
      await disconnectAdvocateConnection(connectionId, user.email);
      showToast("Disconnected from Advocate.", "success");
      const advConns = await fetchPatientAdvocateConnectionsForPatient(user.email);
      setAdvocateConnections(advConns);
    } catch (e: any) {
      showToast(e.message || "Failed to disconnect.", "error");
    }
  };

  async function handleInviteAdvocate() {
    if (!user || !advocateCodeInput) return;
    try {
      await inviteAdvocateByCode(user.email, advocateCodeInput);
      showToast("Connection request sent to patient advocate", "success");
      setAdvocateCodeInput("");
      const advConns = await fetchPatientAdvocateConnectionsForPatient(user.email);
      setAdvocateConnections(advConns);
    } catch (e: any) {
      showToast(e.message || "Failed to send advocate connection request", "error");
    }
  }

  async function handleConsentStatus(id: string, status: "approved" | "declined") {
    try {
      await updateConsentStatus(id, status);
      showToast(`Consent ${status}`, "success");
      if (user) {
         const consents = await fetchPatientConsentRequests(user.email);
         setConsentRequests(consents);
      }
    } catch (e) {
      showToast("Failed to update consent", "error");
    }
  }
  
  const [selectedTrial, setSelectedTrial] = useState<Trial | null>(null);
  const [documentName, setDocumentName] = useState("");
  const [documentDataUrl, setDocumentDataUrl] = useState<string>(() => {
    return localStorage.getItem("doc_content_latest") || "";
  });
  const [approvalLetterName, setApprovalLetterName] = useState("");

  const processUploadedFile = async (file: File) => {
    showToast(`Uploading ${file.name}...`, "info");
    
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      if (dataUrl) {
        setDocumentDataUrl(dataUrl);
        try {
          localStorage.setItem("doc_content_latest", dataUrl);
          localStorage.setItem("doc_name_latest", file.name);
        } catch (err) {
          console.warn("Storage quota limit reached for local file cache", err);
        }
      }
    };
    reader.readAsDataURL(file);

    let path = file.name;
    try {
      const uploadedPath = await uploadDocument(file);
      if (uploadedPath) path = uploadedPath;
    } catch (e) {
      console.warn("Supabase upload notice:", e);
    }
    
    setDocumentName(file.name);
    showToast("Medical document uploaded securely. Analyzing...", "info");
    
    const extracted = await extractMedicalInfo(file.name, profile.diagnosis || "");
    const newProfile = { ...profile, documentPath: path, extractedInfo: extracted };
    setProfile(newProfile);
    saveProfile(newProfile);
    
    showToast("Document analysis complete.", "success");
    return path;
  };

  const handleDownloadDocument = async (path: string, preferredName?: string) => {
    try {
      showToast("Preparing document download...", "info");
      const name = preferredName || documentName || localStorage.getItem("doc_name_latest") || (path ? path.split("/").pop() : "") || "Medical_Record.pdf";
      let downloadUrl = documentDataUrl || localStorage.getItem("doc_content_latest");
      
      if (!downloadUrl && path) {
        if (path.startsWith("blob:") || path.startsWith("data:") || path.startsWith("http")) {
          downloadUrl = path;
        } else {
          const blob = await downloadDocumentBlob(path);
          if (blob) {
            downloadUrl = URL.createObjectURL(blob);
          } else {
            const pubUrl = await getDocumentUrl(path);
            if (pubUrl) downloadUrl = pubUrl;
          }
        }
      }

      if (!downloadUrl) {
        const reportText = `SHAKTIPEETH CLINICAL TRIALS CONSORTIUM
================================================
PATIENT MEDICAL REPORT SUMMARY
================================================
Document Name: ${name}
Patient Name: ${profile.name || user?.name || "Patient"}
Diagnosis: ${profile.diagnosis || "Not specified"}
State/City: ${profile.state || ""}, ${profile.city || ""}
Contact: ${profile.contact || ""}

------------------------------------------------
AI EXTRACTED INSIGHTS:
------------------------------------------------
${profile.extractedInfo || "Document processed and stored securely."}

Generated on: ${new Date().toLocaleString()}
`;
        const blob = new Blob([reportText], { type: "text/plain;charset=utf-8" });
        downloadUrl = URL.createObjectURL(blob);
      }

      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast("Download started successfully!", "success");
    } catch (err: any) {
      console.error("Download error:", err);
      showToast("Failed to download document: " + (err.message || "Unknown error"), "error");
    }
  };

  const handleViewDocument = async (path: string, preferredName?: string) => {
    // Open synchronously so the browser does not block the viewer after the
    // asynchronous storage URL lookup below.
    const viewer = window.open("", "_blank");
    if (!viewer) {
      showToast("Please allow popups to view the document.", "error");
      return;
    }

    try {
      showToast("Opening document viewer...", "info");
      let documentUrl: string | null = null;

      // Use a signed URL directly. This lets the Office web viewer render DOCX,
      // XLSX, and PPTX files instead of making the browser download them.
      if (path && !path.startsWith("blob:") && !path.startsWith("data:") && !path.startsWith("http")) {
        try {
          documentUrl = await getDocumentUrl(path);
        } catch (e) {
          console.warn("Supabase fetch failed, falling back to local cache:", e);
        }
      } else if (path && (path.startsWith("blob:") || path.startsWith("http"))) {
        documentUrl = path;
      }

      // Strategy 2: Fall back to localStorage cache; convert data: URL -> blob URL (browsers block window.open with data: URLs)
      if (!documentUrl) {
        const dataUrl = documentDataUrl || localStorage.getItem("doc_content_latest");
        if (dataUrl && dataUrl.startsWith("data:")) {
          const res = await fetch(dataUrl);
          const blob = await res.blob();
          documentUrl = URL.createObjectURL(blob);
        } else if (dataUrl) {
          documentUrl = dataUrl;
        }
      }

      if (documentUrl) {
        viewer.location.replace(getDocumentPreviewUrl(documentUrl, preferredName || path));
      } else {
        viewer.close();
        showToast("Could not open the document viewer.", "error");
      }
    } catch (err: any) {
      viewer.close();
      console.error("View error:", err);
      showToast("Failed to open the document viewer.", "error");
    }
  };

  const handleRemoveDocument = () => {
    if (window.confirm("Are you sure you want to remove this medical report?")) {
      const updated = { ...profile, documentPath: "", extractedInfo: "" };
      setProfile(updated);
      saveProfile(updated);
      setDocumentName("");
      setDocumentDataUrl("");
      localStorage.removeItem("doc_content_latest");
      localStorage.removeItem("doc_name_latest");
      showToast("Medical document deleted.", "info");
    }
  };
  const [fontScale, setFontScale] = useState(100);
  const [notifications, setNotifications] = useState({ email: true, sms: true, appointment: true });
  const [search, setSearch] = useState("");
  const [phase, setPhase] = useState<TrialPhase | "All">("All");
  const [status, setStatus] = useState<TrialStatus | "All">("All");
  const [location, setLocation] = useState("All");
  const [profile, setProfile] = useState<ProfileValues>(emptyProfile);
  const [portalApplications, setPortalApplications] = useState<PortalApplication[]>([]);
  const [hideCompleteProfile, setHideCompleteProfile] = useState(false);
  const [hideCompleteBanner, setHideCompleteBanner] = useState(false);
  const applicationFormRef = useRef<HTMLFormElement | null>(null);

  const isPatient = user?.role === "Patient";
  const bodyScaleStyle = { fontSize: `${fontScale}%` };

  const registrationForm = useForm<RegistrationValues>({
    resolver: zodResolver(registrationSchema),
    mode: "onTouched",
    defaultValues: { gender: "", state: "", consent: false },
  });


  const loginForm = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: "onTouched",
  });
  const profileForm = useForm<ProfileValues>({ resolver: zodResolver(profileSchema), values: profile });
  const applicationForm = useForm<ApplicationValues>({
    resolver: zodResolver(applicationSchema),
    defaultValues: { consent: false },
  });

  useEffect(() => {
    const isDashboardPath = routerLocation.pathname === "/patient-dashboard";
    const isPortalPath = routerLocation.pathname === "/patient-portal";

    if (user && user.role === "Patient") {
      if (isPortalPath) {
        navigate("/patient-dashboard", { replace: true });
      }
    } else {
      if (isDashboardPath) {
        navigate("/patient-portal", { replace: true });
      }
    }
  }, [user, routerLocation.pathname, navigate]);

  useEffect(() => {
    let active = true;
    if (isPatient && user) {
      const cleanEmail = user.email.trim().toLowerCase();
      // 1. Immediately load local profile so UI renders immediately without flashing blank
      const savedLocal = loadSavedProfile(cleanEmail);
      if (savedLocal) {
        const initial = { ...savedLocal, name: user.name, email: cleanEmail };
        setProfile(initial);
        profileForm.reset(initial);
      } else {
        const initial = { ...emptyProfile, name: user.name, email: cleanEmail };
        setProfile(initial);
        profileForm.reset(initial);
      }

      // 2. Fetch authoritative profile from Supabase DB
      fetchPatientBookmarks().then(setBookmarks).catch(console.error);
      fetchPatientProfile().then((saved: any) => {
        if (active && saved) {
          setProfile((p) => {
            const merged: ProfileValues = { ...p, name: user.name, email: cleanEmail };
            if (saved.dateOfBirth) merged.dateOfBirth = saved.dateOfBirth;
            if (saved.gender) merged.gender = saved.gender;
            if (saved.contact) merged.contact = saved.contact;
            if (saved.state) merged.state = saved.state;
            if (saved.city) merged.city = saved.city;
            if (saved.bloodGroup) merged.bloodGroup = saved.bloodGroup;
            if (saved.allergies) merged.allergies = saved.allergies;
            if (saved.currentMedications) merged.currentMedications = saved.currentMedications;
            if (saved.emergencyContactName) merged.emergencyContactName = saved.emergencyContactName;
            if (saved.emergencyContact) merged.emergencyContact = saved.emergencyContact;
            if (saved.emergencyContactRelation) merged.emergencyContactRelation = saved.emergencyContactRelation;
            
            // Diagnosis: authoritative DB value wins; if DB has diagnosis, use it.
            // If DB diagnosis is empty but local snapshot had one, keep local and sync to DB.
            if (saved.diagnosis) {
              merged.diagnosis = saved.diagnosis;
            } else if (p.diagnosis) {
              merged.diagnosis = p.diagnosis;
              savePatientProfile({
                name: user.name,
                email: cleanEmail,
                dateOfBirth: merged.dateOfBirth,
                gender: merged.gender,
                contactNumber: merged.contact,
                state: merged.state,
                city: merged.city,
                diagnosis: p.diagnosis,
                cancerStage: merged.cancerStage,
                bloodGroup: merged.bloodGroup || "",
                allergies: merged.allergies || "",
                currentMedications: merged.currentMedications || "",
                emergencyContactName: merged.emergencyContactName || user.name,
                emergencyContactPhone: merged.emergencyContact || "",
                emergencyContactRelation: merged.emergencyContactRelation || "Contact",
              }).catch(console.error);
            }

            if (saved.cancerStage) merged.cancerStage = saved.cancerStage;
            if (saved.documentPath) merged.documentPath = saved.documentPath;
            if (saved.extractedInfo) merged.extractedInfo = saved.extractedInfo;
            
            saveProfileToStorage(merged);
            profileForm.reset(merged);
            return merged;
          });
          if (saved.documentPath) {
            const originalName = localStorage.getItem("doc_name_latest");
            setDocumentName(originalName || saved.documentPath.split('/').pop() || "Uploaded Document");
          }
        }
      }).catch(console.error);

      const savedDocName = localStorage.getItem("doc_name_latest");
      if (savedDocName) setDocumentName(savedDocName);
      setApprovalLetterName("");
      setSelectedTrial(null);
      setPortalApplications([]);
    }
    return () => { active = false; };
  }, [isPatient, user?.email, user?.name]);

  const states = Array.from(new Set(trials.map((trial) => trial.state)));

  const visibleTrials = useMemo(() => {
    const query = search.trim().toLowerCase();
    return trials.filter((trial) => {
      const matchesQuery =
        query.length === 0 ||
        [trial.title, trial.area, trial.location, trial.state, trial.sites?.join(" "), trial.description].some((value) =>
          value ? value.toLowerCase().includes(query) : false,
        );
      return matchesQuery && (phase === "All" || trial.phase === phase) && (status === "All" || trial.status === status) && (location === "All" || trial.state === location);
    });
  }, [location, phase, search, status, trials]);

  const onRegister = async (values: RegistrationValues) => {
    setLoading(true);
    const age = calculateAge(values.dateOfBirth);
    const result = await submitPatientRegistration({
      name: values.name,
      dateOfBirth: values.dateOfBirth,
      gender: values.gender,
      state: values.state,
      city: values.city,
      contact: values.contact,
      email: values.email,
      consent: values.consent,
      password: values.password,
      age,
    });
    if (result.ok) {
      const profileValues: ProfileValues = {
        name: values.name,
        dateOfBirth: values.dateOfBirth,
        gender: values.gender,
        diagnosis: "",
        cancerStage: "",
        state: values.state,
        city: values.city,
        contact: values.contact,
        email: values.email,
        emergencyContact: "",
      };

      setProfile(profileValues);
      saveProfileToStorage(profileValues);

      if (result.needsEmailVerification) {
        setPendingVerificationEmail(values.email);
        setLoading(false);
        return;
      }

      try {
        await savePatientProfile({
          name: values.name,
          email: values.email,
          dateOfBirth: values.dateOfBirth,
          gender: values.gender,
          contactNumber: values.contact,
          state: values.state,
          city: values.city,
          bloodGroup: "",
          allergies: "",
          currentMedications: "",
          emergencyContactName: values.name,
          emergencyContactPhone: values.contact,
          emergencyContactRelation: "Self",
          diagnosis: "",
          cancerStage: "",
          documentPath: "",
          extractedInfo: ""
        });
      } catch (err: any) {
        console.warn("Initial profile record sync warning:", err.message);
      }

      registrationForm.reset();
      navigate("/patient-dashboard", { state: { isNewUser: true } });
    }
    setLoading(false);
  };

  const onLogin = async (values: LoginValues) => {
    setLoginLoading(true);
    const ok = await login(values.email, values.password, "Patient");
    if (ok) {
      navigate("/patient-dashboard");
    }
    setLoginLoading(false);
  };

  const toggleBookmark = async (trialId: string) => {
    const isNowBookmarked = !bookmarks.includes(trialId);
    setBookmarks((current) => (isNowBookmarked ? [trialId, ...current] : current.filter((id) => id !== trialId)));
    showToast(isNowBookmarked ? "Trial saved for later." : "Trial removed from saved list.", "info");
    try {
      await toggleTrialBookmark(trialId, isNowBookmarked);
    } catch (e) {
      console.error("Failed to persist bookmark", e);
      // Revert on failure
      setBookmarks((current) => (!isNowBookmarked ? [trialId, ...current] : current.filter((id) => id !== trialId)));
      showToast("Could not save to network.", "error");
    }
  };

  const startApplication = (trial: Trial) => {
    navigate(`/clinical-trials/${trial.id}`);
  };

  const submitApplication = async (values: ApplicationValues) => {
    if (!selectedTrial) {
      return;
    }

    const saved = await applyToTrial(selectedTrial);
    if (!saved) {
      return;
    }
    const alreadyExists = portalApplications.some((application) => application.trialId === selectedTrial.id && application.status !== "Withdrawn");
    if (!alreadyExists) {
      setPortalApplications((current) => [
        {
          id: `${Date.now()}-${selectedTrial.id}`,
          trialId: selectedTrial.id,
          trialTitle: selectedTrial.title,
          hospital: selectedTrial.sites[0],
          status: "Submitted",
          submittedAt: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
          appointment: "To be scheduled after investigator review",
          investigator: selectedTrial.principalInvestigator,
          lastUpdate: `Doctor details recorded for ${values.doctorName}. Approval letter ${approvalLetterName || "not uploaded yet"}.`,
        },
        ...current,
      ]);
    }
    setSelectedTrial(null);
    setActiveTab("applications");
    showToast("Application submitted with digital consent.", "success");
  };

  const withdrawApplication = async (applicationId: string) => {
    setPortalApplications((current) =>
      current.map((application) =>
        application.id === applicationId
          ? { ...application, status: "Withdrawn", lastUpdate: "You withdrew this application. The patient navigation team has been notified." }
          : application,
      ),
    );
    // Also update enrollments list
    setEnrollments((current: any[]) =>
      current.map((e: any) => e.id === applicationId ? { ...e, status: "Withdrawn" } : e)
    );
    try {
      await updateApplicationStatus(applicationId, "Withdrawn");
      showToast("Application withdrawn and saved.", "info");
    } catch (e) {
      console.error("Failed to save withdrawal:", e);
      showToast("Application withdrawn locally, but network save failed.", "error");
    }
  };

  const saveProfile = async (values: ProfileValues, isAutoSave = false) => {
    const userEmail = (values.email || user?.email || "").trim().toLowerCase();
    const userName = values.name || user?.name || (userEmail ? userEmail.split("@")[0] : "Patient");
    const mergedValues: ProfileValues = {
      ...values,
      email: userEmail,
      name: userName,
    };
    setProfile(mergedValues);
    if (userEmail) {
      saveProfileToStorage(mergedValues);
    }
    profileForm.reset(mergedValues);
    try {
      await savePatientProfile({ 
        name: mergedValues.name,
        email: userEmail,
        dateOfBirth: mergedValues.dateOfBirth,
        gender: mergedValues.gender,
        contactNumber: mergedValues.contact,
        state: mergedValues.state,
        city: mergedValues.city,
        bloodGroup: mergedValues.bloodGroup || "", 
        allergies: mergedValues.allergies || "", 
        currentMedications: mergedValues.currentMedications || "",
        emergencyContactName: mergedValues.emergencyContactName || mergedValues.name, 
        emergencyContactPhone: mergedValues.emergencyContact || "", 
        emergencyContactRelation: mergedValues.emergencyContactRelation || "Contact",
        diagnosis: mergedValues.diagnosis || "", 
        cancerStage: mergedValues.cancerStage || "",
        documentPath: mergedValues.documentPath || "", 
        extractedInfo: mergedValues.extractedInfo || ""
      });
      if (isAutoSave !== true) {
        showToast("Profile updated safely.", "success");
      }
    } catch (e: any) {
      console.error(e);
      if (!isAutoSave) {
        showToast("Could not save to network: " + (e.message || "Unknown error"), "error");
      }
    }
  };

  // Debounced auto-save for profile form
  const formValues = profileForm.watch();
  const isFormDirty = profileForm.formState.isDirty;
  useEffect(() => {
    // Only auto-save if the user has explicitly edited the form (isDirty)
    if (!user || !isFormDirty || (!formValues.name && !formValues.email && !formValues.diagnosis)) return;
    
    const timer = setTimeout(() => {
      saveProfile(formValues as ProfileValues, true);
    }, 1500);
    return () => clearTimeout(timer);
  }, [formValues, isFormDirty, user]);




  const contactInvestigator = (application: PortalApplication) => {
    showToast(`Secure message opened for ${application.investigator}.`, "info");
  };

  const suggestedTrials = useMemo(() => {
    const diagnosis = (profile.diagnosis || "").trim().toLowerCase();
    const extracted = (profile.extractedInfo || "").trim().toLowerCase();
    
    if (!diagnosis && !extracted) {
      return trials.filter((trial) => trial.status === "Recruiting").slice(0, 3);
    }

    const matches = trials.filter((trial) => {
      const trialText = [trial.title, trial.area, trial.description, trial.eligibility, trial.fullDescription].join(" ").toLowerCase();
      // Score based on diagnosis matching
      let score = 0;
      if (diagnosis && trialText.includes(diagnosis)) score += 5;
      
      // Look for extracted info keywords
      if (extracted) {
         const keywords = extracted.split(/[\s,.]+/).filter(k => k.length > 4);
         keywords.forEach(kw => {
           if (trialText.includes(kw)) score += 1;
         });
      }
      return score > 0;
    }).sort((a, b) => {
       // Just a simple way to prioritize matches, but returning anything with score > 0 is fine
       return 0; // The actual scoring can be used here for sorting
    });

    return (matches.length > 0 ? matches : trials).slice(0, 3);
  }, [profile.diagnosis, profile.extractedInfo, trials]);

  if (isPatient) {
    // All records from fetchPatientApplications are already scoped to this patient's email.
    // Patients cannot self-submit trials - only doctors do. So show all enrollments.
    const doctorApplications = enrollments;
    const activeApplications = doctorApplications.filter((e: any) => e.status !== "Withdrawn");
    const savedTrials = trials.filter((trial) => bookmarks.includes(trial.id));

    return (
      <main style={bodyScaleStyle}>
        <section className="border-b border-[#DED8CB] bg-[#FCFAF6] py-8 px-4">
          <div className="container-page">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 pb-6 border-b border-[#DED8CB]/60">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">
                  Patient Navigation Portal
                </p>
                <h1 className="mt-1 font-serif text-2xl md:text-3xl font-medium tracking-tight text-[#242522]">
                  Welcome, {profile.name}
                </h1>
                <p className="mt-1 text-xs text-[#6F7068]">
                  Track trial applications, manage clinical documents, explore protocol matches, and maintain consent preferences.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                {[
                  { label: "Active Applications", value: activeApplications.length },
                  { label: "Saved Trials", value: bookmarks.length },
                  { label: "Active Treatments", value: activeTreatments.length },
                ].map((item) => (
                  <div key={item.label} className="rounded-xl border border-[#DED8CB] bg-[#FAF8F5] px-4 py-2.5 min-w-[120px]">
                    <p className="font-serif text-xl font-medium text-[#242522]">{item.value}</p>
                    <p className="text-[11px] font-medium text-[#6F7068]">{item.label}</p>
                  </div>
                ))}
              </div>
            </div>

            <nav className="mt-4 flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide" aria-label="Patient portal sections">
              {tabItems.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                    activeTab === id
                      ? "bg-[#242522] text-[#FCFAF6] shadow-xs"
                      : "border border-[#DED8CB] bg-[#FAF8F5] text-[#6F7068] hover:text-[#242522] hover:bg-[#EEEAE0]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 stroke-[1.75]" aria-hidden="true" />
                  {label}
                </button>
              ))}
            </nav>
          </div>
        </section>

        <section className="py-8 bg-[#F6F3EC] min-h-screen">
          <div className="container-page">
            {activeTab === "dashboard" && (
              <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
                {(!profile.diagnosis || (!documentName && !profile.documentPath)) && !hideCompleteProfile && (
                  <div className="lg:col-span-2 contrast-panel rounded-md border-2 border-teal bg-teal/5 p-6 shadow-sm relative">
                    <button type="button" onClick={() => { setHideCompleteProfile(true); setHideCompleteBanner(false); }} className="absolute top-4 right-4 text-slate-400 hover:text-navy">
                      <XCircle className="h-5 w-5" aria-hidden="true" />
                    </button>
                    <div className="flex items-center gap-3 mb-4">
                      <UserCog className="h-6 w-6 text-teal" />
                      <h2 className="text-xl font-bold text-navy">Complete Your Profile</h2>
                    </div>
                    <div className="grid gap-6 md:grid-cols-2">
                      <label className="block">
                        <span className="form-label text-navy">Diagnosis</span>
                        <p className="text-xs text-slate-600 mb-2">Select if known — this helps us show relevant trials immediately. You can update this anytime.</p>
                        {(() => {
                          const bannerDiagnosis = parseDiagnosisValue(profile.diagnosis);
                          return (
                            <>
                              <select
                                className="form-field w-full"
                                value={bannerDiagnosis.selectedOption}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  const newDiag = formatDiagnosisForStorage(val, bannerDiagnosis.customText);
                                  const newProfile = { ...profile, diagnosis: newDiag, email: user?.email || profile.email };
                                  setProfile(newProfile);
                                  profileForm.setValue("diagnosis", newDiag, { shouldDirty: false });
                                  void saveProfile(newProfile);
                                }}
                              >
                                <option value="">Select Diagnosis</option>
                                {bannerDiagnosis.isLegacy && (
                                  <option value={bannerDiagnosis.selectedOption}>
                                    {bannerDiagnosis.selectedOption} (Legacy)
                                  </option>
                                )}
                                {CANCER_TYPES.map((item) => (
                                  <option key={item} value={item}>{item}</option>
                                ))}
                              </select>
                              {bannerDiagnosis.isOther && (
                                <div className="mt-2">
                                  <input
                                    type="text"
                                    placeholder="Please specify cancer type (optional)..."
                                    className="form-field w-full text-sm bg-white"
                                    value={bannerDiagnosis.customText}
                                    onChange={(e) => {
                                      const newDiag = formatDiagnosisForStorage(OTHER_CANCER_LABEL, e.target.value);
                                      const newProfile = { ...profile, diagnosis: newDiag, email: user?.email || profile.email };
                                      setProfile(newProfile);
                                      profileForm.setValue("diagnosis", newDiag, { shouldDirty: false });
                                      void saveProfile(newProfile);
                                    }}
                                  />
                                </div>
                              )}
                            </>
                          );
                        })()}
                      </label>
                      <label className="block">
                        <span className="form-label text-navy">Medical history document</span>
                        <p className="text-xs text-slate-600 mb-2">Upload relevant medical records to strengthen future trial applications. You can also add this later when expressing interest in a specific trial.</p>
                        <input className="form-field w-full bg-white" type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) {
                            processUploadedFile(file);
                          }
                        }} />
                        {documentName && (
                          <div className="mt-3 flex items-center gap-4">
                            <p className="text-sm font-semibold text-teal">Uploaded: {documentName}</p>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                handleViewDocument(profile.documentPath || "", documentName);
                              }}
                              className="text-sm font-bold text-navy hover:text-teal underline underline-offset-2 flex items-center gap-1"
                            >
                              <Eye className="h-4 w-4" /> View Document
                            </button>
                          </div>
                        )}
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const targetProfile = { ...profile, email: user?.email || profile.email };
                        await saveProfile(targetProfile);
                        setHideCompleteProfile(true);
                      }}
                      className="focus-ring mt-6 rounded-md bg-teal px-5 py-3 font-bold text-white hover:bg-navy"
                    >
                      Save Profile
                    </button>
                  </div>
                )}
                {(!profile.diagnosis || (!documentName && !profile.documentPath)) && hideCompleteProfile && !hideCompleteBanner && (
                  <div className="lg:col-span-2 flex items-center justify-between gap-4 contrast-panel rounded-md border border-gold bg-gold/10 p-4 shadow-sm relative pr-12">
                     <button type="button" onClick={() => setHideCompleteBanner(true)} className="absolute top-4 right-4 text-slate-400 hover:text-navy">
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <p className="font-semibold text-navy">
                      Your profile is {(!profile.diagnosis && !documentName) ? "50" : "75"}% complete — <button type="button" onClick={() => setHideCompleteProfile(false)} className="text-teal underline underline-offset-2 hover:text-navy">add {!profile.diagnosis ? "diagnosis info" : "medical records"}</button> to see personalized trial matches.
                    </p>
                  </div>
                )}
                <div className="space-y-6">
                  <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between gap-4">
                      <h2 className="text-2xl font-bold text-navy">Application timeline</h2>
                      <button type="button" onClick={() => setActiveTab("applications")} className="focus-ring font-bold text-teal hover:text-navy">
                        View all
                      </button>
                    </div>
                    <div className="mt-5 space-y-4">
                      {activeApplications.length > 0 ? (
                        activeApplications.map((app: any) => {
                          const { displayLabel, activeIndex, isTerminal } = getPatientStatusInfo(app.status);
                          return (
                            <article key={app.id} className="rounded-xl border border-slate-200 p-4 bg-slate-50 shadow-xs">
                              <div className="flex justify-between items-start gap-3 flex-wrap">
                                <div>
                                  <h3 className="font-bold text-navy">{app.trialTitle}</h3>
                                  <p className="text-sm text-slate-600 mt-1">Submitted by: Dr. {app.doctorName || app.applicantEmail || "Your Doctor"}</p>
                                </div>
                                <span className={`inline-flex rounded-full px-3 py-1 text-sm font-bold ${
                                  displayLabel === "Enrolled" ? "bg-emerald-100 text-emerald-800" :
                                  displayLabel === "Not Selected" ? "bg-red-100 text-red-800" :
                                  displayLabel === "Withdrawn" ? "bg-slate-100 text-slate-600" :
                                  "bg-amber-100 text-amber-800"
                                }`}>{displayLabel}</span>
                              </div>
                              <div className="mt-3 grid gap-2 grid-cols-2 md:grid-cols-4">
                                {progressSteps.map((step, idx) => (
                                  <div
                                    key={step}
                                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold text-center ${
                                      !isTerminal && idx <= activeIndex
                                        ? "border-teal bg-teal/10 text-teal font-extrabold"
                                        : "border-slate-200 bg-white text-slate-400"
                                    }`}
                                  >
                                    {step}
                                  </div>
                                ))}
                              </div>
                            </article>
                          );
                        })
                      ) : (
                        <p className="rounded-md bg-mist p-4 text-slate-700">
                          No trial applications yet. Your doctor will submit trials on your behalf.
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="text-2xl font-bold text-navy">Notifications</h2>
                    <div className="mt-4 grid gap-3">
                      {activeApplications.length > 0 ? (
                        activeApplications.map((app: any) => (
                          <div key={app.id} className="flex gap-3 rounded-md bg-mist p-4 text-slate-700">
                            <Bell className="mt-1 h-5 w-5 shrink-0 text-teal" aria-hidden="true" />
                            <p>Application for <strong>{app.trialTitle}</strong> is currently <strong>{getPatientStatusInfo(app.status).displayLabel}</strong>.</p>
                          </div>
                        ))
                      ) : (
                        <p className="rounded-md bg-mist p-4 text-slate-700">No notifications yet.</p>
                      )}
                    </div>
                  </div>
                </div>
                <div className="space-y-6">
                  <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                      <div>
                        <h2 className="text-2xl font-bold text-navy">Patient Details & Snapshot</h2>
                        <p className="text-xs text-slate-500 mt-1">Verified Clinical & Demographic Information</p>
                      </div>
                      <button type="button" onClick={() => setActiveTab("profile")} className="focus-ring rounded-md bg-teal px-3 py-1.5 text-sm font-bold text-white hover:bg-navy transition">
                        Edit Profile
                      </button>
                    </div>

                    <div className="mt-5 space-y-4 text-slate-700">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="rounded-md bg-mist p-3 border border-slate-100">
                          <dt className="text-xs font-bold uppercase tracking-wide text-teal">Age & Gender</dt>
                          <dd className="mt-1 font-semibold text-navy">
                            {profile.dateOfBirth ? `${calculateAge(profile.dateOfBirth)} Yrs (${profile.gender || "Not specified"})` : (profile.gender || "Not added yet")}
                          </dd>
                        </div>

                        <div className="rounded-md bg-mist p-3 border border-slate-100">
                          <dt className="text-xs font-bold uppercase tracking-wide text-teal">Blood Group</dt>
                          <dd className="mt-1 font-semibold text-navy">
                            {profile.bloodGroup ? (
                              <span className="inline-block px-2.5 py-0.5 bg-rose-100 text-rose-800 rounded font-bold text-sm">{profile.bloodGroup}</span>
                            ) : (
                              "Not added yet"
                            )}
                          </dd>
                        </div>

                        <div className="rounded-md bg-mist p-3 border border-slate-100">
                          <dt className="text-xs font-bold uppercase tracking-wide text-teal">Primary Diagnosis</dt>
                          <dd className="mt-1 font-semibold text-navy">{profile.diagnosis || "Not specified"}</dd>
                        </div>
                          
                        <div className="rounded-md bg-mist p-3 border border-slate-100">
                          <dt className="text-xs font-bold uppercase tracking-wide text-teal">Cancer Stage</dt>
                          <dd className="mt-1 font-semibold text-navy">{profile.cancerStage || "Not specified"}</dd>
                        </div>


                        <div className="rounded-md bg-mist p-3 border border-slate-100">
                          <dt className="text-xs font-bold uppercase tracking-wide text-teal">Location</dt>
                          <dd className="mt-1 font-semibold text-navy">
                            {profile.city ? `${profile.city}, ${profile.state}` : profile.state || "Not added yet"}
                          </dd>
                        </div>

                        <div className="rounded-md bg-mist p-3 border border-slate-100">
                          <dt className="text-xs font-bold uppercase tracking-wide text-teal">Current Medications</dt>
                          <dd className="mt-1 font-semibold text-navy">{profile.currentMedications || "None specified"}</dd>
                        </div>

                        <div className="rounded-md bg-mist p-3 border border-slate-100">
                          <dt className="text-xs font-bold uppercase tracking-wide text-teal">Known Allergies</dt>
                          <dd className="mt-1 font-semibold text-navy">{profile.allergies || "None declared"}</dd>
                        </div>

                        <div className="rounded-md bg-mist p-3 border border-slate-100">
                          <dt className="text-xs font-bold uppercase tracking-wide text-teal">Contact Phone & Email</dt>
                          <dd className="mt-1 font-semibold text-navy text-sm">
                            <p>{profile.contact || "No phone added"}</p>
                            <p className="text-xs text-slate-500 font-normal">{profile.email}</p>
                          </dd>
                        </div>

                        <div className="rounded-md bg-mist p-3 border border-slate-100">
                          <dt className="text-xs font-bold uppercase tracking-wide text-teal">Emergency Contact</dt>
                          <dd className="mt-1 font-semibold text-navy text-sm">
                            {profile.emergencyContactName ? (
                              <>
                                <p>{profile.emergencyContactName} ({profile.emergencyContactRelation || "Relative"})</p>
                                <p className="text-xs text-slate-500 font-normal">{profile.emergencyContact}</p>
                              </>
                            ) : (
                              profile.emergencyContact || "Not added yet"
                            )}
                          </dd>
                        </div>
                      </div>

                      <div className="p-3 border border-teal/30 rounded-md bg-teal/5 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wide text-teal">Uploaded Medical Report</p>
                          <p className="font-semibold text-navy text-sm mt-0.5">
                            {profile.documentPath ? (profile.documentPath.split('/').pop() || documentName || "Uploaded Document") : "No document uploaded"}
                          </p>
                        </div>
                        {profile.documentPath && (
                          <span className="text-xs bg-emerald-100 text-emerald-800 font-bold px-2 py-1 rounded">AI Analyzed</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="text-2xl font-bold text-navy">Saved trials</h2>
                    <div className="mt-4 space-y-3">
                      {savedTrials.length > 0 ? (
                        savedTrials.map((trial) => (
                          <div key={trial.id} className="flex items-center justify-between gap-3 rounded-md border border-slate-200 p-4 hover:border-teal">
                            <div>
                              <p className="font-bold text-navy">{trial.title}</p>
                              <p className="mt-1 text-sm text-slate-600">{trial.sites[0]}</p>
                            </div>
                            <Link
                              to={`/clinical-trials/${trial.id}`}
                              className="shrink-0 text-xs font-bold text-teal hover:text-navy underline underline-offset-2"
                            >
                              View
                            </Link>
                          </div>
                        ))
                      ) : (
                        <p className="rounded-md bg-mist p-4 text-slate-700">No saved trials yet.</p>
                      )}
                    </div>
                  </div>
                  <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="text-2xl font-bold text-navy">Suggested trials for you</h2>
                    <p className="mt-2 text-sm text-slate-600">Based on {profile.diagnosis || "your profile"}.</p>
                    <div className="mt-4 space-y-3">
                      {suggestedTrials.length > 0 ? (
                        suggestedTrials.map((trial) => (
                          <button
                            key={trial.id}
                            type="button"
                            onClick={() => startApplication(trial)}
                            className="focus-ring w-full rounded-md border border-slate-200 p-4 text-left hover:border-teal"
                          >
                            <p className="font-bold text-navy">{trial.title}</p>
                            <p className="mt-1 text-sm text-slate-600">{trial.sites[0]}</p>
                          </button>
                        ))
                      ) : (
                        <p className="rounded-md bg-mist p-4 text-slate-700">No suggestions yet.</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "trials" && (
              <div className="space-y-6">
                <div className="contrast-panel rounded-md border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="grid gap-4 lg:grid-cols-[1.5fr_repeat(3,1fr)]">
                    <label>
                      <span className="form-label">Search by disease, city, phase, hospital</span>
                      <span className="relative block">
                        <Search className="pointer-events-none absolute left-3 top-3.5 h-5 w-5 text-slate-400" aria-hidden="true" />
                        <input value={search} onChange={(event) => setSearch(event.target.value)} className="form-field pl-10" placeholder="Example: lung cancer, Mumbai, Tata" />
                      </span>
                    </label>
                    <label>
                      <span className="form-label">Phase</span>
                      <select value={phase} onChange={(event) => setPhase(event.target.value as TrialPhase | "All")} className="form-field">
                        {["All", "Phase I", "Phase II", "Phase III", "Phase IV"].map((item) => (
                          <option key={item}>{item}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      <span className="form-label">Location</span>
                      <select value={location} onChange={(event) => setLocation(event.target.value)} className="form-field">
                        <option>All</option>
                        {states.map((item) => (
                          <option key={item}>{item}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      <span className="form-label">Status</span>
                      <select value={status} onChange={(event) => setStatus(event.target.value as TrialStatus | "All")} className="form-field">
                        {["All", "Recruiting", "Active"].map((item) => (
                          <option key={item}>{item}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>

                {!selectedTrial ? (
                  <div className="grid gap-5 lg:grid-cols-2">
                  {visibleTrials.map((trial) => (
                    <article key={trial.id} className="contrast-panel rounded-md border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-teal">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <StatusBadge status={trial.status} />
                          <h2 className="mt-3 text-xl font-bold text-navy">{trial.title}</h2>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleBookmark(trial.id)}
                          className={`focus-ring rounded-md border p-3 ${
                            bookmarks.includes(trial.id) ? "border-gold bg-gold/15 text-amber-800" : "border-slate-200 text-teal hover:border-teal"
                          }`}
                          aria-label={bookmarks.includes(trial.id) ? "Remove saved trial" : "Save trial"}
                        >
                          <Bookmark className="h-5 w-5" aria-hidden="true" />
                        </button>
                      </div>
                      <p className="mt-3 text-slate-700">{trial.description}</p>
                      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                        <div className="rounded-md bg-mist p-3">
                          <dt className="font-bold text-navy">Phase</dt>
                          <dd>{trial.phase}</dd>
                        </div>
                        <div className="rounded-md bg-mist p-3">
                          <dt className="font-bold text-navy">Hospital</dt>
                          <dd>{trial.sites[0]}</dd>
                        </div>
                        <div className="rounded-md bg-mist p-3">
                          <dt className="font-bold text-navy">Duration</dt>
                          <dd>6-18 months, depending on screening</dd>
                        </div>
                        <div className="rounded-md bg-mist p-3">
                          <dt className="font-bold text-navy">Risks and benefits</dt>
                          <dd>Reviewed during consent before participation</dd>
                        </div>
                      </dl>
                      <div className="mt-5 flex flex-wrap gap-3">
                        <Link to={`/clinical-trials/${trial.id}`} className="focus-ring inline-flex items-center gap-2 rounded-md border border-slate-300 px-4 py-3 font-bold text-navy hover:border-teal">
                          <Eye className="h-4 w-4" aria-hidden="true" />
                          View details
                        </Link>
                      </div>
                    </article>
                  ))}
                  </div>
                ) : null}
              </div>
            )}

            {activeTab === "applications" && (
              <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-2xl font-bold text-navy">My applications</h2>
                <div className="mt-5 space-y-5">
                  {doctorApplications.length === 0 ? (
                    <p className="rounded-md bg-mist p-4 text-slate-700">No trial applications yet. Your doctor will submit applications on your behalf after discussing suitable trials.</p>
                  ) : (
                    doctorApplications.map((app: any) => {
                      const { displayLabel, activeIndex, isTerminal } = getPatientStatusInfo(app.status);
                      return (
                        <article key={app.id} className="rounded-xl border border-slate-200 p-6 bg-slate-50 shadow-sm">
                          <div className="flex justify-between items-start gap-4 flex-wrap">
                            <div>
                              <h3 className="text-lg font-bold text-navy">{app.trialTitle}</h3>
                              <p className="mt-1 text-sm text-slate-600">Submitted by: Dr. {app.doctorName || app.applicantEmail || "Your Doctor"}</p>
                              <p className="text-sm text-slate-500">Date: {new Date(app.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</p>
                            </div>
                            <div className="flex flex-col items-end gap-2">
                              <span className={`inline-flex rounded-full px-3 py-1 text-sm font-bold ${
                                displayLabel === "Enrolled" ? "bg-emerald-100 text-emerald-800" :
                                displayLabel === "Not Selected" ? "bg-red-100 text-red-800" :
                                displayLabel === "Withdrawn" ? "bg-slate-100 text-slate-600" :
                                "bg-amber-100 text-amber-800"
                              }`}>
                                {displayLabel}
                              </span>
                              {app.status !== "Withdrawn" && (
                                <button
                                  type="button"
                                  onClick={() => void withdrawApplication(app.id)}
                                  className="text-xs font-bold text-red-600 hover:underline"
                                >
                                  Withdraw
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Progress Tracker Stepper */}
                          <div className="mt-5 pt-4 border-t border-slate-200/80">
                            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">Application Progress</p>
                            <div className="grid gap-2 grid-cols-2 md:grid-cols-4">
                              {progressSteps.map((step, idx) => {
                                const isPassed = !isTerminal && idx <= activeIndex;
                                const isCurrent = !isTerminal && idx === activeIndex;
                                return (
                                  <div
                                    key={step}
                                    className={`rounded-lg border p-3 text-xs md:text-sm font-bold text-center transition-all ${
                                      isPassed
                                        ? "border-teal bg-teal/10 text-teal shadow-xs"
                                        : "border-slate-200 bg-white text-slate-400"
                                    } ${isCurrent ? "ring-2 ring-teal" : ""}`}
                                  >
                                    <div className="flex items-center justify-center gap-1.5">
                                      <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${
                                        isPassed ? "bg-teal text-white" : "bg-slate-200 text-slate-600"
                                      }`}>
                                        {idx + 1}
                                      </span>
                                      <span>{step}</span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {activeTab === "active-treatments" && (
              <div className="space-y-5">
                <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="rounded-md bg-teal/10 p-3 text-teal"><Activity className="h-6 w-6" /></div>
                    <div>
                      <h2 className="text-2xl font-bold text-navy">Active treatment</h2>
                      <p className="mt-1 text-slate-600">Trials appear here after the Admin's clinical decision and the Pharma company's formal acceptance.</p>
                    </div>
                  </div>
                </div>

                {activeTreatments.length === 0 ? (
                  <div className="contrast-panel rounded-md border border-slate-200 bg-white p-10 text-center shadow-sm">
                    <Activity className="mx-auto h-12 w-12 text-slate-300" />
                    <h3 className="mt-4 text-lg font-bold text-navy">No active treatments yet</h3>
                    <p className="mt-2 text-slate-600">Applications being reviewed remain visible under Applications. Accepted trials will appear here.</p>
                  </div>
                ) : (
                  <div className="grid gap-5 lg:grid-cols-2">
                    {activeTreatments.map((treatment) => (
                      <article key={treatment.id} className="contrast-panel rounded-md border border-teal/30 bg-white p-6 shadow-sm">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-bold uppercase tracking-widest text-teal">Trial accepted</p>
                            <h3 className="mt-2 text-xl font-bold text-navy">{treatment.trialTitle}</h3>
                          </div>
                          <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-800">Active</span>
                        </div>
                        <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
                          <div><dt className="text-xs font-bold uppercase text-slate-500">Treating doctor</dt><dd className="mt-1 font-semibold text-navy">{treatment.doctorName || "Not provided"}</dd></div>
                          <div><dt className="text-xs font-bold uppercase text-slate-500">Diagnosis</dt><dd className="mt-1 font-semibold text-navy">{treatment.cancerType || "Not provided"}</dd></div>
                          <div><dt className="text-xs font-bold uppercase text-slate-500">Stage</dt><dd className="mt-1 font-semibold text-navy">{treatment.cancerStage || "Not provided"}</dd></div>
                          <div><dt className="text-xs font-bold uppercase text-slate-500">Accepted on</dt><dd className="mt-1 font-semibold text-navy">{treatment.startedAt ? new Date(treatment.startedAt).toLocaleDateString("en-IN") : "Not available"}</dd></div>
                        </dl>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "profile" && (
              <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
                <form onSubmit={profileForm.handleSubmit((values) => saveProfile(values))} className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm" noValidate>
                  <h2 className="text-2xl font-bold text-navy">Edit profile</h2>
                  <div className="mt-6 grid gap-4 md:grid-cols-2">
                    {[
                      ["name", "Full name", "text"],
                      ["dateOfBirth", "Date of Birth", "date"],
                      ["city", "City", "text"],
                      ["contact", "Contact number", "tel"],
                      ["email", "Email", "email"],
                      ["emergencyContact", "Emergency contact", "tel"],
                    ].map(([name, label, type]) => (
                      <label key={name}>
                        <span className="form-label">{label}</span>
                        <input className="form-field" type={type} {...profileForm.register(name as keyof ProfileValues)} />
                        {profileForm.formState.errors[name as keyof ProfileValues] && <p className="form-error">{profileForm.formState.errors[name as keyof ProfileValues]?.message}</p>}
                      </label>
                    ))}
                    <label>
                      <span className="form-label">State</span>
                      <select className="form-field" {...profileForm.register("state")}>
                        <option value="">Select State</option>
                        {INDIAN_STATES_AND_UTS.map((item) => (
                          <option key={item} value={item}>{item}</option>
                        ))}
                      </select>
                      {profileForm.formState.errors.state && <p className="form-error">{profileForm.formState.errors.state.message}</p>}
                    </label>
                    <label className="block">
                      <span className="form-label">Diagnosis</span>
                      {(() => {
                        const formDiagnosis = parseDiagnosisValue(profileForm.watch("diagnosis"));
                        return (
                          <>
                            <select
                              className="form-field"
                              value={formDiagnosis.selectedOption}
                              onChange={(e) => {
                                const val = e.target.value;
                                const newDiag = formatDiagnosisForStorage(val, formDiagnosis.customText);
                                profileForm.setValue("diagnosis", newDiag, { shouldDirty: true, shouldValidate: true });
                                setProfile((prev) => ({ ...prev, diagnosis: newDiag }));
                              }}
                            >
                              <option value="">Select Diagnosis</option>
                              {formDiagnosis.isLegacy && (
                                <option value={formDiagnosis.selectedOption}>
                                  {formDiagnosis.selectedOption} (Legacy)
                                </option>
                              )}
                              {CANCER_TYPES.map((item) => (
                                <option key={item} value={item}>{item}</option>
                              ))}
                            </select>
                            {formDiagnosis.isOther && (
                              <div className="mt-2">
                                <input
                                  type="text"
                                  placeholder="Please specify cancer type (optional)..."
                                  className="form-field w-full text-sm"
                                  value={formDiagnosis.customText}
                                  onChange={(e) => {
                                    const newDiag = formatDiagnosisForStorage(OTHER_CANCER_LABEL, e.target.value);
                                    profileForm.setValue("diagnosis", newDiag, { shouldDirty: true, shouldValidate: true });
                                    setProfile((prev) => ({ ...prev, diagnosis: newDiag }));
                                  }}
                                />
                              </div>
                            )}
                          </>
                        );
                      })()}
                      {profileForm.formState.errors.diagnosis && <p className="form-error">{profileForm.formState.errors.diagnosis.message}</p>}
                    </label>
                    <label>
                      <span className="form-label">Cancer Stage (If applicable)</span>
                      <select className="form-field" {...profileForm.register("cancerStage")}>
                        <option value="">Select Stage</option>
                        <option value="Stage I">Stage I</option>
                        <option value="Stage II">Stage II</option>
                        <option value="Stage III">Stage III</option>
                        <option value="Stage IV">Stage IV</option>
                        <option value="Remission">Remission</option>
                        <option value="Not Sure">Not Sure</option>
                        <option value="N/A">Not Applicable</option>
                      </select>
                      {profileForm.formState.errors.cancerStage && <p className="form-error">{profileForm.formState.errors.cancerStage.message}</p>}
                    </label>
                    <label>
                      <span className="form-label">Gender</span>
                      <select className="form-field" {...profileForm.register("gender")}>
                        <option value="">Select</option>
                        {["Female", "Male", "Non-binary", "Prefer not to say"].map((item) => (
                          <option key={item}>{item}</option>
                        ))}
                      </select>
                    </label>

                    <label>
                      <span className="form-label">Blood Group</span>
                      <select className="form-field" {...profileForm.register("bloodGroup")}>
                        <option value="">Select Blood Group</option>
                        {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((bg) => (
                          <option key={bg} value={bg}>{bg}</option>
                        ))}
                      </select>
                    </label>

                    <label>
                      <span className="form-label">Emergency Contact Name</span>
                      <input className="form-field" type="text" placeholder="e.g. Ramesh Kumar" {...profileForm.register("emergencyContactName")} />
                    </label>

                    <label>
                      <span className="form-label">Relationship</span>
                      <input className="form-field" type="text" placeholder="e.g. Spouse, Brother, Parent" {...profileForm.register("emergencyContactRelation")} />
                    </label>

                    <label className="md:col-span-2">
                      <span className="form-label">Current Medications</span>
                      <input className="form-field" type="text" placeholder="e.g. Aspirin 100mg, Metformin 500mg daily" {...profileForm.register("currentMedications")} />
                    </label>

                    <label className="md:col-span-2">
                      <span className="form-label">Known Allergies</span>
                      <input className="form-field" type="text" placeholder="e.g. Penicillin, Latex, Dust" {...profileForm.register("allergies")} />
                    </label>

                    <label className="md:col-span-2">
                      <span className="form-label">Upload medical history documents</span>
                      <input className="form-field" type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) {
                          processUploadedFile(file);
                        }
                      }} />
                      {documentName && (
                        <div className="mt-3 flex items-center gap-4 flex-wrap">
                          <p className="text-sm font-semibold text-teal">Current document: {documentName}</p>
                          <button
                            type="button"
                            onClick={(e) => { e.preventDefault(); handleViewDocument(profile.documentPath || "", documentName); }}
                            className="text-sm font-bold text-navy hover:text-teal underline underline-offset-2 flex items-center gap-1"
                          >
                            <Eye className="h-4 w-4" /> View
                          </button>
                          <button
                            type="button"
                            onClick={(e) => { e.preventDefault(); handleDownloadDocument(profile.documentPath || "", documentName); }}
                            className="text-sm font-bold text-teal hover:text-navy underline underline-offset-2 flex items-center gap-1"
                          >
                            <Download className="h-4 w-4" /> Download
                          </button>
                        </div>
                      )}
                    </label>
                  </div>
                  <button type="submit" className="focus-ring mt-6 rounded-md bg-teal px-5 py-3 font-bold text-white hover:bg-navy">
                    Save profile
                  </button>
                </form>


              </div>
            )}

            {activeTab === "education" && (
              <div className="grid gap-6 lg:grid-cols-[1fr_0.8fr]">
                <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="text-2xl font-bold text-navy">Education and resources</h2>
                  <div className="mt-5 grid gap-4">
                    {educationItems.map(({ title, icon: Icon, text }) => (
                      <article key={title} className="rounded-md border border-slate-200 bg-mist p-4">
                        <div className="flex items-center gap-3">
                          <Icon className="h-5 w-5 text-teal" aria-hidden="true" />
                          <h3 className="font-bold text-navy">{title}</h3>
                        </div>
                        <p className="mt-2 text-slate-700">{text}</p>
                      </article>
                    ))}
                  </div>
                </div>
                <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="text-2xl font-bold text-navy">Downloads</h2>
                  <div className="mt-5 grid gap-3">
                    {["Plain-language informed consent form", "Patient rights checklist", "Screening visit preparation guide"].map((item) => (
                      <button key={item} type="button" onClick={() => showToast(`${item} download started.`, "info")} className="focus-ring flex items-center justify-between gap-3 rounded-md border border-slate-200 p-4 text-left font-bold text-navy hover:border-teal">
                        <span className="inline-flex items-center gap-3">
                          <FileText className="h-5 w-5 text-teal" aria-hidden="true" />
                          {item}
                        </span>
                        <Download className="h-5 w-5 text-teal" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                  <Link to="/resources" className="focus-ring mt-5 inline-flex items-center gap-2 rounded-md font-bold text-teal hover:text-navy">
                    <FileQuestion className="h-4 w-4" aria-hidden="true" />
                    Browse all resources
                  </Link>
                </div>
              </div>
            )}

            {activeTab === "connections" && (
              <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-2xl font-bold text-navy">Connect With Doctor</h2>
                <p className="mt-2 text-slate-600">Enter your doctor's unique code to share your medical history and trial enrollment status.</p>
                <div className="mt-6 flex flex-col md:flex-row gap-4">
                  <div className="flex-1">
                    <label className="form-label">Doctor Code</label>
                    <input className="form-field font-mono uppercase" placeholder="DOC-XXXXXX" value={doctorCodeInput} onChange={e => setDoctorCodeInput(e.target.value.toUpperCase())} />
                  </div>
                  <div className="flex items-end">
                    <button onClick={handleInviteDoctor} disabled={!doctorCodeInput} className="focus-ring w-full md:w-auto rounded bg-teal px-6 py-3 font-bold text-white hover:bg-navy disabled:opacity-50">
                      Connect
                    </button>
                  </div>
                </div>
                
                <div className="mt-12">
                  <h3 className="text-lg font-bold text-navy border-b border-slate-200 pb-2 mb-4">My Connections</h3>
                  {doctorConnections.length === 0 ? (
                    <div className="p-8 text-center text-slate-500 bg-mist rounded border border-slate-200">
                      <LinkIcon className="h-10 w-10 mx-auto text-slate-300 mb-2" />
                      <p>No active doctor connections yet.</p>
                    </div>
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {doctorConnections.map((conn) => (
                        <div key={conn.id} className="p-4 border border-slate-200 rounded-md shadow-sm">
                          <p className="font-bold text-navy">{conn.doctorName}</p>
                          <p className="text-sm text-slate-700">{conn.organization}</p>
                          <p className="text-sm text-slate-500">Connected: {new Date(conn.createdAt).toLocaleDateString()}</p>
                          <span className={`inline-block mt-2 px-2 py-1 text-xs font-bold rounded-full ${conn.status === 'Approved' ? 'bg-teal/10 text-teal' : 'bg-orange-100 text-orange-600'}`}>
                            {conn.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* ── Recommendations from Patient Advocate ── */}
                {doctorRecommendations.filter(r => r.status === "sent").length > 0 && (
                  <div className="mb-10 rounded-xl border-2 border-teal/30 bg-teal/5 p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-teal text-white text-xs font-bold">
                        {doctorRecommendations.filter(r => r.status === "sent").length}
                      </span>
                      <h3 className="text-lg font-bold text-teal">Doctor Recommendations from Your Advocate</h3>
                    </div>
                    <div className="space-y-4">
                      {doctorRecommendations.filter(r => r.status === "sent").map((rec) => (
                        <div key={rec.id} className="rounded-lg bg-white border border-teal/20 p-5 shadow-sm">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                              <p className="font-bold text-navy text-lg">{rec.doctorName || "Doctor"}</p>
                              <p className="text-sm text-slate-500 font-mono mt-0.5">Code: <span className="font-bold text-teal">{rec.doctorCode}</span></p>
                              {rec.message && <p className="mt-2 text-sm text-slate-600 italic">"{rec.message}"</p>}
                              <p className="text-xs text-slate-400 mt-1">Recommended {new Date(rec.createdAt).toLocaleDateString()}</p>
                            </div>
                            <div className="flex gap-2 shrink-0">
                              <button
                                onClick={async () => {
                                  if (!user) return;
                                  try {
                                    await inviteDoctorByCode(user.email, rec.doctorCode);
                                    await markRecommendationStatus(rec.id, "used");
                                    showToast("Connection request sent to doctor!", "success");
                                    const [conns, recs] = await Promise.all([
                                      fetchPatientDoctorConnectionsForPatient(user.email),
                                      fetchDoctorRecommendationsForPatient(user.email)
                                    ]);
                                    setDoctorConnections(conns);
                                    setDoctorRecommendations(recs);
                                  } catch (e: any) {
                                    showToast(e.message || "Failed to connect", "error");
                                  }
                                }}
                                className="focus-ring rounded-md bg-teal px-4 py-2 font-bold text-white text-sm hover:bg-navy"
                              >
                                Connect Now
                              </button>
                              <button
                                onClick={async () => {
                                  await markRecommendationStatus(rec.id, "dismissed");
                                  setDoctorRecommendations(prev => prev.filter(r => r.id !== rec.id));
                                }}
                                className="focus-ring rounded-md border border-slate-300 px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50"
                              >
                                Dismiss
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ── Patient Advocate Section ── */}
                <div className="mt-12 border-t border-slate-200 pt-8">
                  <h2 className="text-2xl font-bold text-navy">Connect With a Patient Advocate</h2>
                  <p className="mt-2 text-slate-600">If a Patient Advocate is helping you navigate clinical trials, enter their unique code below to link accounts.</p>
                  <div className="mt-6 flex flex-col md:flex-row gap-4">
                    <div className="flex-1">
                      <label className="form-label">Advocate Code</label>
                      <input
                        className="form-field font-mono uppercase"
                        placeholder="ADV-XXXXXX"
                        value={advocateCodeInput}
                        onChange={(e) => setAdvocateCodeInput(e.target.value.toUpperCase())}
                      />
                    </div>
                    <div className="flex items-end">
                      <button
                        onClick={handleInviteAdvocate}
                        disabled={!advocateCodeInput}
                        className="focus-ring w-full md:w-auto rounded bg-navy px-6 py-3 font-bold text-white hover:bg-teal disabled:opacity-50"
                      >
                        Connect to Advocate
                      </button>
                    </div>
                  </div>

                  <div className="mt-8">
                    <h3 className="text-lg font-bold text-navy border-b border-slate-200 pb-2 mb-4">My Advocate Connections</h3>
                    {advocateConnections.length === 0 ? (
                      <div className="p-8 text-center text-slate-500 bg-mist rounded border border-slate-200">
                        <p>No advocate connections yet.</p>
                      </div>
                    ) : (
                      <div className="grid gap-4 sm:grid-cols-2">
                        {advocateConnections.map((conn) => (
                          <div key={conn.id} className="p-4 border border-slate-200 rounded-md shadow-sm">
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="font-bold text-navy">{conn.advocateName || conn.advocateEmail}</p>
                                {conn.advocateName && <p className="text-sm text-slate-600">{conn.advocateEmail}</p>}
                                {conn.organization && <p className="text-sm text-slate-600">{conn.organization}</p>}
                                <p className="text-sm text-slate-500 mt-1">Connected: {new Date(conn.createdAt).toLocaleDateString()}</p>
                              </div>
                              <span className={`px-2 py-1 text-xs font-bold rounded-full ${(conn.status === 'Accepted' || conn.status === 'Approved') ? 'bg-teal/10 text-teal' : conn.status === 'Disconnected' ? 'bg-slate-200 text-slate-600' : 'bg-orange-100 text-orange-600'}`}>
                                {conn.status}
                              </span>
                            </div>
                            {(conn.status === 'Accepted' || conn.status === 'Approved') && (
                              <button onClick={() => handleDisconnectAdvocate(conn.id)} className="mt-3 text-sm font-bold text-red-600 hover:underline">
                                Disconnect
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-12">
                  <h3 className="text-lg font-bold text-navy border-b border-slate-200 pb-2 mb-4">Consent Requests</h3>
                  {consentRequests.length === 0 ? (
                    <div className="p-8 text-center text-slate-500 bg-mist rounded border border-slate-200">
                      <p>No pending consent requests.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {consentRequests.map((req) => (
                        <div key={req.id} className="p-4 border border-slate-200 rounded-md shadow-sm">
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-bold text-navy">Trial: {req.trialTitle}</p>
                              <p className="text-sm text-slate-600">Requested by: {req.doctorEmail}</p>
                              <p className="text-sm text-slate-600">Sponsor: {req.sponsorName}</p>
                            </div>
                            <span className="px-2 py-1 text-xs font-bold rounded-full bg-slate-100 text-slate-600">
                              {req.status}
                            </span>
                          </div>
                          {req.status?.toLowerCase() === "pending" && (
                            <div className="mt-4 flex gap-3">
                              <button onClick={() => handleConsentStatus(req.id, "approved")} className="px-4 py-2 bg-teal text-white rounded font-bold text-sm hover:bg-navy">Approve</button>
                              <button onClick={() => handleConsentStatus(req.id, "declined")} className="px-4 py-2 border border-slate-300 text-slate-700 rounded font-bold text-sm hover:bg-slate-50">Decline</button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "documents" && (
              <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
                  <div>
                    <h2 className="text-2xl font-bold text-navy">Medical Documents</h2>
                    <p className="mt-1 text-slate-600">Upload and manage your medical reports securely.</p>
                  </div>
                  {profile.documentPath && (
                    <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-bold text-teal hover:text-navy bg-teal/10 px-4 py-2 rounded-md hover:bg-teal/20 transition">
                      <Upload className="h-4 w-4" /> Replace / Upload New Report
                      <input
                        type="file"
                        className="hidden"
                        accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) processUploadedFile(file);
                        }}
                      />
                    </label>
                  )}
                </div>
                
                <div className="mt-6">
                  {profile.documentPath ? (
                    <div className="space-y-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border border-teal rounded-md bg-teal/5 gap-4 shadow-sm">
                        <div className="flex items-center gap-3">
                          <FileText className="h-9 w-9 text-teal shrink-0" />
                          <div>
                            <p className="font-bold text-navy text-base">{profile.documentPath.split('/').pop() || documentName || localStorage.getItem("doc_name_latest") || "Uploaded Document"}</p>
                            <p className="text-sm text-slate-600">Primary medical record • Analyzed by AI</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleViewDocument(profile.documentPath || "", documentName)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white text-navy border border-slate-300 rounded font-bold text-sm hover:border-teal hover:text-teal shadow-sm transition"
                          >
                            <Eye className="h-4 w-4" /> View
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadDocument(profile.documentPath || "", documentName)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal text-white rounded font-bold text-sm hover:bg-navy shadow-sm transition"
                          >
                            <Download className="h-4 w-4" /> Download
                          </button>
                          <button
                            type="button"
                            onClick={handleRemoveDocument}
                            className="p-2 text-rose-600 hover:bg-rose-100 rounded transition"
                            title="Delete Document"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      
                      {profile.extractedInfo && (
                        <div className="border border-slate-200 rounded-md p-5 bg-mist">
                          <div className="flex items-center justify-between mb-4">
                            <h3 className="font-bold text-navy flex items-center gap-2">
                              <CheckCircle2 className="h-5 w-5 text-teal" /> 
                              AI Medical Insights & Extraction Timeline
                            </h3>
                            <button
                              type="button"
                              onClick={() => handleDownloadDocument(profile.documentPath || "", `${((profile.documentPath || "").split('/').pop() || "Medical_Report").split('.')[0]}_AI_Summary.txt`)}
                              className="text-xs font-bold text-teal hover:text-navy underline"
                            >
                              Download AI Summary
                            </button>
                          </div>
                          <div className="relative pl-5 border-l-2 border-teal space-y-5 ml-2">
                            <div className="relative">
                              <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full bg-teal"></span>
                              <p className="text-sm font-bold text-navy">Document Processed</p>
                              <p className="text-sm text-slate-600 mt-1">Successfully parsed text and extracted medical entities.</p>
                            </div>
                            <div className="relative">
                              <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full bg-teal"></span>
                              <p className="text-sm font-bold text-navy">Extracted Information</p>
                              <div className="text-sm text-slate-700 mt-2 bg-white p-4 rounded border border-slate-200 shadow-sm font-medium leading-relaxed">
                                {profile.extractedInfo}
                              </div>
                            </div>
                            <div className="relative">
                              <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full bg-teal"></span>
                              <p className="text-sm font-bold text-navy">Trial Matching Updated</p>
                              <p className="text-sm text-slate-600 mt-1">Your suggested trials have been refined based on these insights.</p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="border-2 border-dashed border-slate-300 rounded-md p-12 text-center bg-slate-50">
                      <Files className="mx-auto h-12 w-12 text-slate-300 mb-4" />
                      <p className="text-slate-600 font-medium">Drag and drop your reports here, or click to browse.</p>
                      <label className="mt-4 inline-block cursor-pointer px-6 py-2 bg-navy text-white font-bold rounded hover:bg-teal">
                        Browse Files
                        <input
                          type="file"
                          className="hidden"
                          accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) processUploadedFile(file);
                          }}
                        />
                      </label>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "settings" && (
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="text-2xl font-bold text-navy">Accessibility</h2>
                  <div className="mt-5 space-y-5">
                    <div>
                      <span className="form-label">Language</span>
                      <div className="inline-flex rounded-md border border-slate-300 p-1">
                        {(["English", "Hindi"] as const).map((item) => (
                          <button key={item} type="button" onClick={() => setLanguage(item)} className={`focus-ring rounded px-4 py-2 font-bold ${language === item ? "bg-teal text-white" : "text-navy"}`}>
                            {item}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="form-label">Font size</span>
                      <div className="flex items-center gap-3">
                        <button type="button" onClick={() => setFontScale((value) => Math.max(90, value - 10))} className="focus-ring rounded-md border border-slate-300 px-4 py-2 font-bold text-navy">
                          A-
                        </button>
                        <span className="font-bold text-navy">{fontScale}%</span>
                        <button type="button" onClick={() => setFontScale((value) => Math.min(130, value + 10))} className="focus-ring rounded-md border border-slate-300 px-4 py-2 font-bold text-navy">
                          A+
                        </button>
                      </div>
                    </div>
                    <label className="flex items-center justify-between gap-4 rounded-md bg-mist p-4 font-bold text-navy">
                      High contrast mode
                      <input type="checkbox" checked={highContrast} onChange={toggleHighContrast} className="h-5 w-5 rounded border-slate-300 text-teal focus:ring-teal" />
                    </label>
                  </div>
                </div>
                <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="text-2xl font-bold text-navy">Privacy and notifications</h2>
                  <div className="mt-5 space-y-3">
                    {[
                      ["email", "Email status updates"],
                      ["sms", "SMS reminders"],
                      ["appointment", "Screening appointment alerts"],
                    ].map(([key, label]) => (
                      <label key={key} className="flex items-center justify-between gap-4 rounded-md bg-mist p-4 font-bold text-navy">
                        {label}
                        <input
                          type="checkbox"
                          checked={notifications[key as keyof typeof notifications]}
                          onChange={() => setNotifications((current) => ({ ...current, [key]: !current[key as keyof typeof notifications] }))}
                          className="h-5 w-5 rounded border-slate-300 text-teal focus:ring-teal"
                        />
                      </label>
                    ))}
                  </div>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <button type="button" onClick={() => showToast("Account deletion request submitted for admin review.", "info")} className="focus-ring inline-flex items-center gap-2 rounded-md border border-red-200 px-4 py-3 font-bold text-red-700 hover:bg-red-50">
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      Delete account
                    </button>
                    <button type="button" onClick={logout} className="focus-ring inline-flex items-center gap-2 rounded-md bg-navy px-4 py-3 font-bold text-white hover:bg-teal">
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      Logout
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
    );
  }

  return (
    <section className="min-h-[calc(100vh-4.75rem)] bg-[#F6F3EC] py-5 lg:py-6 px-4 flex items-center">
      <div className="container-page max-w-6xl mx-auto w-full">
        <div className="grid gap-6 lg:gap-10 lg:grid-cols-12 lg:items-center">
          {/* Left Column: Clean Info Panel (fixed width across modes to prevent layout shift) */}
          <div className="lg:col-span-4 order-2 lg:order-1 flex flex-col justify-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">
              Patient &amp; Caregiver Access
            </p>
            <h1 className="mt-2 font-serif text-2xl sm:text-3xl font-medium tracking-tight leading-tight text-[#242522]">
              Clinical Oncology Patient Portal
            </h1>
            <p className="mt-2.5 text-xs sm:text-sm text-[#6F7068] leading-relaxed">
              Secure access for trial matching, document vault, protocol status tracking, and investigator communication.
            </p>

            <div className="mt-5">
              <DataNotice />
            </div>

            <div className="mt-5 pt-5 border-t border-[#DED8CB]/70">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#52685A] mb-3">
                Included Patient Navigation Services
              </p>
              <div className="grid gap-2.5">
                {[
                  { title: "Trial Discovery & Bookmarks", desc: "Curated matching based on stage & biomarkers", icon: Search },
                  { title: "Assisted Protocol Applications", desc: "Coordinated submission with specialists", icon: FileCheck2 },
                  { title: "Status Tracking & Consultations", desc: "Transparent review milestones & schedules", icon: Bell },
                  { title: "Secure Clinical Vault", desc: "Protected pathology & molecular records", icon: UserCog },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="flex items-start gap-3 rounded-xl border border-[#DED8CB]/80 bg-[#FCFAF6] px-3.5 py-2.5 transition-colors hover:border-[#52685A]/40"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EEEAE0] text-[#52685A] mt-0.5">
                      <item.icon className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs font-semibold text-[#242522] leading-snug">{item.title}</h3>
                      <p className="mt-0.5 text-[11px] text-[#6F7068] leading-snug">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Auth Form or Email OTP Verification */}
          <div className="lg:col-span-8 order-1 lg:order-2 flex flex-col justify-center w-full">
            <div className={`w-full mx-auto ${authTab === "login" || pendingVerificationEmail ? "max-w-md" : "max-w-3xl"}`}>
              {pendingVerificationEmail ? (
                <EmailOtpVerification
                  email={pendingVerificationEmail}
                  title="Check your email"
                  subtitle="We sent a confirmation link to activate your patient account:"
                  onResend={async () => {
                    await resendVerificationCode(pendingVerificationEmail);
                  }}
                  onBack={() => setPendingVerificationEmail(null)}
                />
              ) : (
              <>
              {/* Login Form */}
              {authTab === "login" && (
                <form
                  onSubmit={loginForm.handleSubmit(onLogin)}
                  className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-6 sm:p-7 shadow-sm w-full"
                  noValidate
                >
                    <div className="flex items-center gap-3.5 mb-5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEEAE0] text-[#52685A]">
                        <LogIn className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                      </div>
                      <div>
                        <h2 className="font-serif text-xl font-medium tracking-tight text-[#242522]">
                          Patient Account Sign In
                        </h2>
                        <p className="text-xs text-[#6F7068]">Access your applications and health profile</p>
                      </div>
                    </div>

                    <div className="grid gap-4">
                      <div>
                        <label className="block text-xs font-medium text-[#242522] mb-1">Email Address</label>
                        <div className="relative">
                          <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6F7068]/70" aria-hidden="true" />
                          <input
                            className="w-full rounded-xl border border-[#DED8CB] bg-[#FAF8F5] pl-9 pr-3.5 py-2.5 text-xs text-[#242522] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                            type="email"
                            placeholder="patient@email.com"
                            {...loginForm.register("email")}
                          />
                        </div>
                        {loginForm.formState.errors.email && (
                          <p className="mt-1 text-[11px] text-[#A64B44]">{loginForm.formState.errors.email.message}</p>
                        )}
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#242522] mb-1">Password</label>
                        <div className="relative">
                          <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6F7068]/70" aria-hidden="true" />
                          <input
                            className="w-full rounded-xl border border-[#DED8CB] bg-[#FAF8F5] pl-9 pr-9 py-2.5 text-xs text-[#242522] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                            type={showLoginPassword ? "text" : "password"}
                            placeholder="Enter your password"
                            autoComplete="current-password"
                            {...loginForm.register("password")}
                          />
                          <button
                            type="button"
                            onClick={() => setShowLoginPassword((prev) => !prev)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6F7068] hover:text-[#242522] transition-colors"
                            aria-label={showLoginPassword ? "Hide password" : "Show password"}
                          >
                            {showLoginPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          </button>
                        </div>
                        {loginForm.formState.errors.password && (
                          <p className="mt-1 text-[11px] text-[#A64B44]">{loginForm.formState.errors.password.message}</p>
                        )}
                        <p className="mt-2.5 text-center text-[11px] text-[#52685A] bg-[#EEEAE0]/70 py-1 px-2.5 rounded-lg border border-[#DED8CB]/60">
                          Demo Default Password: <span className="font-mono font-semibold">123456</span>
                        </p>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loginLoading}
                      className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#242522] px-5 py-2.5 text-xs font-medium text-[#FCFAF6] hover:bg-[#333530] transition-colors disabled:cursor-wait disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#52685A]/30"
                    >
                      <span>{loginLoading ? "Authenticating Session..." : "Access Patient Dashboard"}</span>
                      {!loginLoading && <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
                    </button>

                    <p className="mt-4 pt-3.5 border-t border-[#DED8CB]/60 text-center text-xs text-[#6F7068]">
                      New patient or caregiver?{" "}
                      <button
                        type="button"
                        onClick={() => setAuthTab("register")}
                        className="font-semibold text-[#52685A] hover:underline"
                      >
                        Create registration profile
                      </button>
                    </p>
                </form>
              )}

              {/* Registration Form — structured clinical intake sections */}
              {authTab === "register" && (
                <form
                  onSubmit={registrationForm.handleSubmit(onRegister)}
                  className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-5 sm:p-6 shadow-sm w-full"
                  noValidate
                >
                  <div className="flex items-center justify-between gap-3 mb-4 pb-3 border-b border-[#DED8CB]/60">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEEAE0] text-[#52685A]">
                        <UserPlus className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                      </div>
                      <div>
                        <h2 className="font-serif text-lg font-medium tracking-tight text-[#242522] leading-tight">
                          New Patient Registration
                        </h2>
                        <p className="text-[11px] text-[#6F7068]">Create your profile to explore matching oncology clinical trials</p>
                      </div>
                    </div>
                  </div>

                  {/* Section 1: Personal Details */}
                  <div className="mb-4">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#52685A] mb-2">
                      01 · Personal Details
                    </p>
                    <div className="grid gap-3 sm:grid-cols-12">
                      <div className="sm:col-span-6">
                        <label className="block text-[11px] font-medium text-[#242522] mb-1">Full Legal Name</label>
                        <div className="relative">
                          <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#6F7068]/70" aria-hidden="true" />
                          <input
                            className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] pl-8 pr-3 py-2 text-xs text-[#242522] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                            placeholder="Patient's full legal name"
                            {...registrationForm.register("name")}
                          />
                        </div>
                        {registrationForm.formState.errors.name && (
                          <p className="mt-0.5 text-[10px] text-[#A64B44]">{registrationForm.formState.errors.name.message}</p>
                        )}
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-medium text-[#242522] mb-1">Date of Birth</label>
                        <input
                          className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-2.5 py-2 text-xs text-[#242522] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                          type="date"
                          max={new Date().toISOString().split("T")[0]}
                          {...registrationForm.register("dateOfBirth")}
                        />
                        {registrationForm.formState.errors.dateOfBirth && (
                          <p className="mt-0.5 text-[10px] text-[#A64B44]">{registrationForm.formState.errors.dateOfBirth.message}</p>
                        )}
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-medium text-[#242522] mb-1">Gender</label>
                        <select
                          className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-2.5 py-2 text-xs text-[#242522] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                          {...registrationForm.register("gender")}
                        >
                          <option value="">Select...</option>
                          <option>Female</option>
                          <option>Male</option>
                          <option>Non-binary</option>
                          <option>Prefer not to say</option>
                        </select>
                        {registrationForm.formState.errors.gender && (
                          <p className="mt-0.5 text-[10px] text-[#A64B44]">{registrationForm.formState.errors.gender.message}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Location & Contact */}
                  <div className="mb-4 pt-3.5 border-t border-[#DED8CB]/50">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#52685A] mb-2">
                      02 · Location &amp; Contact
                    </p>
                    <div className="grid gap-3 sm:grid-cols-12">
                      <div className="sm:col-span-4">
                        <label className="block text-[11px] font-medium text-[#242522] mb-1">State / Territory</label>
                        <SearchableSelect
                          options={INDIAN_STATES_AND_UTS}
                          value={registrationForm.watch("state") || ""}
                          onChange={(val) =>
                            registrationForm.setValue("state", val, {
                              shouldValidate: true,
                              shouldDirty: true,
                              shouldTouch: true,
                            })
                          }
                          onBlur={() => void registrationForm.trigger("state")}
                          placeholder="Select state"
                          ariaLabel="State or Territory"
                        />
                        {registrationForm.formState.errors.state && (
                          <p className="mt-0.5 text-[10px] text-[#A64B44]">{registrationForm.formState.errors.state.message}</p>
                        )}
                      </div>

                      <div className="sm:col-span-4">
                        <label className="block text-[11px] font-medium text-[#242522] mb-1">City / District</label>
                        <input
                          className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3 py-2 text-xs text-[#242522] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                          placeholder="Enter city"
                          {...registrationForm.register("city")}
                        />
                        {registrationForm.formState.errors.city && (
                          <p className="mt-0.5 text-[10px] text-[#A64B44]">{registrationForm.formState.errors.city.message}</p>
                        )}
                      </div>

                      <div className="sm:col-span-4">
                        <label className="block text-[11px] font-medium text-[#242522] mb-1">Contact Phone</label>
                        <div className="relative">
                          <Phone className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#6F7068]/70" aria-hidden="true" />
                          <input
                            className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] pl-8 pr-2.5 py-2 text-xs text-[#242522] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                            type="tel"
                            placeholder="+91 98765 43210"
                            {...registrationForm.register("contact")}
                          />
                        </div>
                        {registrationForm.formState.errors.contact && (
                          <p className="mt-0.5 text-[10px] text-[#A64B44]">{registrationForm.formState.errors.contact.message}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Section 3: Account Security */}
                  <div className="mb-3.5 pt-3.5 border-t border-[#DED8CB]/50">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#52685A] mb-2">
                      03 · Account Security
                    </p>
                    <div className="grid gap-3 sm:grid-cols-12">
                      <div className="sm:col-span-6">
                        <label className="block text-[11px] font-medium text-[#242522] mb-1">Email Address</label>
                        <div className="relative">
                          <Mail className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#6F7068]/70" aria-hidden="true" />
                          <input
                            className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] pl-8 pr-3 py-2 text-xs text-[#242522] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                            type="email"
                            placeholder="patient@example.com"
                            {...registrationForm.register("email")}
                          />
                        </div>
                        {registrationForm.formState.errors.email && (
                          <p className="mt-0.5 text-[10px] text-[#A64B44]">{registrationForm.formState.errors.email.message}</p>
                        )}
                      </div>

                      <div className="sm:col-span-6">
                        <label className="block text-[11px] font-medium text-[#242522] mb-1">Password</label>
                        <div className="relative">
                          <Lock className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#6F7068]/70" aria-hidden="true" />
                          <input
                            className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] pl-8 pr-8 py-2 text-xs text-[#242522] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                            type={showRegPassword ? "text" : "password"}
                            placeholder="Min 6 characters"
                            {...registrationForm.register("password")}
                          />
                          <button
                            type="button"
                            onClick={() => setShowRegPassword((prev) => !prev)}
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#6F7068] hover:text-[#242522] transition-colors"
                            aria-label={showRegPassword ? "Hide password" : "Show password"}
                          >
                            {showRegPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          </button>
                        </div>
                        {registrationForm.formState.errors.password && (
                          <p className="mt-0.5 text-[10px] text-[#A64B44]">{registrationForm.formState.errors.password.message}</p>
                        )}
                        <PasswordStrength password={registrationForm.watch("password") || ""} />
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg border border-[#DED8CB]/70 bg-[#FAF8F5] px-3 py-2">
                    <label className="flex items-start gap-2.5 text-[11px] text-[#6F7068] cursor-pointer">
                      <input
                        type="checkbox"
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-[#DED8CB] text-[#52685A] focus:ring-[#52685A]"
                        {...registrationForm.register("consent")}
                      />
                      <span className="leading-snug">
                        I consent to Shaktipeeth processing my health details for trial matching, clinical navigation, and authorized investigator communication under DPDP guidelines.
                      </span>
                    </label>
                    {registrationForm.formState.errors.consent && (
                      <p className="mt-1 pl-6 text-[10px] text-[#A64B44]">{registrationForm.formState.errors.consent.message}</p>
                    )}
                  </div>

                  <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-3 border-t border-[#DED8CB]/60">
                    <p className="text-xs text-[#6F7068] text-center sm:text-left">
                      Already registered?{" "}
                      <button
                        type="button"
                        onClick={() => setAuthTab("login")}
                        className="font-semibold text-[#52685A] hover:underline"
                      >
                        Sign in here
                      </button>
                    </p>
                    <button
                      type="submit"
                      disabled={loading}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#242522] px-6 py-2.5 text-xs font-medium text-[#FCFAF6] hover:bg-[#333530] transition-colors disabled:cursor-wait disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#52685A]/30"
                    >
                      <span>{loading ? "Creating Profile..." : "Register Patient Profile"}</span>
                      {!loading && <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
                    </button>
                  </div>
                </form>
              )}
              </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ApplicationStatusCard({
  application,
  onMessage,
  onWithdraw,
}: {
  application: PortalApplication;
  onMessage: (application: PortalApplication) => void;
  onWithdraw: (id: string) => void;
}) {
  const { displayLabel, activeIndex, isTerminal } = getPatientStatusInfo(application.status);

  return (
    <article className="rounded-xl border border-[#DED8CB] p-5 bg-[#FCFAF6] shadow-xs">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="font-serif text-base font-medium text-[#242522]">{application.trialTitle}</h3>
          <p className="mt-1 text-xs text-[#6F7068]">{application.hospital}</p>
          <p className="mt-0.5 text-xs text-[#6F7068]">Submitted: {application.submittedAt}</p>
        </div>
        <span
          className={`self-start rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
            displayLabel === "Enrolled"
              ? "bg-[#52685A]/15 text-[#52685A]"
              : displayLabel === "Not Selected"
              ? "bg-[#A64B44]/15 text-[#A64B44]"
              : displayLabel === "Withdrawn"
              ? "bg-[#EEEAE0] text-[#6F7068]"
              : "bg-[#B88648]/15 text-[#B88648]"
          }`}
        >
          {displayLabel}
        </span>
      </div>

      <div className="mt-4 grid gap-2 md:grid-cols-4">
        {progressSteps.map((step, index) => (
          <div
            key={step}
            className={`rounded-lg border p-2.5 text-center text-xs font-medium transition-colors ${
              !isTerminal && index <= activeIndex
                ? "border-[#52685A] bg-[#52685A]/10 text-[#52685A]"
                : "border-[#DED8CB] bg-[#FAF8F5] text-[#6F7068]"
            }`}
          >
            {step}
          </div>
        ))}
      </div>

      <div className="mt-4 rounded-xl border border-[#DED8CB]/60 bg-[#FAF8F5] p-3 text-xs text-[#6F7068]">
        <p className="font-medium text-[#242522]">Next Milestone: {application.appointment}</p>
        <p className="mt-0.5 text-[11px]">{application.lastUpdate}</p>
      </div>

      <div className="mt-4 flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => onMessage(application)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2 text-xs font-medium text-[#242522] hover:bg-[#EEEAE0] transition-colors"
        >
          <MessageCircle className="h-3.5 w-3.5 text-[#52685A]" aria-hidden="true" />
          Contact Investigator
        </button>
        {application.status !== "Withdrawn" && (
          <button
            type="button"
            onClick={() => onWithdraw(application.id)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2 text-xs font-medium text-[#A64B44] hover:bg-[#A64B44]/10 transition-colors"
          >
            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Withdraw Application
          </button>
        )}
      </div>
    </article>
  );
}

