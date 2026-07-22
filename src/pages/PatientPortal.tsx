import { zodResolver } from "@hookform/resolvers/zod";
import {
  Bell,
  BookOpen,
  Bookmark,
  CheckCircle2,
  ChevronRight,
  Download,
  Eye,
  FileCheck2,
  FileQuestion,
  FileText,
  HelpCircle,
  LogIn,
  LogOut,
  MessageCircle,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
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
import { useApp } from "../context/AppContext";
import {
  fetchPatientBookmarks,
  fetchPatientProfile,
  savePatientProfile,
  toggleTrialBookmark,
  uploadDocument,
} from "../lib/supabaseApi";
import type { Trial, TrialPhase, TrialStatus } from "../types";
import { calculateAge } from "../utils/calculateAge";
import { fetchPatientDoctorConnectionsForPatient, fetchPatientConsentRequests, inviteDoctorByCode, updateConsentStatus, inviteAdvocateByCode, fetchPatientAdvocateConnectionsForPatient } from "../lib/supabaseApi";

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

const emailField = z.preprocess((value) => String(value).trim().toLowerCase(), z.string().email("Please enter a valid email."));

const registrationSchema = z.object({
  name: z.string().min(2, "Please enter your full name."),
  dateOfBirth: z.string().min(1, "Date of birth is required.").refine(v => !isNaN(Date.parse(v)) && new Date(v) < new Date(), "Date of birth must be in the past").refine(v => { const age = calculateAge(v); return age >= 0 && age <= 120; }, "Age must be realistically under 120"),
  gender: z.string().min(1, "Please select a gender."),
  state: z.string().min(1, "Please select a state."),
  city: z.string().min(2, "Please enter your city."),
  contact: z.string().min(10, "Please enter a valid contact number."),
  email: emailField,
  consent: z.boolean().refine(Boolean, "Consent is required to create a patient profile."),
});

const loginSchema = z.object({
  email: emailField,
  otp: z.string().min(6, "OTP/Password must be at least 6 characters."),
});

const profileSchema = registrationSchema.omit({ consent: true }).extend({
  emergencyContact: z.string().min(10, "Please enter an emergency contact number."),
  diagnosis: z.string().optional().or(z.literal("")),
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


type PortalTab = "dashboard" | "trials" | "applications" | "profile" | "education" | "connections" | "documents" | "settings";

interface PortalApplication {
  id: string;
  trialId: string;
  trialTitle: string;
  hospital: string;
  status: "Interest" | "Doctor Approval" | "Investigator Review" | "Screening" | "Enrolled" | "Withdrawn";
  submittedAt: string;
  appointment: string;
  investigator: string;
  lastUpdate: string;
}

const statusSteps: PortalApplication["status"][] = ["Interest", "Doctor Approval", "Investigator Review", "Screening", "Enrolled"];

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
  { id: "profile", label: "Profile", icon: UserCog },
  { id: "connections", label: "My Doctors", icon: LinkIcon },
  { id: "documents", label: "Documents", icon: Files },
  { id: "education", label: "Education", icon: BookOpen },
  { id: "settings", label: "Settings", icon: Settings },
];

const diagnosisOptions = [
  "Breast cancer",
  "Lung cancer",
  "Cervical cancer",
  "Leukemia",
  "Lymphoma",
  "Diabetes",
  "Heart disease",
  "Hypertension",
  "Asthma",
  "Autoimmune disorders",
  "Rare disease",
];

const emptyProfile: ProfileValues = {
  name: "",
  dateOfBirth: "",
  gender: "",
  diagnosis: "",
  state: "",
  city: "",
  contact: "",
  email: "",
  emergencyContact: "",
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
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [doctorCodeInput, setDoctorCodeInput] = useState("");
  const [doctorConnections, setDoctorConnections] = useState<any[]>([]);
  const [consentRequests, setConsentRequests] = useState<any[]>([]);
  const [advocateCodeInput, setAdvocateCodeInput] = useState("");
  const [advocateConnections, setAdvocateConnections] = useState<any[]>([]);

  useEffect(() => {
    let active = true;
    async function loadData() {
      if (!user) return;
      try {
        const conns = await fetchPatientDoctorConnectionsForPatient(user.email);
        const consents = await fetchPatientConsentRequests(user.email);
        const advConns = await fetchPatientAdvocateConnectionsForPatient(user.email);
        if (!active) return;
        setDoctorConnections(conns);
        setConsentRequests(consents);
        setAdvocateConnections(advConns);
      } catch (e) {}
    }
    if (activeTab === "connections" || activeTab === "dashboard") {
       void loadData();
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
  const [approvalLetterName, setApprovalLetterName] = useState("");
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
    defaultValues: { gender: "", consent: false },
  });


  const loginForm = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });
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
      // Load local profile snapshot and bookmarks
      const savedLocal = loadSavedProfile(user.email);
      if (savedLocal) {
        setProfile({ ...savedLocal, name: user.name, email: user.email });
      } else {
        setProfile((current) => ({ ...current, name: user.name, email: user.email }));
      }

      // Fetch DB profile and bookmarks
      fetchPatientBookmarks().then(setBookmarks).catch(console.error);
      fetchPatientProfile().then((saved: any) => {
        if (active && saved) {
          setProfile((p) => ({ ...p, name: user.name, email: user.email, ...saved }));
        }
      }).catch(console.error);

      setDocumentName("");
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
        [trial.title, trial.area, trial.location, trial.state, trial.sites.join(" "), trial.description].some((value) =>
          value.toLowerCase().includes(query),
        );
      return matchesQuery && (phase === "All" || trial.phase === phase) && (status === "All" || trial.status === status) && (location === "All" || trial.state === location);
    });
  }, [location, phase, search, status, trials]);

  const onRegister = async (values: RegistrationValues) => {
    setLoading(true);
    const saved = await submitPatientRegistration(values);
    if (saved) {
      const profileValues: ProfileValues = {
        name: values.name,
        dateOfBirth: values.dateOfBirth,
        gender: values.gender,
        diagnosis: "",
        state: values.state,
        city: values.city,
        contact: values.contact,
        email: values.email,
        emergencyContact: "",
      };

      setProfile(profileValues);
      saveProfileToStorage(profileValues);
      
      // Attempt to save to DB (ignores if not fully logged in yet, context handles login)
      savePatientProfile({
        bloodGroup: "", allergies: "", currentMedications: "",
        emergencyContactName: values.name, emergencyContactPhone: values.contact, emergencyContactRelation: "Self"
      }).catch(console.error);

      registrationForm.reset();
      navigate("/patient-dashboard", { state: { isNewUser: true } });
    }
    setLoading(false);
  };

  const onLogin = async (values: LoginValues) => {
    setLoginLoading(true);
    const ok = await login(values.email, values.otp, "Patient");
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
          status: "Doctor Approval",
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

  const withdrawApplication = (applicationId: string) => {
    setPortalApplications((current) =>
      current.map((application) =>
        application.id === applicationId
          ? { ...application, status: "Withdrawn", lastUpdate: "You withdrew this application. The patient navigation team has been notified." }
          : application,
      ),
    );
    showToast("Application withdrawn. Your right to withdraw has been recorded.", "info");
  };

  const saveProfile = async (values: ProfileValues) => {
    setProfile(values);
    saveProfileToStorage(values);
    try {
      await savePatientProfile({ 
        bloodGroup: "", allergies: "", currentMedications: "",
        emergencyContactName: values.name, emergencyContactPhone: values.emergencyContact, emergencyContactRelation: "Self"
      });
      showToast("Profile updated safely.", "success");
    } catch (e) {
      console.error(e);
      showToast("Could not save to network.", "error");
    }
  };



  const contactInvestigator = (application: PortalApplication) => {
    showToast(`Secure message opened for ${application.investigator}.`, "info");
  };

  const suggestedTrials = useMemo(() => {
    const diagnosis = (profile.diagnosis || "").trim().toLowerCase();
    if (!diagnosis) {
      return trials.filter((trial) => trial.status === "Recruiting").slice(0, 3);
    }

    const matches = trials.filter((trial) =>
      [trial.title, trial.area, trial.description].some((value) => value.toLowerCase().includes(diagnosis)),
    );

    return (matches.length > 0 ? matches : trials).slice(0, 3);
  }, [profile.diagnosis, trials]);

  if (isPatient) {
    const activeApplications = portalApplications.filter((application) => application.status !== "Withdrawn");
    const savedTrials = trials.filter((trial) => bookmarks.includes(trial.id));

    return (
      <main style={bodyScaleStyle}>
        <section className="bg-mist py-10 contrast-surface">
          <div className="container-page">
            <div className="contrast-panel grid gap-6 rounded-md border border-slate-200 bg-white p-6 shadow-sm lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
              <div>
                <p className="text-sm font-bold uppercase tracking-wide text-teal">Patient dashboard</p>
                <h1 className="mt-2 text-3xl font-bold text-navy md:text-4xl">Welcome, {profile.name}</h1>
                <p className="mt-3 max-w-3xl text-lg text-slate-700">
                  Track trial applications, manage documents, save suitable trials, and keep consent preferences visible in one secure workspace.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  { label: "Active applications", value: activeApplications.length },
                  { label: "Saved trials", value: bookmarks.length },
                  { label: "Appointments", value: activeApplications.filter((item) => !item.appointment.toLowerCase().startsWith("to be scheduled")).length },
                ].map((item) => (
                  <div key={item.label} className="rounded-md bg-navy p-4 text-white">
                    <p className="text-3xl font-bold">{item.value}</p>
                    <p className="mt-1 text-sm text-slate-200">{item.label}</p>
                  </div>
                ))}
              </div>
            </div>
            <nav className="mt-6 flex gap-2 overflow-x-auto pb-2" aria-label="Patient portal sections">
              {tabItems.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`focus-ring inline-flex shrink-0 items-center gap-2 rounded-md border px-4 py-3 font-bold ${
                    activeTab === id ? "border-teal bg-teal text-white" : "border-slate-200 bg-white text-navy hover:border-teal"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {label}
                </button>
              ))}
            </nav>
          </div>
        </section>

        <section className="py-12">
          <div className="container-page">
            {activeTab === "dashboard" && (
              <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
                {(!profile.diagnosis || !documentName) && !hideCompleteProfile && (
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
                        <select className="form-field w-full" value={profile.diagnosis} onChange={(e) => setProfile({...profile, diagnosis: e.target.value})}>
                          <option value="">Select</option>
                          {diagnosisOptions.map(item => <option key={item} value={item}>{item}</option>)}
                        </select>
                      </label>
                      <label className="block">
                        <span className="form-label text-navy">Medical history document</span>
                        <p className="text-xs text-slate-600 mb-2">Upload relevant medical records to strengthen future trial applications. You can also add this later when expressing interest in a specific trial.</p>
                        <input className="form-field w-full bg-white" type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" onChange={async (event) => {
                          const file = event.target.files?.[0];
                          if (file) {
                            try {
                              showToast(`Uploading ${file.name}...`, "info");
                              await uploadDocument(file);
                              setDocumentName(file.name);
                              showToast("Medical document uploaded securely.", "success");
                            } catch (e) {
                              console.error(e);
                              showToast("Upload failed.", "error");
                            }
                          }
                        }} />
                        {documentName && <p className="mt-2 text-sm font-semibold text-teal">Uploaded: {documentName}</p>}
                      </label>
                    </div>
                    <button type="button" onClick={() => { saveProfile(profile); setHideCompleteProfile(true); }} className="focus-ring mt-6 rounded-md bg-teal px-5 py-3 font-bold text-white hover:bg-navy">
                      Save Profile
                    </button>
                  </div>
                )}
                {(!profile.diagnosis || !documentName) && hideCompleteProfile && !hideCompleteBanner && (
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
                        activeApplications.map((application) => (
                          <ApplicationStatusCard key={application.id} application={application} onMessage={contactInvestigator} onWithdraw={withdrawApplication} />
                        ))
                      ) : (
                        <p className="rounded-md bg-mist p-4 text-slate-700">
                          No trial applications yet. Search active trials and submit interest when you find a suitable study.
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="text-2xl font-bold text-navy">Notifications</h2>
                    <div className="mt-4 grid gap-3">
                      {activeApplications.length > 0 ? (
                        activeApplications.map((application) => (
                          <div key={application.id} className="flex gap-3 rounded-md bg-mist p-4 text-slate-700">
                            <Bell className="mt-1 h-5 w-5 shrink-0 text-teal" aria-hidden="true" />
                            <p>{application.lastUpdate}</p>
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
                    <h2 className="text-2xl font-bold text-navy">Profile snapshot</h2>
                    <dl className="mt-4 grid gap-3 text-slate-700">
                      {[
                        ["Diagnosis", profile.diagnosis],
                        ["State", profile.state],
                        ["City", profile.city],
                        ["Contact", profile.contact],
                        ["Email", profile.email],
                      ].map(([label, value]) => (
                        <div key={label} className="rounded-md bg-mist p-3">
                          <dt className="text-sm font-bold uppercase tracking-wide text-teal">{label}</dt>
                          <dd className="mt-1 font-semibold text-navy">{value || "Not added yet"}</dd>
                        </div>
                      ))}
                    </dl>
                    <button type="button" onClick={() => setActiveTab("profile")} className="focus-ring mt-5 rounded-md bg-teal px-4 py-3 font-bold text-white hover:bg-navy">
                      Edit profile
                    </button>
                  </div>
                  <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="text-2xl font-bold text-navy">Saved trials</h2>
                    <div className="mt-4 space-y-3">
                      {savedTrials.length > 0 ? (
                        savedTrials.map((trial) => (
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
                  {portalApplications.map((application) => (
                    <ApplicationStatusCard key={application.id} application={application} onMessage={contactInvestigator} onWithdraw={withdrawApplication} />
                  ))}
                  {applications.map((application) => (
                    <article key={application.id} className="rounded-md border border-slate-200 p-5">
                      <h3 className="text-lg font-bold text-navy">{application.trialTitle}</h3>
                      <p className="mt-1 text-slate-600">Submitted: {application.submittedAt}</p>
                      <span className="mt-3 inline-flex rounded-full bg-teal/10 px-3 py-1 text-sm font-bold text-teal">{application.status}</span>
                    </article>
                  ))}
                  {portalApplications.length === 0 && applications.length === 0 && (
                    <p className="rounded-md bg-mist p-4 text-slate-700">No applications submitted yet.</p>
                  )}
                </div>
              </div>
            )}

            {activeTab === "profile" && (
              <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
                <form onSubmit={profileForm.handleSubmit(saveProfile)} className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm" noValidate>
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
                    <label>
                      <span className="form-label">Diagnosis</span>
                      <select className="form-field" {...profileForm.register("diagnosis")}>
                        <option value="">Select</option>
                        {diagnosisOptions.map((item) => (
                          <option key={item} value={item}>{item}</option>
                        ))}
                      </select>
                      {profileForm.formState.errors.diagnosis && <p className="form-error">{profileForm.formState.errors.diagnosis.message}</p>}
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
                    <label className="md:col-span-2">
                      <span className="form-label">Upload medical history documents</span>
                      <input className="form-field" type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" onChange={async (event) => {
                        const file = event.target.files?.[0];
                        if (file) {
                          try {
                            showToast(`Uploading ${file.name}...`, "info");
                            await uploadDocument(file);
                            setDocumentName(file.name);
                            showToast("Medical document uploaded securely.", "success");
                          } catch (e) {
                            console.error(e);
                            showToast("Upload failed.", "error");
                          }
                        }
                      }} />
                      {documentName && <p className="mt-2 text-sm font-semibold text-teal">Current document: {documentName}</p>}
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
                            <p className="font-bold text-navy">{conn.advocateEmail}</p>
                            <p className="text-sm text-slate-500">Connected: {new Date(conn.createdAt).toLocaleDateString()}</p>
                            <span className={`inline-block mt-2 px-2 py-1 text-xs font-bold rounded-full ${conn.status === 'Approved' ? 'bg-teal/10 text-teal' : 'bg-orange-100 text-orange-600'}`}>
                              {conn.status}
                            </span>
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
                          {req.status === "pending" && (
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
                <h2 className="text-2xl font-bold text-navy">Medical Documents</h2>
                <p className="mt-2 text-slate-600">Upload and manage your medical reports securely.</p>
                
                <div className="mt-6">
                  <div className="border-2 border-dashed border-slate-300 rounded-md p-12 text-center bg-slate-50">
                    <Files className="mx-auto h-12 w-12 text-slate-300 mb-4" />
                    <p className="text-slate-600 font-medium">Drag and drop your reports here, or click to browse.</p>
                    <button className="mt-4 px-6 py-2 bg-navy text-white font-bold rounded hover:bg-teal">
                      Browse Files
                    </button>
                  </div>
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
    <>
      <section className="bg-mist py-16 contrast-surface">
        <div className="container-page grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <SectionHeader
            eyebrow="Patient access"
            title="Patient portal"
            description="Register or sign in to access trial discovery, applications, profile documents, education, and privacy settings."
          />
          <div className="contrast-panel rounded-md border border-slate-200 bg-white p-5 shadow-sm">
            <DataNotice />
          </div>
        </div>
      </section>

      <section className="py-12 md:py-16">
        <div className="container-page flex flex-col items-center">
          {/* Tab Navigation */}
          <div className="flex w-full max-w-md rounded-lg border border-slate-200 bg-slate-50 p-1 shadow-sm mb-8">
            <button
              type="button"
              onClick={() => setAuthTab("login")}
              className={`flex-1 rounded-md py-3 text-sm font-bold transition-all focus-ring ${
                authTab === "login" ? "bg-teal text-white shadow" : "text-slate-500 hover:text-navy"
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => setAuthTab("register")}
              className={`flex-1 rounded-md py-3 text-sm font-bold transition-all focus-ring ${
                authTab === "register" ? "bg-teal text-white shadow" : "text-slate-500 hover:text-navy"
              }`}
            >
              New Patient Registration
            </button>
          </div>

          {/* Tab Content Container */}
          <div className="w-full max-w-2xl relative">
            {/* Login Form */}
            {authTab === "login" && (
              <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                <form onSubmit={loginForm.handleSubmit(onLogin)} className="contrast-panel rounded-xl border border-slate-200 bg-white p-6 md:p-10 shadow-sm mx-auto max-w-md" noValidate>
                  <div className="flex items-center gap-3 justify-center mb-8">
                    <LogIn className="h-6 w-6 text-teal" aria-hidden="true" />
                    <h2 className="text-2xl font-bold text-navy">Patient Login</h2>
                  </div>
                  <div className="grid gap-5">
                    <label className="block">
                      <span className="form-label">Email</span>
                      <input className="form-field w-full h-12" type="email" {...loginForm.register("email")} />
                      {loginForm.formState.errors.email && <p className="form-error mt-1">{loginForm.formState.errors.email.message}</p>}
                    </label>
                    <label className="block">
                      <input className="form-field w-full h-12" type="text" placeholder="Enter OTP or Password" {...loginForm.register("otp")} />
                      {loginForm.formState.errors.otp && <p className="form-error mt-1">{loginForm.formState.errors.otp.message}</p>}
                      {import.meta.env.DEV && (
                        <p className="mt-2 text-xs font-mono text-teal bg-teal/10 inline-block px-2 py-1 rounded">Dev only: 123456</p>
                      )}
                    </label>
                  </div>
                  <button type="submit" disabled={loginLoading} className="focus-ring mt-8 w-full rounded-md bg-navy px-5 py-4 font-bold text-white hover:bg-teal transition-colors disabled:cursor-wait disabled:opacity-70">
                    {loginLoading ? "Signing in..." : "Login to Dashboard"}
                  </button>
                  <p className="mt-6 text-center text-sm font-medium text-slate-600">
                    New here? <button type="button" onClick={() => setAuthTab("register")} className="text-teal hover:text-navy underline underline-offset-2 focus-ring rounded-sm">Register a patient profile</button>
                  </p>
                </form>
              </div>
            )}

            {/* Registration Form */}
            {authTab === "register" && (
              <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                <form onSubmit={registrationForm.handleSubmit(onRegister)} className="contrast-panel rounded-xl border border-slate-200 bg-white p-6 md:p-10 shadow-sm mx-auto" noValidate>
                  <div className="flex items-center gap-3 justify-center mb-8">
                    <UserPlus className="h-6 w-6 text-teal" aria-hidden="true" />
                    <h2 className="text-2xl font-bold text-navy">Patient Registration</h2>
                  </div>
                  <div className="grid gap-5 md:grid-cols-2">
                    <label className="block md:col-span-2">
                      <span className="form-label">Full name</span>
                      <input className="form-field w-full h-12" {...registrationForm.register("name")} />
                      {registrationForm.formState.errors.name && <p className="form-error mt-1">{registrationForm.formState.errors.name.message}</p>}
                    </label>
                    <label className="block">
                      <span className="form-label">Date of Birth</span>
                      <input className="form-field w-full h-12" type="date" {...registrationForm.register("dateOfBirth")} />
                      {registrationForm.formState.errors.dateOfBirth && <p className="form-error mt-1">{registrationForm.formState.errors.dateOfBirth.message}</p>}
                    </label>
                    <label className="block">
                      <span className="form-label">Gender</span>
                      <select className="form-field w-full h-12" {...registrationForm.register("gender")}>
                        <option value="">Select</option>
                        <option>Female</option>
                        <option>Male</option>
                        <option>Non-binary</option>
                        <option>Prefer not to say</option>
                      </select>
                      {registrationForm.formState.errors.gender && <p className="form-error mt-1">{registrationForm.formState.errors.gender.message}</p>}
                    </label>

                    <label className="block">
                      <span className="form-label">State</span>
                      <select className="form-field w-full h-12" {...registrationForm.register("state")}>
                        <option value="">Select State</option>
                        {INDIAN_STATES_AND_UTS.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                      {registrationForm.formState.errors.state && <p className="form-error mt-1">{registrationForm.formState.errors.state.message}</p>}
                    </label>
                    <label className="block">
                      <span className="form-label">City</span>
                      <input className="form-field w-full h-12" placeholder="Enter City" {...registrationForm.register("city")} />
                      {registrationForm.formState.errors.city && <p className="form-error mt-1">{registrationForm.formState.errors.city.message}</p>}
                    </label>
                    <label className="block">
                      <span className="form-label">Contact number</span>
                      <input className="form-field w-full h-12" type="tel" {...registrationForm.register("contact")} />
                      {registrationForm.formState.errors.contact && <p className="form-error mt-1">{registrationForm.formState.errors.contact.message}</p>}
                    </label>
                    <label className="block md:col-span-2">
                      <span className="form-label">Email</span>
                      <input className="form-field w-full h-12" type="email" {...registrationForm.register("email")} />
                      {registrationForm.formState.errors.email && <p className="form-error mt-1">{registrationForm.formState.errors.email.message}</p>}
                    </label>
                  </div>
                  <label className="mt-6 flex items-start gap-3 text-sm font-medium text-slate-700 cursor-pointer group">
                    <div className="relative flex items-start pt-0.5">
                      <input type="checkbox" className="peer mt-0 h-5 w-5 cursor-pointer rounded border-slate-300 text-teal focus:ring-teal" {...registrationForm.register("consent")} />
                    </div>
                    <span className="group-hover:text-navy transition-colors leading-relaxed">
                      I give explicit consent for Shaktipeeth to use my submitted information only for trial matching, patient navigation, and related communication.
                    </span>
                  </label>
                  {registrationForm.formState.errors.consent && <p className="form-error mt-2">{registrationForm.formState.errors.consent.message}</p>}
                  <button type="submit" disabled={loading} className="focus-ring mt-8 w-full md:w-auto inline-flex justify-center rounded-md bg-teal px-8 py-4 font-bold text-white hover:bg-navy transition-colors disabled:cursor-wait disabled:opacity-70">
                    {loading ? "Creating profile..." : "Register Patient Profile"}
                  </button>
                  <div className="mt-8 pt-6 border-t border-slate-100 text-center">
                    <p className="text-sm font-medium text-slate-600">
                      Already registered? <button type="button" onClick={() => setAuthTab("login")} className="text-teal hover:text-navy underline underline-offset-2 focus-ring rounded-sm">Login here</button>
                    </p>
                  </div>
                </form>
              </div>
            )}
          </div>

          {/* Feature List */}
          <div className="w-full mt-16 border-t border-slate-200 pt-12 md:pt-16">
            <h3 className="text-center text-xl font-bold text-navy mb-8">What opens after login</h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 w-full">
              {[
                { title: "Trial search and bookmarks", icon: Search },
                { title: "Multi-step applications with consent", icon: FileCheck2 },
                { title: "Status tracking and appointments", icon: Bell },
                { title: "Profile documents and settings", icon: UserCog }
              ].map((item) => (
                <div key={item.title} className="flex flex-col items-center text-center gap-3 rounded-xl bg-white border border-slate-100 p-6 shadow-sm">
                  <div className="grid h-12 w-12 place-items-center rounded-full bg-teal/10 text-teal">
                    <item.icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <p className="font-semibold text-navy leading-tight">{item.title}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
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
  const activeIndex = application.status === "Withdrawn" ? -1 : statusSteps.indexOf(application.status);

  return (
    <article className="rounded-md border border-slate-200 p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-lg font-bold text-navy">{application.trialTitle}</h3>
          <p className="mt-1 text-sm text-slate-600">{application.hospital}</p>
          <p className="mt-1 text-sm text-slate-600">Submitted: {application.submittedAt}</p>
        </div>
        <span className={`self-start rounded-full px-3 py-1 text-sm font-bold ${application.status === "Withdrawn" ? "bg-red-50 text-red-700" : "bg-teal/10 text-teal"}`}>
          {application.status}
        </span>
      </div>
      <div className="mt-5 grid gap-2 md:grid-cols-5">
        {statusSteps.map((step, index) => (
          <div key={step} className={`rounded-md border p-3 text-sm font-bold ${index <= activeIndex ? "border-teal bg-teal/10 text-teal" : "border-slate-200 bg-mist text-slate-600"}`}>
            {step}
          </div>
        ))}
      </div>
      <div className="mt-4 rounded-md bg-mist p-4 text-slate-700">
        <p className="font-semibold text-navy">Next appointment: {application.appointment}</p>
        <p className="mt-1">{application.lastUpdate}</p>
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={() => onMessage(application)} className="focus-ring inline-flex items-center gap-2 rounded-md border border-slate-300 px-4 py-3 font-bold text-navy hover:border-teal">
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          Contact investigator
        </button>
        {application.status !== "Withdrawn" && (
          <button type="button" onClick={() => onWithdraw(application.id)} className="focus-ring inline-flex items-center gap-2 rounded-md border border-red-200 px-4 py-3 font-bold text-red-700 hover:bg-red-50">
            <XCircle className="h-4 w-4" aria-hidden="true" />
            Withdraw
          </button>
        )}
      </div>
    </article>
  );
}
