import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, BarChart3, Building2, Calendar, CalendarDays, CheckCircle2, ClipboardList, Clock, Edit3, Eye, EyeOff, FilePlus2, FileText, FlaskConical, HeartHandshake, LayoutDashboard, Lock, Mail, Menu, Newspaper, Plus, RefreshCw, Save, Trash2, Upload, UserCheck, UsersRound, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { z } from "zod";
import { Link } from "react-router-dom";
import { SearchableSelect } from "../components/SearchableSelect";
import { SectionHeader } from "../components/SectionHeader";
import { useApp } from "../context/AppContext";
import { CANCER_TYPES } from "../constants/cancerTypes";
import { indianStates } from "../constants/indianStates";
import {
  fetchAdminSubmissionSummary,
  fetchStakeholderKpiCounts,
  updateMembershipApplicationStatus,
  updateStakeholderVerificationStatus,
  updateAdvocateVerificationStatus,
  approveTrial,
  rejectTrial,
  fetchAdminEnrollmentRegistry,
  fetchAdminPendingApplications,
  updateApplicationStatus,
  fetchAdminPendingResearchDrugs,
  approveDrugForResearch,
  fetchAdminCroAssignments,
  forceCloseCroAssignment,
  getDocumentUrl,
  downloadDocumentBlob,
  fetchNewsItems,
  fetchConsortiumEvents,
  uploadNewsEventImage,
  createCmsNewsItem,
  updateCmsNewsItem,
  deleteCmsNewsItem,
  createConsortiumEvent,
  updateConsortiumEvent,
  deleteConsortiumEvent,
  type AdminSubmissionSummary,
} from "../lib/supabaseApi";
import type { SponsorType, Trial, TrialPhase, TrialStatus } from "../types";

const TABS = [
  { id: "overview", label: "Consortium Operations Overview" },
  { id: "trials", label: "Manage and Add Trials" },
  { id: "research_drugs", label: "Drugs for Research" },
  { id: "users", label: "Manage and Approve Users" },
  { id: "memberships", label: "Manage Memberships" },
  { id: "advocates", label: "Patient Advocates" },
  { id: "content", label: "Content Management" },
  { id: "enrollments", label: "Trial Enrollments" },
];

const adminLoginSchema = z.object({
  email: z.string().email("Please enter a valid email."),
  otp: z.string().min(6, "Password or OTP must be at least 6 characters."),
});

const trialSchema = z.object({
  title: z.string().min(5, "Please enter a trial title."),
  area: z.string().min(2, "Please enter a therapeutic area."),
  phase: z.enum(["Phase I", "Phase II", "Phase III", "Phase IV"]),
  location: z.string().min(2, "Please enter a city."),
  state: z.string().min(2, "Please enter a state."),
  status: z.enum(["Recruiting", "Active", "Completed"]),
  sponsorType: z.enum(["Academic", "Pharma/Biotech", "Government", "CRO"]),
  sponsor: z.string().min(2, "Please enter a sponsor."),
  principalInvestigator: z.string().min(2, "Please enter the principal investigator."),
  description: z.string().min(10, "Please enter a brief description."),
  sites: z.string().min(2, "Please enter at least one site."),
});

type AdminLoginValues = z.infer<typeof adminLoginSchema>;
type TrialValues = z.infer<typeof trialSchema>;

const chartColors = ["#00A7A0", "#0B2E59", "#E99B12", "#5B7083", "#32C1B8"];

const VERIFICATION_CHECKLISTS: Record<string, string[]> = {
  "Doctor / Investigator": [
    "Verify NMR Number against National Medical Register database.",
    "Check GCP (Good Clinical Practice) compliance or clinical trial training certificate.",
    "Confirm investigator affiliation with the specified clinical trial site/hospital."
  ],
  "Hospital": [
    "Verify hospital registration number in the state registry.",
    "Check CDSCO registration status of the Ethics Committee.",
    "Confirm the authorized contact person's employment status."
  ],
  "Pharmaceutical Company": [
    "Verify manufacturing license against MCA/CDSCO registries.",
    "Verify corporate email domain matches company records.",
    "Confirm authorized signatory status of the contact person."
  ],
  "CRO": [
    "Verify CRO registration ID and CDSCO registration status.",
    "Verify GCP training certificates for operational leads.",
    "Confirm corporate email domain and official representation."
  ],
  "Patient Advocate": [
    "Verify patient advocacy certification or valid ID.",
    "Check affiliation with the declared patient organization.",
    "Confirm contact details and patient community representation."
  ]
};

const adminInputClass =
  "w-full rounded-xl border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#242522] placeholder:text-[#8C9087] transition-all focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15";
const adminLabelClass = "block text-xs font-semibold text-[#242522] mb-1.5";
const adminErrorClass = "mt-1.5 text-[11px] font-medium text-[#A64B44]";
const NEWS_CATEGORY_PRESETS = [
  "Consortium update",
  "Clinical milestone",
  "Policy & Ethics",
  "Research highlight",
  "Patient advocacy",
];
const QUICK_TIME_SLOTS = [
  { label: "9:30 AM", value: "09:30" },
  { label: "10:00 AM", value: "10:00" },
  { label: "11:30 AM", value: "11:30" },
  { label: "2:00 PM", value: "14:00" },
  { label: "4:00 PM", value: "16:00" },
];

const toLocalDateInput = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const formatReadableDateTime = (value: string) => {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  const datePart = parsed.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const timePart = parsed.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  return `${datePart} · ${timePart} IST`;
};

const formatDisplayDate = (isoDate: string) => {
  if (!isoDate) return "";
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const createId = (title: string) =>
  `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${Date.now().toString(36)}`;

const emptyAdminSummary: AdminSubmissionSummary = {
  patients: [],
  memberships: [],
  applications: [],
  stakeholderProposals: [],
  verificationRequests: [],
  advocateVerificationRequests: [],
  messages: [],
  events: [],
  trialApprovals: [],
};

export function AdminDashboard() {
  const { user, authLoading, login, trials, addTrial, deleteTrial, updateTrial, updateTrialStatus, showToast, refreshTrials } = useApp();
  const [loginLoading, setLoginLoading] = useState(false);
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [trialLoading, setTrialLoading] = useState(false);
  const [editingTrial, setEditingTrial] = useState<Trial | null>(null);
  const [adminSummary, setAdminSummary] = useState<AdminSubmissionSummary>(emptyAdminSummary);
  const [stakeholderKpis, setStakeholderKpis] = useState<{ label: string; value: number }[]>([]);
  const [adminDataLoading, setAdminDataLoading] = useState(false);
  const [finalApprovals, setFinalApprovals] = useState<Record<string, boolean>>({});
  const [checklistTicks, setChecklistTicks] = useState<Record<string, Record<number, boolean>>>({});
  const [cmsNews, setCmsNews] = useState<any[]>([]);
  const [cmsEvents, setCmsEvents] = useState<any[]>([]);
  const [contentSaving, setContentSaving] = useState(false);
  const [editingNewsId, setEditingNewsId] = useState<string | null>(null);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [newsImage, setNewsImage] = useState<File | null>(null);
  const [eventImage, setEventImage] = useState<File | null>(null);
  const [newsForm, setNewsForm] = useState({ title: "", tagline: "", description: "", imageUrl: "", date: "", category: "Consortium update" });
  const [eventForm, setEventForm] = useState({ title: "", tagline: "", description: "", imageUrl: "", eventDate: "" });
  const [enrollmentRegistry, setEnrollmentRegistry] = useState<any[]>([]);
  const [pendingEnrollments, setPendingEnrollments] = useState<any[]>([]);
  const [pendingResearchDrugs, setPendingResearchDrugs] = useState<any[]>([]);
  const [croAssignments, setCroAssignments] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState("overview");
  const [trialsView, setTrialsView] = useState<"registry" | "form">("registry");
  const [contentView, setContentView] = useState<"news" | "event">("news");
  const [newsDateIso, setNewsDateIso] = useState("");
  const [newsPreviewUrl, setNewsPreviewUrl] = useState<string | null>(null);
  const [eventPreviewUrl, setEventPreviewUrl] = useState<string | null>(null);
  const contentFormRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!newsImage) {
      setNewsPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(newsImage);
    setNewsPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [newsImage]);

  useEffect(() => {
    if (!eventImage) {
      setEventPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(eventImage);
    setEventPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [eventImage]);

  const isChecklistComplete = (requestId: string, roleType: string) => {
    const list = VERIFICATION_CHECKLISTS[roleType] || [];
    const ticks = checklistTicks[requestId] || {};
    return list.every((_, index) => ticks[index]);
  };

  const loginForm = useForm<AdminLoginValues>({
    resolver: zodResolver(adminLoginSchema),
  });
  const adminOtp = useWatch({ control: loginForm.control, name: "otp" }) || "";

  const trialForm = useForm<TrialValues>({
    resolver: zodResolver(trialSchema),
    defaultValues: {
      phase: "Phase II",
      status: "Recruiting",
      sponsorType: "Academic",
    },
  });
  const editTrialForm = useForm<TrialValues>({
    resolver: zodResolver(trialSchema),
  });
  const [trialAreaFilter, setTrialAreaFilter] = useState("All");

  const refreshAdminSummary = async () => {
    setAdminDataLoading(true);
    try {
      const summary = await fetchAdminSubmissionSummary();
      setAdminSummary(summary);
      
      const counts = await fetchStakeholderKpiCounts();
      setStakeholderKpis([
        { label: "Active site feasibilities", value: counts.activeSiteFeasibilities },
        { label: "Recruitment pipelines", value: counts.recruitmentPipelines },
        { label: "Consortium partners", value: counts.consortiumPartners },
        { label: "Pending reviews", value: counts.pendingReviews },
      ]);

      const enrollments = await fetchAdminEnrollmentRegistry();
      setEnrollmentRegistry(enrollments);

      const pendingApps = await fetchAdminPendingApplications();
      setPendingEnrollments(pendingApps);
      const researchDrugs = await fetchAdminPendingResearchDrugs();
      setPendingResearchDrugs(researchDrugs);
      setCroAssignments(await fetchAdminCroAssignments());
    } catch (error) {
      console.error(error);
      setAdminSummary(emptyAdminSummary);
      showToast("Could not load admin submissions. Check Supabase admin read policies or addon tables.", "error");
    } finally {
      setAdminDataLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role !== "Admin") {
      return;
    }

    void refreshAdminSummary();
  }, [user?.role]);

  const refreshCmsContent = async () => {
    try {
      const [news, events] = await Promise.all([fetchNewsItems(), fetchConsortiumEvents()]);
      setCmsNews(news);
      setCmsEvents(events);
    } catch (error) {
      console.error(error);
      showToast("Could not load news and events.", "error");
    }
  };

  useEffect(() => {
    if (user?.role === "Admin") void refreshCmsContent();
  }, [user?.role]);

  const dashboardCounts = useMemo(
    () => ({
      patients: adminSummary.patients.length,
      memberships: adminSummary.memberships.filter((item) => item.status !== "Approved").length,
      applications: adminSummary.applications.length,
      proposals: adminSummary.stakeholderProposals.length,
    }),
    [adminSummary],
  );

  const trialAreaData = useMemo(
    () =>
      Object.entries(
        trials.reduce<Record<string, number>>((counts, trial) => {
          counts[trial.area] = (counts[trial.area] ?? 0) + 1;
          return counts;
        }, {}),
      ).map(([area, count]) => ({ area, trials: count })),
    [trials],
  );

  const registrationTrendData = useMemo(
    () => {
      const grouped = adminSummary.patients.reduce<Record<string, { date: string; patients: number; sortKey: string }>>(
        (acc, patient) => {
          const parsed = new Date(patient.createdAt);
          const isValid = !Number.isNaN(parsed.getTime());
          const sortKey = isValid ? parsed.toISOString().slice(0, 10) : String(patient.createdAt).slice(0, 10);
          const label = isValid
            ? parsed.toLocaleDateString("en-IN", { day: "numeric", month: "short" })
            : sortKey;
          if (!acc[sortKey]) {
            acc[sortKey] = { date: label, patients: 0, sortKey };
          }
          acc[sortKey].patients += 1;
          return acc;
        },
        {},
      );
      return Object.values(grouped)
        .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
        .map(({ date, patients }) => ({ date, patients }));
    },
    [adminSummary.patients],
  );

  const applicationChartData = useMemo(
    () =>
      Object.entries(
        adminSummary.applications.reduce<Record<string, number>>((counts, application) => {
          counts[application.trialTitle] = (counts[application.trialTitle] ?? 0) + 1;
          return counts;
        }, {}),
      ).map(([name, value]) => ({ name, value })),
    [adminSummary.applications],
  );

  const onAdminLogin = async (values: AdminLoginValues) => {
    setLoginLoading(true);
    await login(values.email, values.otp, "Admin");
    setLoginLoading(false);
  };

  const onAddTrial = async (values: TrialValues) => {
    setTrialLoading(true);
    const trial: Trial = {
      id: createId(values.title),
      title: values.title,
      area: values.area,
      phase: values.phase as TrialPhase,
      location: values.location,
      state: values.state,
      status: values.status as TrialStatus,
      sponsorType: values.sponsorType as SponsorType,
      sponsor: values.sponsor,
      principalInvestigator: values.principalInvestigator,
      description: values.description,
      fullDescription: values.description,
      eligibility: "Eligibility will be confirmed by the study team based on the approved protocol.",
      inclusion: ["Protocol-specific inclusion criteria will be reviewed during screening."],
      exclusion: ["Protocol-specific exclusion criteria will be reviewed during screening."],
      sites: values.sites.split(",").map((site) => site.trim()).filter(Boolean),
    };
    await addTrial(trial);
    trialForm.reset({
      phase: "Phase II",
      status: "Recruiting",
      sponsorType: "Academic",
      title: "",
      area: "",
      location: "",
      state: "",
      sponsor: "",
      principalInvestigator: "",
      description: "",
      sites: "",
    });
    setTrialsView("registry");
    setTrialLoading(false);
  };

  const beginEditTrial = (trial: Trial) => {
    setEditingTrial(trial);
    setTrialsView("form");
    editTrialForm.reset({
      title: trial.title,
      area: trial.area,
      phase: trial.phase,
      location: trial.location,
      state: trial.state,
      status: trial.status,
      sponsorType: trial.sponsorType,
      sponsor: trial.sponsor,
      principalInvestigator: trial.principalInvestigator,
      description: trial.description,
      sites: trial.sites.join(", "),
    });
  };

  const onEditTrial = async (values: TrialValues) => {
    if (!editingTrial) {
      return;
    }

    setTrialLoading(true);
    await updateTrial({
      ...editingTrial,
      title: values.title,
      area: values.area,
      phase: values.phase as TrialPhase,
      location: values.location,
      state: values.state,
      status: values.status as TrialStatus,
      sponsorType: values.sponsorType as SponsorType,
      sponsor: values.sponsor,
      principalInvestigator: values.principalInvestigator,
      description: values.description,
      fullDescription: values.description,
      sites: values.sites.split(",").map((site) => site.trim()).filter(Boolean),
    });
    setEditingTrial(null);
    setTrialsView("registry");
    setTrialLoading(false);
  };


  const updateMembership = async (id: string, status: string) => {
    const previous = adminSummary.memberships;
    setAdminSummary((current) => ({
      ...current,
      memberships: current.memberships.map((item) => (item.id === id ? { ...item, status } : item)),
    }));

    try {
      await updateMembershipApplicationStatus(id, status);
      showToast(`Membership ${status.toLowerCase()}.`, "success");
    } catch (error) {
      console.error(error);
      setAdminSummary((current) => ({ ...current, memberships: previous }));
      showToast("Could not save membership approval to Supabase.", "error");
    }
  };

  const updateVerificationRequest = async (id: string, status: string) => {
    let reason: string | undefined = undefined;
    if (status === "Rejected") {
      const input = window.prompt("Please provide a reason for rejecting this application:");
      if (input === null) return; // User cancelled
      if (!input.trim()) {
        showToast("A reason is required to reject an application.", "error");
        return;
      }
      reason = input.trim();
    }

    const previous = adminSummary.verificationRequests;
    setAdminSummary((current) => ({
      ...current,
      verificationRequests: current.verificationRequests.map((item) => (item.id === id ? { ...item, status, rejectionReason: reason } : item)),
    }));

    try {
      await updateStakeholderVerificationStatus(id, status, reason);
      showToast(`Stakeholder verification marked as ${status.toLowerCase()}.`, "success");
      void refreshAdminSummary();
    } catch (error) {
      console.error(error);
      setAdminSummary((current) => ({ ...current, verificationRequests: previous }));
      showToast("Could not save stakeholder verification status to Supabase.", "error");
    }
  };

  const updateAdvocateRequest = async (id: string, status: string) => {
    let reason: string | undefined = undefined;
    if (status === "Rejected") {
      const input = window.prompt("Please provide a reason for rejecting this advocate application:");
      if (input === null) return;
      if (!input.trim()) {
        showToast("A reason is required to reject an application.", "error");
        return;
      }
      reason = input.trim();
    }

    const previous = adminSummary.advocateVerificationRequests;
    setAdminSummary((current) => ({
      ...current,
      advocateVerificationRequests: current.advocateVerificationRequests.map((item) =>
        item.id === id ? { ...item, status, rejectionReason: reason } : item
      ),
    }));

    try {
      await updateAdvocateVerificationStatus(id, status, reason);
      showToast(`Advocate verification marked as ${status.toLowerCase()}.`, "success");
    } catch (error) {
      console.error(error);
      setAdminSummary((current) => ({ ...current, advocateVerificationRequests: previous }));
      showToast("Could not save advocate verification status to Supabase.", "error");
    }
  };

  const resetNewsEditor = () => {
    setEditingNewsId(null);
    setNewsImage(null);
    setNewsDateIso("");
    setNewsForm({ title: "", tagline: "", description: "", imageUrl: "", date: "", category: "Consortium update" });
  };

  const resetEventEditor = () => {
    setEditingEventId(null);
    setEventImage(null);
    setEventForm({ title: "", tagline: "", description: "", imageUrl: "", eventDate: "" });
  };

  const saveNews = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!newsForm.title.trim() || !newsForm.tagline.trim() || !newsForm.description.trim()) {
      showToast("Add a title, tagline, and detailed description.", "error");
      return;
    }
    if (!editingNewsId && !newsImage) {
      showToast("Please upload a photo for the news item.", "error");
      return;
    }
    if (!editingNewsId && cmsNews.filter((item) => item.status === "published").length >= 3) {
      showToast("Only three published news items can be shown at once. Edit or remove one first.", "error");
      return;
    }
    setContentSaving(true);
    try {
      const imageUrl = newsImage ? await uploadNewsEventImage(newsImage) : newsForm.imageUrl;
      const payload = { ...newsForm, imageUrl, status: "published" as const };
      if (editingNewsId) await updateCmsNewsItem(editingNewsId, payload);
      else await createCmsNewsItem(payload);
      showToast(editingNewsId ? "News item updated." : "News item published.", "success");
      resetNewsEditor();
      await refreshCmsContent();
    } catch (error: any) {
      console.error(error);
      showToast(error?.message || "Could not save the news item.", "error");
    } finally {
      setContentSaving(false);
    }
  };

  const saveEvent = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!eventForm.title.trim() || !eventForm.tagline.trim() || !eventForm.description.trim() || !eventForm.eventDate) {
      showToast("Complete the event title, tagline, description, and date.", "error");
      return;
    }
    if (!editingEventId && !eventImage) {
      showToast("Please upload a photo for the event.", "error");
      return;
    }
    setContentSaving(true);
    try {
      const imageUrl = eventImage ? await uploadNewsEventImage(eventImage) : eventForm.imageUrl;
      const payload = { ...eventForm, imageUrl, status: "published" as const };
      if (editingEventId) await updateConsortiumEvent(editingEventId, payload);
      else await createConsortiumEvent(payload);
      showToast(editingEventId ? "Event updated." : "Event published.", "success");
      resetEventEditor();
      await refreshCmsContent();
    } catch (error: any) {
      console.error(error);
      showToast(error?.message || "Could not save the event.", "error");
    } finally {
      setContentSaving(false);
    }
  };

  const handleApproveResearchDrug = async (id: string, status: "Approved for Research" | "Rejected") => {
    try {
      await approveDrugForResearch(id, status);
      showToast(`Drug ${status === "Approved for Research" ? "approved" : "rejected"} for research collaboration.`, "success");
      const researchDrugs = await fetchAdminPendingResearchDrugs();
      setPendingResearchDrugs(researchDrugs);
    } catch (error) {
      console.error(error);
      showToast("Failed to update research drug status.", "error");
    }
  };

  const pendingVerifications = adminSummary.verificationRequests.filter((r) => r.status !== "Approved" && r.status !== "Rejected");
  const approvedVerifications = adminSummary.verificationRequests.filter((r) => r.status === "Approved");
  const rejectedVerifications = adminSummary.verificationRequests.filter((r) => r.status === "Rejected");

  const approvedGroups = approvedVerifications.reduce((acc, curr) => {
    if (!acc[curr.roleType]) acc[curr.roleType] = [];
    acc[curr.roleType].push(curr);
    return acc;
  }, {} as Record<string, typeof approvedVerifications>);

  const handleViewDocument = async (docRef: string) => {
    try {
      if (docRef.startsWith("data:")) {
        const win = window.open();
        if (win) {
          win.document.write(`<iframe src="${docRef}" frameborder="0" style="border:0; margin:0; padding:0; width:100%; height:100%;" allowfullscreen></iframe>`);
        }
        return;
      }
      const url = await getDocumentUrl(docRef);
      window.open(url || docRef, "_blank", "noopener,noreferrer");
    } catch (err) {
      console.error("Failed to open document:", err);
      window.open(docRef, "_blank", "noopener,noreferrer");
    }
  };

  const handleDownloadDocument = async (docRef: string, fileName: string) => {
    try {
      if (docRef.startsWith("data:")) {
        const a = document.createElement("a");
        a.href = docRef;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        return;
      }
      const blob = await downloadDocumentBlob(docRef);
      if (blob) {
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = blobUrl;
        const ext = docRef.split(".").pop()?.split("?")[0] || "pdf";
        a.download = `${fileName}.${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(blobUrl);
      } else {
        const url = await getDocumentUrl(docRef);
        window.open(url || docRef, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      console.error("Failed to download document:", err);
      window.open(docRef, "_blank", "noopener,noreferrer");
    }
  };

  const renderVerificationCard = (request: typeof adminSummary.verificationRequests[0]) => {
    const approvedChecklist = isChecklistComplete(request.id, request.roleType);
    return (
      <article key={request.id} className="relative rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-5 shadow-sm mt-3">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex-1">
            <p className="text-sm font-bold uppercase tracking-wide text-teal">{request.roleType}</p>
            <h4 className="font-bold text-navy text-lg">{request.fullName}</h4>
            <p className="font-semibold text-slate-800">{request.organization}</p>
            
            <div className="mt-3 grid gap-x-4 gap-y-1 sm:grid-cols-2 text-sm text-slate-600">
              <p><strong>Email:</strong> {request.email}</p>
              <p><strong>Phone:</strong> {request.phone}</p>
              <p><strong>Location:</strong> {request.city}, {request.state}</p>
              <p><strong>Specialization:</strong> {request.specialization}</p>
              <p><strong>Credential ID:</strong> <code className="bg-slate-100 px-1 rounded font-bold text-navy">{request.verificationId}</code></p>
            </div>

            {request.documentReference && (
              <div className="mt-3 text-sm">
                <span className="font-bold text-slate-700">Document Reference: </span>
                <div className="inline-flex flex-wrap items-center gap-2 mt-1">
                  <button
                    type="button"
                    onClick={() => handleViewDocument(request.documentReference!)}
                    className="inline-flex items-center gap-1.5 text-teal hover:bg-teal/20 font-bold text-sm bg-teal/10 px-3 py-1.5 rounded-md transition-colors"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
                    View Document
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadDocument(request.documentReference!, `${request.fullName.replace(/\s+/g, '_')}_Verification_Document`)}
                    className="inline-flex items-center gap-1.5 text-teal hover:bg-teal/20 font-bold text-sm bg-teal/10 px-3 py-1.5 rounded-md transition-colors"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
                    Download
                  </button>
                  {!request.documentReference.startsWith("data:") && (
                    <button
                      type="button"
                      onClick={() => handleViewDocument(request.documentReference!)}
                      className="text-xs text-slate-500 hover:text-teal underline font-mono max-w-xs truncate"
                      title={request.documentReference}
                    >
                      {request.documentReference.split("/").pop()}
                    </button>
                  )}
                </div>
              </div>
            )}

            {request.message && (
              <div className="mt-3 bg-slate-50 border-l-2 border-slate-300 p-2.5 rounded-r text-sm text-slate-700 italic">
                "{request.message}"
              </div>
            )}

            {request.status === "Rejected" && request.rejectionReason && (
              <div className="mt-3 bg-red-50 border-l-2 border-red-400 p-2.5 rounded-r text-sm text-red-700">
                <span className="font-bold">Rejection Reason:</span> {request.rejectionReason}
              </div>
            )}

            {/* Role-Specific Verification Checklist */}
            {request.status !== "Approved" && request.status !== "Rejected" && (
              <div className="mt-4 border-t border-slate-100 pt-3">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Required Verification Steps</p>
                <div className="space-y-2">
                  {(VERIFICATION_CHECKLISTS[request.roleType] || []).map((step, idx) => {
                    const isChecked = Boolean(checklistTicks[request.id]?.[idx]);
                    return (
                      <label key={idx} className="flex items-start gap-2.5 text-sm font-medium text-slate-700 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            setChecklistTicks((prev) => ({
                              ...prev,
                              [request.id]: {
                                ...(prev[request.id] || {}),
                                [idx]: e.target.checked
                              }
                            }));
                          }}
                          className="mt-0.5 h-4 w-4 rounded border-[#DED8CB] accent-[#00A7A0] focus:ring-[#00A7A0] cursor-pointer"
                        />
                        <span className={isChecked ? "text-slate-500 line-through transition-all duration-200" : "text-slate-700 transition-all duration-200"}>
                          {step}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col items-end gap-3 lg:w-72 lg:shrink-0 mt-4 lg:mt-0">
            {request.status !== "Approved" && request.status !== "Rejected" && (
              <>
                <div className="flex flex-wrap gap-2 justify-end w-full">
                  <button
                    type="button"
                    onClick={() => updateVerificationRequest(request.id, "More information needed")}
                    className="focus-ring rounded-md border border-slate-300 px-3 py-2 text-sm font-bold text-navy hover:border-gold"
                  >
                    More Info
                  </button>
                  <button
                    type="button"
                    onClick={() => updateVerificationRequest(request.id, "Rejected")}
                    className="focus-ring rounded-md border border-red-200 px-3 py-2 text-sm font-bold text-red-700 hover:bg-red-50"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => updateVerificationRequest(request.id, "Approved")}
                    disabled={!finalApprovals[request.id] || !approvedChecklist}
                    className="focus-ring rounded-md bg-teal px-3 py-2 text-sm font-bold text-white hover:bg-navy disabled:opacity-50 disabled:cursor-not-allowed"
                    title={!approvedChecklist ? "Please complete all verification checklist items first" : !finalApprovals[request.id] ? "Please check Final approval first" : ""}
                  >
                    Approve
                  </button>
                </div>
                <label className="mt-1 flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={Boolean(finalApprovals[request.id])}
                    onChange={(e) => setFinalApprovals((cur) => ({ ...cur, [request.id]: e.target.checked }))}
                    className="h-4 w-4 rounded border-[#DED8CB] accent-[#00A7A0] focus:ring-[#00A7A0] cursor-pointer"
                  />
                  <span className="font-semibold text-slate-700">Final approval</span>
                </label>
              </>
            )}
            <div className="mt-2 text-right">
              <span className="inline-block rounded-full bg-gold/15 px-3 py-1 text-sm font-bold text-amber-800">{request.status}</span>
            </div>
          </div>
        </div>
      </article>
    );
  };

  if (authLoading) {
    return (
      <section className="min-h-[calc(100vh-4.75rem)] flex items-center justify-center bg-[#F6F3EC] px-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-8 w-8 rounded-full border-2 border-[#DED8CB] border-t-[#00A7A0] animate-spin" aria-hidden="true" />
          <p className="text-xs font-medium text-[#6F7068]">Restoring session...</p>
        </div>
      </section>
    );
  }

  if (user && user.role !== "Admin") {
    const returnHref =
      user.role === "Doctor"
        ? "/doctor-dashboard"
        : user.role === "Patient Advocate"
        ? "/advocate-dashboard"
        : user.role === "CRO"
        ? "/cro-dashboard"
        : user.role === "Pharma Company"
        ? "/pharma-dashboard"
        : "/patient-portal";
    return (
      <section className="min-h-[calc(100vh-4.75rem)] flex items-center justify-center bg-[#F6F3EC] py-10 px-4">
        <div className="w-full max-w-md rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-7 sm:p-8 shadow-sm text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#FBF0EF] text-[#A64B44]">
            <Lock className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
          </div>
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-[#A64B44]">Restricted Area</p>
          <h1 className="mt-1 font-serif text-xl font-medium text-[#242522]">Administrators Only</h1>
          <p className="mt-2 text-xs text-[#6F7068] leading-relaxed">
            This console is restricted to authorized Shaktipeeth administrators. Your current role ({user.role}) does not have access.
          </p>
          <Link
            to={returnHref}
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-[#242522] px-5 py-2.5 text-xs font-medium text-[#FCFAF6] transition-colors hover:bg-[#333530]"
          >
            <span>Return to Your Portal</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>
    );
  }

  if (user?.role !== "Admin") {
    return (
      <section className="relative min-h-[calc(100vh-4.75rem)] flex items-center justify-center py-10 px-4 bg-[#F6F3EC]">
        <div className="w-full max-w-md">
          <form
            onSubmit={loginForm.handleSubmit(onAdminLogin)}
            className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-6 sm:p-8 shadow-sm"
            noValidate
          >
            <div className="flex flex-col items-center gap-2.5 text-center mb-6 border-b border-[#DED8CB]/60 pb-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEEAE0] text-[#52685A]">
                <Lock className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#52685A]">Restricted Access</p>
                <h1 className="mt-1 font-serif text-2xl font-medium tracking-tight text-[#242522]">
                  Consortium Administration
                </h1>
                <p className="mt-1 text-xs text-[#6F7068]">
                  Authenticated governance, registry oversight, and credential review
                </p>
              </div>
            </div>

            <div className="grid gap-4">
              <div>
                <label className={adminLabelClass}>
                  Administrator Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6F7068]/70" aria-hidden="true" />
                  <input
                    className={`${adminInputClass} pl-10`}
                    type="email"
                    placeholder="admin@shaktipeeth.com"
                    {...loginForm.register("email")}
                  />
                </div>
                {loginForm.formState.errors.email && (
                  <p className={adminErrorClass}>{loginForm.formState.errors.email.message}</p>
                )}
              </div>

              <div>
                <label className={adminLabelClass}>
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6F7068]/70" aria-hidden="true" />
                  <input
                    className={`${adminInputClass} pl-10 pr-10`}
                    type={showAdminPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter administrator password"
                    {...loginForm.register("otp")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#6F7068] hover:bg-[#EEEAE0] hover:text-[#242522] transition-colors"
                    aria-label={showAdminPassword ? "Hide password" : "Show password"}
                  >
                    {showAdminPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {loginForm.formState.errors.otp && (
                  <p className={adminErrorClass}>{loginForm.formState.errors.otp.message}</p>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#242522] px-5 py-2.5 text-xs font-medium text-[#FCFAF6] hover:bg-[#333530] transition-colors disabled:cursor-wait disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#52685A]/30"
            >
              <span>{loginLoading ? "Verifying Credentials..." : "Authenticate Administrator"}</span>
              {!loginLoading && <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>
          </form>
        </div>
      </section>
    );
  }

  const sidebarGroups = [
    {
      label: "Operations",
      items: [
        { id: "overview", label: "Overview", icon: LayoutDashboard, count: null as number | null },
        { id: "trials", label: "Trials", icon: ClipboardList, count: trials.length },
        { id: "research_drugs", label: "Research Drugs", icon: FlaskConical, count: pendingResearchDrugs.length || null },
        { id: "enrollments", label: "Enrollments", icon: UserCheck, count: pendingEnrollments.length || null },
      ],
    },
    {
      label: "Approvals & People",
      items: [
        { id: "users", label: "Stakeholders", icon: UsersRound, count: adminSummary.verificationRequests.filter((r) => r.status === "Pending" || r.status === "Pending verification").length || null },
        { id: "memberships", label: "Memberships", icon: Building2, count: adminSummary.memberships.length || null },
        { id: "advocates", label: "Advocates", icon: HeartHandshake, count: adminSummary.advocateVerificationRequests.length || null },
      ],
    },
    {
      label: "Publishing",
      items: [
        { id: "content", label: "News & Events", icon: Newspaper, count: cmsNews.length + cmsEvents.length || null },
      ],
    },
  ];

  const activeTabLabel = TABS.find((t) => t.id === activeTab)?.label ?? "Overview";

  return (
    <div className="min-h-[calc(100vh-4.5rem)] bg-[#F6F3EC] flex flex-col lg:flex-row">
      {/* Mobile / Tablet Compact Tab Bar */}
      <div className="lg:hidden sticky top-[4.5rem] z-30 border-b border-[#DED8CB] bg-[#FCFAF6]/95 backdrop-blur-sm px-4 py-2.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#52685A]">Admin Console</p>
          <p className="text-xs font-semibold text-[#242522] truncate">{activeTabLabel}</p>
        </div>
        <button
          type="button"
          onClick={() => setMobileNavOpen((prev) => !prev)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3 py-1.5 text-xs font-medium text-[#242522] hover:bg-[#EEEAE0]"
          aria-expanded={mobileNavOpen}
        >
          {mobileNavOpen ? <X className="h-3.5 w-3.5" /> : <Menu className="h-3.5 w-3.5" />}
          <span>{mobileNavOpen ? "Close" : "Menu"}</span>
        </button>
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileNavOpen && (
        <div className="lg:hidden border-b border-[#DED8CB] bg-[#FCFAF6] px-4 py-3 space-y-3 shadow-sm">
          {sidebarGroups.map((group) => (
            <div key={group.label}>
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#8C9087] px-2 mb-1">
                {group.label}
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {group.items.map(({ id, label, icon: Icon, count }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setActiveTab(id);
                      setMobileNavOpen(false);
                    }}
                    className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                      activeTab === id
                        ? "bg-[#242522] text-[#FCFAF6]"
                        : "bg-[#FAF8F5] text-[#55564F] hover:bg-[#EEEAE0] hover:text-[#242522]"
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{label}</span>
                    </span>
                    {count !== null && (
                      <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${activeTab === id ? "bg-white/20 text-white" : "bg-[#EEEAE0] text-[#52685A]"}`}>
                        {count}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Desktop Left Sidebar — zero horizontal scrolling */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-r border-[#DED8CB] bg-[#FCFAF6] sticky top-[4.5rem] h-[calc(100vh-4.5rem)] portal-scroll overflow-y-auto px-4 py-6">
        <div className="px-2 pb-4 mb-4 border-b border-[#DED8CB]/60">
          <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#52685A]">
            Consortium Admin
          </p>
          <p className="mt-0.5 text-xs font-medium text-[#242522] truncate">{user?.email}</p>
        </div>

        <nav className="space-y-5 flex-1" aria-label="Admin navigation">
          {sidebarGroups.map((group) => (
            <div key={group.label}>
              <p className="px-2 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#8C9087]">
                {group.label}
              </p>
              <div className="space-y-1">
                {group.items.map(({ id, label, icon: Icon, count }) => {
                  const isActive = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActiveTab(id)}
                      className={`w-full flex items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                        isActive
                          ? "bg-[#242522] text-[#FCFAF6] shadow-xs"
                          : "text-[#55564F] hover:bg-[#EEEAE0] hover:text-[#242522]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon className={`h-4 w-4 shrink-0 ${isActive ? "text-[#FCFAF6]" : "text-[#52685A]"}`} aria-hidden="true" />
                        <span className="truncate">{label}</span>
                      </span>
                      {count !== null && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            isActive ? "bg-white/20 text-white" : "bg-[#EEEAE0] text-[#52685A]"
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 pb-16 bg-[#F6F3EC]">
        {activeTab === "overview" && (
          <div className="pt-4">
            <section className="bg-transparent py-5">
        <div className="container-page">
          <SectionHeader eyebrow="Admin dashboard" title="Consortium operations overview" />
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              ["Trials", trials.length],
              ["Registered Patients", dashboardCounts.patients],
              ["Membership Requests", dashboardCounts.memberships],
              ["Pending Applications", dashboardCounts.applications],
              ["Trial Proposals", dashboardCounts.proposals],
            ].map(([label, value]) => (
              <div key={label} className="contrast-panel rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-5 shadow-xs transition-all hover:border-[#52685A]/40">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6F7068]">{label}</p>
                <p className="mt-2 font-serif text-3xl font-medium text-[#242522]">{value}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(stakeholderKpis.length
              ? stakeholderKpis
              : [
                  { label: "Active site feasibilities", value: 31 },
                  { label: "Recruitment pipelines", value: 18 },
                  { label: "Consortium partners", value: 64 },
                  { label: "Pending reviews", value: 9 },
                ]
            ).map(({ label, value }) => (
              <div key={label} className="contrast-panel rounded-2xl border border-[#C8D6CC] bg-[#EAEFEA]/60 p-5 shadow-xs">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#52685A]">{label}</p>
                <p className="mt-2 font-serif text-3xl font-medium text-[#242522]">{value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
            <section className="bg-mist py-8 contrast-surface">
        <div className="container-page">
          <SectionHeader eyebrow="Analytics" title="Trial and registration trends" />
          <div className="mt-6 grid gap-5 xl:grid-cols-3">
            {/* Trials by Area */}
            <div className="contrast-panel rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-5 shadow-xs flex flex-col">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-[#242522]">
                <BarChart3 className="h-4 w-4 text-[#00A7A0]" aria-hidden="true" />
                Trials by area
              </h3>
              <div className="mt-4 h-64 flex items-center justify-center">
                {trialAreaData.length === 0 ? (
                  <p className="text-xs text-[#6F7068] text-center px-4">No trials added yet. Add a trial to see distribution by therapeutic area.</p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={trialAreaData} margin={{ top: 10, right: 12, left: 0, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5EEF4" vertical={false} />
                      <XAxis dataKey="area" tick={{ fontSize: 11, fill: "#5B7083" }} axisLine={false} tickLine={false} />
                      <YAxis width={28} allowDecimals={false} tick={{ fontSize: 11, fill: "#5B7083" }} axisLine={false} tickLine={false} />
                      <Tooltip
                        cursor={{ fill: "rgba(0, 167, 160, 0.08)", radius: 6 }}
                        contentStyle={{
                          backgroundColor: "#FFFFFF",
                          border: "1px solid #D7E3EC",
                          borderRadius: "10px",
                          fontSize: "12px",
                          color: "#0B2E59",
                          boxShadow: "0 10px 25px -10px rgba(11, 46, 89, 0.18)",
                        }}
                      />
                      <Bar dataKey="trials" name="Trials" fill="#00A7A0" radius={[6, 6, 0, 0]} maxBarSize={42} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Registrations over Time */}
            <div className="contrast-panel rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-5 shadow-xs flex flex-col">
              <h3 className="text-sm font-semibold text-[#242522]">Registrations over time</h3>
              <div className="mt-4 h-64 flex items-center justify-center">
                {registrationTrendData.length === 0 ? (
                  <p className="text-xs text-[#6F7068] text-center px-4">No patient registrations recorded yet.</p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={registrationTrendData} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5EEF4" vertical={false} />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#5B7083" }} axisLine={false} tickLine={false} />
                      <YAxis width={28} allowDecimals={false} tick={{ fontSize: 11, fill: "#5B7083" }} axisLine={false} tickLine={false} />
                      <Tooltip
                        cursor={{ stroke: "#00A7A0", strokeDasharray: "4 4" }}
                        contentStyle={{
                          backgroundColor: "#FFFFFF",
                          border: "1px solid #D7E3EC",
                          borderRadius: "10px",
                          fontSize: "12px",
                          color: "#0B2E59",
                          boxShadow: "0 10px 25px -10px rgba(11, 46, 89, 0.18)",
                        }}
                      />
                      <Line type="monotone" dataKey="patients" name="Patients" stroke="#0B2E59" strokeWidth={2.5} dot={{ r: 4, fill: "#00A7A0", stroke: "#FFFFFF", strokeWidth: 2 }} activeDot={{ r: 6, fill: "#0B2E59" }} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Applications per Trial */}
            <div className="contrast-panel rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-5 shadow-xs flex flex-col">
              <h3 className="text-sm font-semibold text-[#242522]">Applications per trial</h3>
              <div className="mt-4 h-64 flex flex-col items-center justify-center">
                {applicationChartData.length === 0 ? (
                  <p className="text-xs text-[#6F7068] text-center px-4">No trial applications submitted yet.</p>
                ) : (
                  <>
                    <div className="relative h-48 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={applicationChartData} dataKey="value" nameKey="name" innerRadius={52} outerRadius={80} paddingAngle={2}>
                            {applicationChartData.map((entry, index) => (
                              <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "#FFFFFF",
                              border: "1px solid #D7E3EC",
                              borderRadius: "10px",
                              fontSize: "12px",
                              color: "#0B2E59",
                              boxShadow: "0 10px 25px -10px rgba(11, 46, 89, 0.18)",
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                        <span className="font-serif text-2xl font-medium text-[#242522]">
                          {applicationChartData.reduce((sum, d) => sum + d.value, 0)}
                        </span>
                        <span className="text-[10px] font-medium uppercase tracking-wider text-[#6F7068]">Total</span>
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 max-h-12 overflow-y-auto portal-scroll">
                      {applicationChartData.map((entry, index) => (
                        <span key={entry.name} className="inline-flex items-center gap-1.5 text-[11px] text-[#55564F]">
                          <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: chartColors[index % chartColors.length] }} />
                          <span className="truncate max-w-[140px]">{entry.name}</span>
                          <span className="font-semibold text-[#242522]">({entry.value})</span>
                        </span>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
          </div>
        )}

        {activeTab === "trials" && (() => {
          const activeTrialForm = editingTrial ? editTrialForm : trialForm;
          const trialErrors = activeTrialForm.formState.errors;
          const currentArea = activeTrialForm.watch("area") || "";
          const currentState = activeTrialForm.watch("state") || "";
          const currentPhase = activeTrialForm.watch("phase") || "Phase II";
          const currentStatus = activeTrialForm.watch("status") || "Recruiting";
          const currentSponsorType = activeTrialForm.watch("sponsorType") || "Academic";
          const currentDesc = activeTrialForm.watch("description") || "";
          const filteredTrials = trials.filter((t) => trialAreaFilter === "All" || t.area === trialAreaFilter);
          const areaFilterOptions = ["All Therapeutic Areas", ...CANCER_TYPES];
          const areaFilterValue = trialAreaFilter === "All" ? "All Therapeutic Areas" : trialAreaFilter;
          const therapeuticOptions =
            currentArea && !CANCER_TYPES.includes(currentArea as any)
              ? [currentArea, ...CANCER_TYPES]
              : CANCER_TYPES;
          const stateOptions =
            currentState && !indianStates.includes(currentState)
              ? [currentState, ...indianStates]
              : indianStates;

          return (
            <div className="animate-in fade-in duration-300 container-page px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <SectionHeader
                  eyebrow="Trial Registry"
                  title="Manage & Add Clinical Trials"
                  description="Review active protocols, filter by therapeutic area, or publish a new trial listing."
                />
                <div className="inline-flex shrink-0 items-center rounded-xl border border-[#DED8CB] bg-[#FCFAF6] p-1 shadow-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setTrialsView("registry");
                      setEditingTrial(null);
                    }}
                    className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                      trialsView === "registry"
                        ? "bg-[#242522] text-[#FCFAF6] shadow-xs"
                        : "text-[#55564F] hover:text-[#242522]"
                    }`}
                  >
                    <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Registry ({trials.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTrial(null);
                      setTrialsView("form");
                    }}
                    className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                      trialsView === "form"
                        ? "bg-[#242522] text-[#FCFAF6] shadow-xs"
                        : "text-[#55564F] hover:text-[#242522]"
                    }`}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{editingTrial ? "Edit Trial" : "Add Trial"}</span>
                  </button>
                </div>
              </div>

              {trialsView === "registry" ? (
                <>
                  <div className="contrast-panel rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-5 sm:p-6 shadow-xs">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-4 mb-5 border-b border-[#DED8CB]/60">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span className="shrink-0 text-xs font-semibold text-[#242522]">Therapeutic area:</span>
                        <div className="w-full max-w-xs">
                          <SearchableSelect
                            options={areaFilterOptions}
                            value={areaFilterValue}
                            onChange={(val) => setTrialAreaFilter(val === "All Therapeutic Areas" ? "All" : val)}
                            placeholder="All Therapeutic Areas"
                            ariaLabel="Filter trials by therapeutic area"
                          />
                        </div>
                      </div>
                      <p className="shrink-0 whitespace-nowrap text-xs font-medium text-[#6F7068]">
                        Showing {filteredTrials.length} of {trials.length} trials
                      </p>
                    </div>

                    <div className="grid gap-3.5">
                      {filteredTrials.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-[#DED8CB] bg-[#FAF8F5] py-12 px-6 text-center">
                          <ClipboardList className="mx-auto h-8 w-8 text-[#8C9087] stroke-[1.5]" aria-hidden="true" />
                          <p className="mt-3 text-sm font-semibold text-[#242522]">No trials found</p>
                          <p className="mt-1 text-xs text-[#6F7068]">
                            {trialAreaFilter === "All"
                              ? "Publish your first clinical trial protocol to populate the registry."
                              : "No trials match the selected therapeutic area."}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTrial(null);
                              setTrialsView("form");
                            }}
                            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#242522] px-4 py-2 text-xs font-semibold text-[#FCFAF6] hover:bg-[#333530] transition-colors"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            Add New Trial
                          </button>
                        </div>
                      ) : (
                        filteredTrials.map((trial) => (
                          <article key={trial.id} className="rounded-xl border border-[#DED8CB]/80 bg-[#FAF8F5] p-4 sm:p-5 transition-colors hover:border-[#52685A]/40">
                            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2 mb-1">
                                  <span className="rounded-full bg-[#EEEAE0] px-2.5 py-0.5 text-[10px] font-semibold text-[#52685A]">
                                    {trial.phase}
                                  </span>
                                  <span className="rounded-full border border-[#DED8CB] bg-[#FCFAF6] px-2.5 py-0.5 text-[10px] font-medium text-[#55564F]">
                                    {trial.area}
                                  </span>
                                </div>
                                <h3 className="font-serif text-base font-medium text-[#242522]">{trial.title}</h3>
                                <p className="mt-1 text-xs text-[#6F7068]">
                                  {trial.location}, {trial.state} · Sponsor: {trial.sponsor}
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <div className="w-36">
                                  <SearchableSelect
                                    options={["Recruiting", "Active", "Completed"]}
                                    value={trial.status}
                                    onChange={(val) => updateTrialStatus(trial.id, val as TrialStatus)}
                                    searchable={false}
                                    ariaLabel={`Update status for ${trial.title}`}
                                  />
                                </div>
                                <button
                                  type="button"
                                  onClick={() => beginEditTrial(trial)}
                                  className="focus-ring inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#DED8CB] bg-[#FCFAF6] text-[#242522] hover:border-[#52685A] hover:bg-[#EEEAE0] transition-colors"
                                  aria-label={`Edit ${trial.title}`}
                                  title="Edit trial"
                                >
                                  <Edit3 className="h-4 w-4" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteTrial(trial.id)}
                                  className="focus-ring inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#F2D6D3] bg-[#FBF0EF] text-[#A64B44] hover:bg-[#F7E0DE] transition-colors"
                                  aria-label={`Delete ${trial.title}`}
                                  title="Delete trial"
                                >
                                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                                </button>
                              </div>
                            </div>
                          </article>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="contrast-panel rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-5 sm:p-6 shadow-xs">
                    <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-[#DED8CB]/60">
                      <h3 className="font-serif text-lg font-medium text-[#242522]">Stakeholder Trial Proposals</h3>
                      <span className="rounded-full bg-[#EEEAE0] px-2.5 py-0.5 text-[11px] font-semibold text-[#52685A]">
                        {adminSummary.stakeholderProposals.length + adminSummary.trialApprovals.length}
                      </span>
                    </div>
                    <div className="grid gap-3.5">
                      {adminSummary.stakeholderProposals.map((proposal) => (
                        <article key={proposal.id} className="rounded-xl border border-[#DED8CB]/80 bg-[#FAF8F5] p-4">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-[#242522]">{proposal.trialTitle}</p>
                              <p className="text-xs text-[#6F7068] mt-0.5">
                                {proposal.organization} · {proposal.email}
                              </p>
                            </div>
                            <span className="rounded-full bg-[#EAEFEA] px-2.5 py-0.5 text-[11px] font-semibold text-[#52685A]">
                              {proposal.status}
                            </span>
                          </div>
                        </article>
                      ))}
                      {adminSummary.trialApprovals.map((proposal) => (
                        <article key={proposal.id} className="rounded-xl border border-[#DED8CB]/80 bg-[#FAF8F5] p-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <p className="text-sm font-semibold text-[#242522]">{proposal.title}</p>
                            <p className="text-xs text-[#6F7068] mt-0.5">
                              Pharma Company · {proposal.pharmaEmail}
                            </p>
                            <span className="mt-2 inline-flex rounded-full bg-[#EAEFEA] px-2.5 py-0.5 text-[11px] font-semibold text-[#52685A]">
                              {proposal.status}
                            </span>
                            {proposal.needsCroRecruitment && (
                              <p className="mt-2.5 rounded-lg border border-[#E5D2BA] bg-[#F7EFE3]/70 px-3 py-2 text-xs font-medium text-[#8C6A3C]">
                                CRO recruitment requested: {proposal.targetInvestigatorSpecialty || "Open specialty"} · target {proposal.targetInvestigatorCount || "not specified"}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await rejectTrial(proposal.id);
                                  showToast("Trial proposal rejected.", "success");
                                  refreshAdminSummary();
                                  await refreshTrials();
                                } catch {
                                  showToast("Failed to reject trial.", "error");
                                }
                              }}
                              className="rounded-lg border border-[#F2D6D3] bg-[#FBF0EF] px-3.5 py-1.5 text-xs font-semibold text-[#A64B44] hover:bg-[#F7E0DE] transition-colors"
                            >
                              Reject
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await approveTrial(proposal.id);
                                  showToast("Trial approved and added to global registry.", "success");
                                  refreshAdminSummary();
                                  await refreshTrials();
                                } catch {
                                  showToast("Failed to approve trial.", "error");
                                }
                              }}
                              className="rounded-lg bg-[#00A7A0] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0B2E59] transition-colors"
                            >
                              Approve Trial
                            </button>
                          </div>
                        </article>
                      ))}
                      {adminSummary.stakeholderProposals.length === 0 && adminSummary.trialApprovals.length === 0 && (
                        <div className="rounded-xl border border-dashed border-[#DED8CB] bg-[#FAF8F5] py-8 px-4 text-center">
                          <FileText className="mx-auto h-6 w-6 text-[#8C9087]" aria-hidden="true" />
                          <p className="mt-2 text-xs text-[#6F7068]">No stakeholder trial proposals found.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <form
                  onSubmit={editingTrial ? editTrialForm.handleSubmit(onEditTrial) : trialForm.handleSubmit(onAddTrial)}
                  className="max-w-4xl rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] shadow-xs overflow-hidden"
                  noValidate
                >
                  {/* Form Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#DED8CB]/60 bg-[#FAF8F5]/70 px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAEFEA] text-[#008F8A]">
                        {editingTrial ? <Edit3 className="h-5 w-5" aria-hidden="true" /> : <FilePlus2 className="h-5 w-5" aria-hidden="true" />}
                      </div>
                      <div>
                        <h2 className="font-serif text-lg font-medium text-[#242522]">
                          {editingTrial ? "Edit Clinical Trial" : "Publish New Clinical Trial"}
                        </h2>
                        <p className="text-xs text-[#6F7068]">
                          {editingTrial
                            ? `Updating: ${editingTrial.title}`
                            : "Complete the structured protocol details below to list on the consortium registry."}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTrial(null);
                        setTrialsView("registry");
                      }}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#DED8CB] bg-[#FCFAF6] px-3 py-1.5 text-xs font-semibold text-[#55564F] hover:bg-[#EEEAE0] hover:text-[#242522] transition-colors"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Back to Registry
                    </button>
                  </div>

                  <div className="p-6 sm:p-8 space-y-8">
                    {/* Section 01: Protocol Details */}
                    <div>
                      <div className="flex items-center gap-2.5 pb-3 mb-5 border-b border-[#DED8CB]/60">
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#EEEAE0] text-[10px] font-bold text-[#52685A]">01</span>
                        <h3 className="text-sm font-semibold text-[#242522]">Protocol Details</h3>
                      </div>

                      <div className="space-y-5">
                        <div>
                          <label className={adminLabelClass}>
                            Trial Title <span className="text-[#A64B44]">*</span>
                          </label>
                          <input
                            className={adminInputClass}
                            placeholder="e.g. Phase II Study of Targeted Immunotherapy in Stage III NSCLC"
                            {...activeTrialForm.register("title")}
                          />
                          {trialErrors.title && <p className={adminErrorClass}>{trialErrors.title.message}</p>}
                        </div>

                        <div className="grid gap-5 md:grid-cols-2">
                          <div>
                            <label className={adminLabelClass}>
                              Therapeutic Area <span className="text-[#A64B44]">*</span>
                            </label>
                            <SearchableSelect
                              options={therapeuticOptions}
                              value={currentArea}
                              onChange={(val) => activeTrialForm.setValue("area", val, { shouldValidate: true, shouldDirty: true })}
                              placeholder="Select cancer type or therapeutic area"
                              ariaLabel="Therapeutic area"
                            />
                            {trialErrors.area && <p className={adminErrorClass}>{trialErrors.area.message}</p>}
                          </div>

                          <div>
                            <span className={adminLabelClass}>
                              Clinical Phase <span className="text-[#A64B44]">*</span>
                            </span>
                            <div className="grid grid-cols-4 gap-1.5 rounded-xl border border-[#DED8CB] bg-[#FAF8F5] p-1">
                              {(["Phase I", "Phase II", "Phase III", "Phase IV"] as const).map((item) => (
                                <button
                                  key={item}
                                  type="button"
                                  onClick={() => activeTrialForm.setValue("phase", item, { shouldValidate: true, shouldDirty: true })}
                                  className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                                    currentPhase === item
                                      ? "bg-[#242522] text-[#FCFAF6] shadow-xs"
                                      : "text-[#55564F] hover:bg-[#EEEAE0] hover:text-[#242522]"
                                  }`}
                                >
                                  {item.replace("Phase ", "Ph ")}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div>
                          <span className={adminLabelClass}>
                            Recruitment Status <span className="text-[#A64B44]">*</span>
                          </span>
                          <div className="inline-flex flex-wrap gap-1.5 rounded-xl border border-[#DED8CB] bg-[#FAF8F5] p-1">
                            {(["Recruiting", "Active", "Completed"] as const).map((item) => (
                              <button
                                key={item}
                                type="button"
                                onClick={() => activeTrialForm.setValue("status", item, { shouldValidate: true, shouldDirty: true })}
                                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
                                  currentStatus === item
                                    ? item === "Recruiting"
                                      ? "bg-[#00A7A0] text-white shadow-xs"
                                      : item === "Active"
                                      ? "bg-[#242522] text-[#FCFAF6] shadow-xs"
                                      : "bg-[#5B7083] text-white shadow-xs"
                                    : "text-[#55564F] hover:bg-[#EEEAE0] hover:text-[#242522]"
                                }`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    currentStatus === item
                                      ? "bg-white"
                                      : item === "Recruiting"
                                      ? "bg-[#00A7A0]"
                                      : item === "Active"
                                      ? "bg-[#242522]"
                                      : "bg-[#8C9087]"
                                  }`}
                                />
                                {item}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Section 02: Location & Sponsor */}
                    <div>
                      <div className="flex items-center gap-2.5 pb-3 mb-5 border-b border-[#DED8CB]/60">
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#EEEAE0] text-[10px] font-bold text-[#52685A]">02</span>
                        <h3 className="text-sm font-semibold text-[#242522]">Location, Sponsor &amp; Investigators</h3>
                      </div>

                      <div className="grid gap-5 md:grid-cols-2">
                        <div>
                          <label className={adminLabelClass}>
                            Primary City <span className="text-[#A64B44]">*</span>
                          </label>
                          <input
                            className={adminInputClass}
                            placeholder="e.g. Mumbai"
                            {...activeTrialForm.register("location")}
                          />
                          {trialErrors.location && <p className={adminErrorClass}>{trialErrors.location.message}</p>}
                        </div>

                        <div>
                          <label className={adminLabelClass}>
                            State / Union Territory <span className="text-[#A64B44]">*</span>
                          </label>
                          <SearchableSelect
                            options={stateOptions}
                            value={currentState}
                            onChange={(val) => activeTrialForm.setValue("state", val, { shouldValidate: true, shouldDirty: true })}
                            placeholder="Select state or UT"
                            ariaLabel="State"
                          />
                          {trialErrors.state && <p className={adminErrorClass}>{trialErrors.state.message}</p>}
                        </div>

                        <div>
                          <label className={adminLabelClass}>
                            Lead Sponsor <span className="text-[#A64B44]">*</span>
                          </label>
                          <input
                            className={adminInputClass}
                            placeholder="e.g. Tata Memorial Centre"
                            {...activeTrialForm.register("sponsor")}
                          />
                          {trialErrors.sponsor && <p className={adminErrorClass}>{trialErrors.sponsor.message}</p>}
                        </div>

                        <div>
                          <label className={adminLabelClass}>
                            Sponsor Type <span className="text-[#A64B44]">*</span>
                          </label>
                          <SearchableSelect
                            options={["Academic", "Pharma/Biotech", "Government", "CRO"]}
                            value={currentSponsorType}
                            onChange={(val) =>
                              activeTrialForm.setValue("sponsorType", val as SponsorType, { shouldValidate: true, shouldDirty: true })
                            }
                            searchable={false}
                            ariaLabel="Sponsor type"
                          />
                        </div>

                        <div>
                          <label className={adminLabelClass}>
                            Principal Investigator <span className="text-[#A64B44]">*</span>
                          </label>
                          <input
                            className={adminInputClass}
                            placeholder="e.g. Dr. Rajesh Deshmukh"
                            {...activeTrialForm.register("principalInvestigator")}
                          />
                          {trialErrors.principalInvestigator && (
                            <p className={adminErrorClass}>{trialErrors.principalInvestigator.message}</p>
                          )}
                        </div>

                        <div>
                          <label className={adminLabelClass}>
                            Participating Sites <span className="text-[#A64B44]">*</span>
                          </label>
                          <input
                            className={adminInputClass}
                            placeholder="Hospital A, Hospital B"
                            {...activeTrialForm.register("sites")}
                          />
                          <p className="mt-1 text-[11px] text-[#6F7068]">Separate multiple hospital sites with commas.</p>
                          {trialErrors.sites && <p className={adminErrorClass}>{trialErrors.sites.message}</p>}
                        </div>
                      </div>
                    </div>

                    {/* Section 03: Protocol Summary */}
                    <div>
                      <div className="flex items-center gap-2.5 pb-3 mb-5 border-b border-[#DED8CB]/60">
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#EEEAE0] text-[10px] font-bold text-[#52685A]">03</span>
                        <h3 className="text-sm font-semibold text-[#242522]">Protocol Summary</h3>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-xs font-semibold text-[#242522]">
                            Brief Description <span className="text-[#A64B44]">*</span>
                          </label>
                          <span className="text-[11px] text-[#6F7068]">{currentDesc.length} characters</span>
                        </div>
                        <textarea
                          rows={4}
                          className={`${adminInputClass} resize-y min-h-[112px]`}
                          placeholder="Summarize the study objective, target patient population, and key endpoints..."
                          {...activeTrialForm.register("description")}
                        />
                        {trialErrors.description && <p className={adminErrorClass}>{trialErrors.description.message}</p>}
                      </div>
                    </div>
                  </div>

                  {/* Form Action Footer */}
                  <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 border-t border-[#DED8CB]/60 bg-[#FAF8F5]/70 px-6 py-4">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTrial(null);
                        setTrialsView("registry");
                      }}
                      className="focus-ring rounded-xl border border-[#DED8CB] bg-[#FCFAF6] px-4 py-2.5 text-xs font-semibold text-[#242522] hover:bg-[#EEEAE0] transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={trialLoading}
                      className="focus-ring inline-flex items-center justify-center gap-2 rounded-xl bg-[#00A7A0] px-6 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0B2E59] disabled:cursor-wait disabled:opacity-60"
                    >
                      <Save className="h-4 w-4" aria-hidden="true" />
                      {trialLoading ? "Saving..." : editingTrial ? "Save Trial Changes" : "Publish Trial"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          );
        })()}

        {activeTab === "research_drugs" && (
          <div className="animate-in fade-in duration-300 container-page px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
            <SectionHeader
              eyebrow="Sponsor Pipeline"
              title="Drugs for Research"
              description="Review drugs proposed by Pharma companies for CRO collaboration."
            />
            <div className="mt-6 space-y-5">
              {pendingResearchDrugs.map((drug) => (
                <div key={drug.id} className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-6 shadow-xs">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex-1">
                      <p className="text-sm font-bold uppercase tracking-wide text-teal">{drug.company_name}</p>
                      <h4 className="font-bold text-navy text-lg">{drug.drug_name}</h4>
                      <p className="text-sm text-slate-500">
                        {drug.therapeutic_area}
                        {drug.target_indication && ` • ${drug.target_indication}`}
                      </p>
                      <div className="mt-3 grid gap-x-4 gap-y-1 sm:grid-cols-2 text-sm text-slate-600">
                        <p><strong>Phase:</strong> {drug.phase}</p>
                        <p><strong>MoA:</strong> {drug.mechanism_of_action || "N/A"}</p>
                        <p className="col-span-2"><strong>Description:</strong> {drug.description}</p>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-row gap-3 lg:mt-0 lg:flex-col items-center justify-center">
                      <button
                        className="flex w-full min-w-[120px] items-center justify-center gap-2 rounded-lg bg-teal px-4 py-2 text-sm font-bold text-white shadow hover:bg-teal/90"
                        onClick={() => handleApproveResearchDrug(drug.id, "Approved for Research")}
                      >
                        <CheckCircle2 className="h-4 w-4" /> Approve
                      </button>
                      <button
                        className="flex w-full min-w-[120px] items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-bold text-red-700 hover:bg-red-100"
                        onClick={() => handleApproveResearchDrug(drug.id, "Rejected")}
                      >
                        <X className="h-4 w-4" /> Reject
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {pendingResearchDrugs.length === 0 && (
                <div className="rounded-xl border border-dashed border-slate-300 p-12 text-center">
                  <FlaskConical className="mx-auto h-12 w-12 text-slate-300" />
                  <h3 className="mt-4 text-lg font-bold text-navy">No Pending Proposals</h3>
                  <p className="mt-2 text-slate-500">All research drugs have been reviewed.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "users" && (
          <div className="animate-in fade-in duration-300 container-page px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <SectionHeader
                eyebrow="Credential Queue"
                title="Stakeholder Approvals"
                description="Review verification requests, approved partners, CRO assignments, and recent platform activity."
              />
              <button
                type="button"
                onClick={refreshAdminSummary}
                disabled={adminDataLoading}
                className="focus-ring inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#DED8CB] bg-[#FCFAF6] px-4 py-2 text-xs font-semibold text-[#242522] shadow-xs transition-colors hover:bg-[#EEEAE0] disabled:cursor-wait disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${adminDataLoading ? "animate-spin" : ""}`} aria-hidden="true" />
                <span>{adminDataLoading ? "Refreshing..." : "Refresh"}</span>
              </button>
            </div>

            {/* Verification Queue */}
            <div className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-5 sm:p-6 shadow-xs">
              <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-[#DED8CB]/60">
                <h3 className="font-serif text-lg font-medium text-[#242522]">Verification Queue</h3>
                <span className="rounded-full bg-[#EEEAE0] px-2.5 py-0.5 text-[11px] font-semibold text-[#52685A]">
                  {pendingVerifications.length} pending
                </span>
              </div>
              {pendingVerifications.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#DED8CB] bg-[#FAF8F5] py-8 px-4 text-center">
                  <UsersRound className="mx-auto h-7 w-7 text-[#8C9087]" aria-hidden="true" />
                  <p className="mt-2.5 text-sm font-semibold text-[#242522]">No pending verification requests</p>
                  <p className="mt-1 text-xs text-[#6F7068]">New doctor, pharma, and CRO requests will appear here for review.</p>
                </div>
              ) : (
                <div className="space-y-4">{pendingVerifications.map(renderVerificationCard)}</div>
              )}
            </div>

            {/* Approved Stakeholders */}
            <div className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-5 sm:p-6 shadow-xs">
              <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-[#DED8CB]/60">
                <h3 className="font-serif text-lg font-medium text-[#242522]">Approved Stakeholders</h3>
                <span className="rounded-full bg-[#EAEFEA] px-2.5 py-0.5 text-[11px] font-semibold text-[#52685A]">
                  {approvedVerifications.length} active
                </span>
              </div>
              {approvedVerifications.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#DED8CB] bg-[#FAF8F5] py-8 px-4 text-center">
                  <CheckCircle2 className="mx-auto h-7 w-7 text-[#8C9087]" aria-hidden="true" />
                  <p className="mt-2.5 text-sm font-semibold text-[#242522]">No approved stakeholders yet</p>
                  <p className="mt-1 text-xs text-[#6F7068]">Approved investigators, sponsors, and CROs will be listed here by role.</p>
                </div>
              ) : (
                <div className="space-y-5">
                  {Object.entries(approvedGroups).map(([role, requests]) => (
                    <div key={role}>
                      <h4 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#52685A] mb-2.5">{role}</h4>
                      <div className="space-y-3">{requests.map(renderVerificationCard)}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* CRO Trial Assignments */}
            <div className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-5 sm:p-6 shadow-xs">
              <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-[#DED8CB]/60">
                <h3 className="font-serif text-lg font-medium text-[#242522]">CRO Trial Assignments</h3>
                <span className="rounded-full bg-[#EEEAE0] px-2.5 py-0.5 text-[11px] font-semibold text-[#52685A]">
                  {croAssignments.length}
                </span>
              </div>
              {croAssignments.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#DED8CB] bg-[#FAF8F5] py-7 px-4 text-center">
                  <ClipboardList className="mx-auto h-6 w-6 text-[#8C9087]" aria-hidden="true" />
                  <p className="mt-2 text-sm font-semibold text-[#242522]">No CRO assignments yet</p>
                  <p className="mt-1 text-xs text-[#6F7068]">Active sponsor-to-CRO recruitment assignments will appear here.</p>
                </div>
              ) : (
                <div className="grid gap-3">
                  {croAssignments.map((assignment) => (
                    <article key={assignment.id} className="flex flex-col gap-3 rounded-xl border border-[#DED8CB]/80 bg-[#FAF8F5] p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm font-semibold text-[#242522]">{assignment.trials?.title || assignment.trial_id}</p>
                        <p className="text-xs text-[#6F7068] mt-0.5">
                          {assignment.cro_verifications?.company_name || assignment.cro_verifications?.email || "CRO"} · {assignment.status}
                        </p>
                      </div>
                      {assignment.status === "Active" && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await forceCloseCroAssignment(assignment.id);
                              setCroAssignments((items) => items.map((item) => item.id === assignment.id ? { ...item, status: "Closed" } : item));
                              showToast("CRO assignment force-closed.", "success");
                            } catch {
                              showToast("Could not close CRO assignment.", "error");
                            }
                          }}
                          className="inline-flex shrink-0 items-center justify-center rounded-lg border border-[#F2D6D3] bg-[#FBF0EF] px-3 py-1.5 text-xs font-semibold text-[#A64B44] hover:bg-[#F7E0DE] transition-colors"
                        >
                          Force close
                        </button>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>

            {/* Rejected Applications */}
            {rejectedVerifications.length > 0 && (
              <div className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-5 sm:p-6 shadow-xs">
                <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-[#DED8CB]/60">
                  <h3 className="font-serif text-lg font-medium text-[#242522]">Rejected Applications</h3>
                  <span className="rounded-full bg-[#FBF0EF] px-2.5 py-0.5 text-[11px] font-semibold text-[#A64B44]">
                    {rejectedVerifications.length}
                  </span>
                </div>
                <div className="space-y-3">{rejectedVerifications.map(renderVerificationCard)}</div>
              </div>
            )}

            {/* Recent Patients & Applications */}
            <div className="grid gap-6 xl:grid-cols-2">
              <div className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-5 sm:p-6 shadow-xs">
                <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-[#DED8CB]/60">
                  <h3 className="font-serif text-lg font-medium text-[#242522]">Recent Patients</h3>
                  <span className="rounded-full bg-[#EEEAE0] px-2.5 py-0.5 text-[11px] font-semibold text-[#52685A]">
                    {adminSummary.patients.length}
                  </span>
                </div>
                {adminSummary.patients.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[#DED8CB] bg-[#FAF8F5] py-6 px-4 text-center text-xs text-[#6F7068]">
                    No patient registrations yet.
                  </p>
                ) : (
                  <div className="space-y-2.5 max-h-80 overflow-y-auto portal-scroll pr-1">
                    {adminSummary.patients.map((patient) => {
                      const d = new Date(patient.createdAt);
                      const formattedDate = Number.isNaN(d.getTime())
                        ? patient.createdAt
                        : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
                      return (
                        <div key={patient.id} className="rounded-xl border border-[#DED8CB]/80 bg-[#FAF8F5] px-3.5 py-2.5">
                          <p className="text-xs font-semibold text-[#242522]">{patient.name}</p>
                          <p className="text-[11px] text-[#6F7068] mt-0.5">
                            {patient.email} · {formattedDate}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-5 sm:p-6 shadow-xs">
                <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-[#DED8CB]/60">
                  <h3 className="font-serif text-lg font-medium text-[#242522]">Recent Trial Applications</h3>
                  <span className="rounded-full bg-[#EEEAE0] px-2.5 py-0.5 text-[11px] font-semibold text-[#52685A]">
                    {adminSummary.applications.length}
                  </span>
                </div>
                {adminSummary.applications.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[#DED8CB] bg-[#FAF8F5] py-6 px-4 text-center text-xs text-[#6F7068]">
                    No trial applications yet.
                  </p>
                ) : (
                  <div className="space-y-2.5 max-h-80 overflow-y-auto portal-scroll pr-1">
                    {adminSummary.applications.map((application) => (
                      <div key={application.id} className="flex items-center justify-between gap-3 rounded-xl border border-[#DED8CB]/80 bg-[#FAF8F5] px-3.5 py-2.5">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#242522] truncate">{application.trialTitle}</p>
                          <p className="text-[11px] text-[#6F7068] truncate">{application.email}</p>
                        </div>
                        <span className="shrink-0 rounded-full bg-[#EEEAE0] px-2.5 py-0.5 text-[10px] font-semibold text-[#52685A]">
                          {application.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === "memberships" && (
          <div className="animate-in fade-in duration-300 container-page px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
            <SectionHeader
              eyebrow="Partner Onboarding"
              title="Membership Management"
              description="Review institutional expressions of interest, contact messages, and educational session registrations."
            />

            <div className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-5 sm:p-6 shadow-xs">
              <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-[#DED8CB]/60">
                <h3 className="font-serif text-lg font-medium text-[#242522]">Membership Requests</h3>
                <span className="rounded-full bg-[#EEEAE0] px-2.5 py-0.5 text-[11px] font-semibold text-[#52685A]">
                  {adminSummary.memberships.length} total
                </span>
              </div>
              {adminSummary.memberships.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#DED8CB] bg-[#FAF8F5] py-10 px-4 text-center">
                  <Building2 className="mx-auto h-7 w-7 text-[#8C9087]" aria-hidden="true" />
                  <p className="mt-2.5 text-sm font-semibold text-[#242522]">No membership requests yet</p>
                  <p className="mt-1 text-xs text-[#6F7068]">Institutional membership applications will appear here for review.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {adminSummary.memberships.map(({ id, type, name, email, status }) => (
                    <article key={id || email} className="rounded-xl border border-[#DED8CB]/80 bg-[#FAF8F5] p-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#52685A]">{type}</p>
                          <h4 className="text-sm font-semibold text-[#242522] mt-0.5">{name}</h4>
                          <p className="text-xs text-[#6F7068]">{email}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full border border-[#DED8CB] bg-[#FCFAF6] px-2.5 py-1 text-[11px] font-semibold text-[#55564F]">{status}</span>
                          <button
                            type="button"
                            onClick={() => updateMembership(id, "Approved")}
                            className="focus-ring inline-flex items-center gap-1.5 rounded-lg bg-[#00A7A0] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0B2E59]"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => updateMembership(id, "Needs information")}
                            className="focus-ring rounded-lg border border-[#DED8CB] bg-[#FCFAF6] px-3 py-1.5 text-xs font-semibold text-[#242522] transition-colors hover:bg-[#EEEAE0]"
                          >
                            Request Info
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-5 sm:p-6 shadow-xs">
              <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-[#DED8CB]/60">
                <h3 className="font-serif text-lg font-medium text-[#242522]">Contact &amp; Event Queue</h3>
                <span className="rounded-full bg-[#EEEAE0] px-2.5 py-0.5 text-[11px] font-semibold text-[#52685A]">
                  {adminSummary.messages.length + adminSummary.events.length} items
                </span>
              </div>
              {adminSummary.messages.length === 0 && adminSummary.events.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#DED8CB] bg-[#FAF8F5] py-10 px-4 text-center">
                  <Mail className="mx-auto h-7 w-7 text-[#8C9087]" aria-hidden="true" />
                  <p className="mt-2.5 text-sm font-semibold text-[#242522]">No contact messages or event registrations</p>
                  <p className="mt-1 text-xs text-[#6F7068]">Inquiries submitted via Contact and News &amp; Events will appear here.</p>
                </div>
              ) : (
                <div className="grid gap-2.5">
                  {adminSummary.messages.map((item) => (
                    <div key={`msg-${item.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-[#DED8CB]/80 bg-[#FAF8F5] px-4 py-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#242522] truncate">{item.name}</p>
                        <p className="text-[11px] text-[#6F7068] truncate">{item.email}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-[#EEEAE0] px-2.5 py-0.5 text-[10px] font-semibold text-[#52685A]">
                        {item.queryType || "Inquiry"}
                      </span>
                    </div>
                  ))}
                  {adminSummary.events.map((item) => (
                    <div key={`evt-${item.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-[#DED8CB]/80 bg-[#FAF8F5] px-4 py-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#242522] truncate">{item.name}</p>
                        <p className="text-[11px] text-[#6F7068] truncate">{item.event}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-[#EAEFEA] px-2.5 py-0.5 text-[10px] font-semibold text-[#52685A]">
                        Event
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "advocates" && (
          <div className="animate-in fade-in duration-300 container-page px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
            <SectionHeader
              eyebrow="Patient Support"
              title="Patient Advocate Verifications"
              description="Review and approve credential requests from Patient Advocates and oncology support organizations."
            />

            {adminDataLoading ? (
              <div className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-10 text-center text-xs text-[#6F7068]">
                Loading advocate requests...
              </div>
            ) : adminSummary.advocateVerificationRequests.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#DED8CB] bg-[#FCFAF6] py-14 px-6 text-center">
                <HeartHandshake className="mx-auto h-10 w-10 text-[#8C9087] stroke-[1.5]" aria-hidden="true" />
                <p className="mt-3 text-sm font-semibold text-[#242522]">No advocate verification requests</p>
                <p className="mt-1 text-xs text-[#6F7068]">Submitted patient advocate dossiers will appear here for review.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {adminSummary.advocateVerificationRequests.map((req) => (
                  <article key={req.id} className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-5 sm:p-6 shadow-xs">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#52685A]">Patient Advocate</p>
                        <h4 className="font-serif text-lg font-medium text-[#242522] mt-0.5">{req.advocateName}</h4>
                        <p className="text-xs font-medium text-[#55564F]">{req.organization}</p>
                        {req.orgAffiliation && <p className="text-[11px] text-[#6F7068] mt-0.5">Affiliation: {req.orgAffiliation}</p>}
                        <div className="mt-3 grid gap-x-6 gap-y-1.5 sm:grid-cols-2 text-xs text-[#55564F]">
                          <p><span className="font-semibold text-[#242522]">Email:</span> {req.email}</p>
                          <p><span className="font-semibold text-[#242522]">Phone:</span> {req.phone}</p>
                          <p><span className="font-semibold text-[#242522]">Location:</span> {req.city}, {req.state}</p>
                          <p><span className="font-semibold text-[#242522]">Specialization:</span> {req.specialization || "—"}</p>
                          <p className="sm:col-span-2"><span className="font-semibold text-[#242522]">Certification ID:</span> <code className="rounded bg-[#EEEAE0] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#242522]">{req.certificationId}</code></p>
                        </div>
                        {req.rejectionReason && (
                          <div className="mt-3 rounded-lg border-l-2 border-[#A64B44] bg-[#FBF0EF] px-3 py-2 text-xs text-[#A64B44]">
                            <span className="font-semibold">Rejection Reason:</span> {req.rejectionReason}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col items-start lg:items-end gap-3 lg:shrink-0">
                        <span className="inline-block rounded-full bg-[#B88648]/15 px-3 py-1 text-[11px] font-semibold text-[#8C6A3C]">{req.status}</span>
                        {req.status !== "Approved" && req.status !== "Rejected" && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => updateAdvocateRequest(req.id, "Rejected")}
                              className="focus-ring rounded-lg border border-[#F2D6D3] bg-[#FBF0EF] px-3.5 py-1.5 text-xs font-semibold text-[#A64B44] hover:bg-[#F7E0DE] transition-colors"
                            >
                              Reject
                            </button>
                            <button
                              type="button"
                              onClick={() => updateAdvocateRequest(req.id, "Approved")}
                              className="focus-ring rounded-lg bg-[#00A7A0] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0B2E59] transition-colors"
                            >
                              Approve
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "enrollments" && (
          <div className="animate-in fade-in duration-300 container-page px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-8">
            <div>
              <SectionHeader
                eyebrow="Clinical Review"
                title="Clinical Suitability Review"
                description="Review patient medical data, doctor verification, and trial fit. Approved cases are forwarded to Pharma for formal acceptance."
              />

              <div className="mt-6 grid gap-5">
                {pendingEnrollments.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#DED8CB] bg-[#FCFAF6] py-12 px-6 text-center">
                    <UserCheck className="mx-auto h-9 w-9 text-[#8C9087] stroke-[1.5]" aria-hidden="true" />
                    <p className="mt-3 text-sm font-semibold text-[#242522]">No pending patient applications</p>
                    <p className="mt-1 text-xs text-[#6F7068]">Submitted trial applications awaiting clinical review will appear here.</p>
                  </div>
                ) : (
                  pendingEnrollments.map((app) => {
                    const canForward = ["Approved", "Accepted"].includes(app.doctorConnectionStatus) && app.doctorVerificationStatus === "Approved";
                    return (
                      <div key={app.id} className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-5 sm:p-6 shadow-xs">
                        <div className="flex flex-col lg:flex-row gap-6 justify-between lg:items-start">
                          <div className="flex-1 min-w-0">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#52685A]">
                              Trial: <span className="text-[#242522] normal-case tracking-normal font-semibold">{app.trialTitle}</span>
                            </p>
                            <h3 className="mt-1 font-serif text-xl font-medium text-[#242522]">{app.patientName}</h3>

                            <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-3 bg-[#FAF8F5] p-4 rounded-xl border border-[#DED8CB]/70 text-xs">
                              <div><span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6F7068] mb-0.5">Age</span><span className="font-medium text-[#242522]">{app.age || "—"}</span></div>
                              <div><span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6F7068] mb-0.5">Gender</span><span className="font-medium text-[#242522]">{app.gender || "—"}</span></div>
                              <div><span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6F7068] mb-0.5">Cancer Type</span><span className="font-medium text-[#242522]">{app.cancerType || "—"}</span></div>
                              <div><span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6F7068] mb-0.5">Stage</span><span className="font-medium text-[#242522]">{app.cancerStage || "—"}</span></div>
                              <div className="col-span-2"><span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6F7068] mb-0.5">Biomarkers</span><span className="font-medium text-[#242522]">{app.biomarkers || "None"}</span></div>
                              <div className="col-span-2"><span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6F7068] mb-0.5">ECOG Status</span><span className="font-medium text-[#242522]">{app.performanceStatus || "—"}</span></div>
                              <div className="col-span-2"><span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6F7068] mb-0.5">Prior Treatments</span><span className="font-medium text-[#242522]">{app.priorTreatments || "None"}</span></div>
                              <div className="col-span-2"><span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6F7068] mb-0.5">Patient Phone</span><span className="font-medium text-[#242522]">{app.patientPhone || "Not provided"}</span></div>
                            </div>

                            {(app.medicalHistoryDoc || (app.patientProfileDocument && app.patientProfileDocument !== app.medicalHistoryDoc)) && (
                              <div className="mt-3 flex flex-wrap gap-3">
                                {app.medicalHistoryDoc && (
                                  <a href={app.medicalHistoryDoc} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#52685A] hover:underline">
                                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                                    View Medical History Document
                                  </a>
                                )}
                                {app.patientProfileDocument && app.patientProfileDocument !== app.medicalHistoryDoc && (
                                  <a href={app.patientProfileDocument} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#52685A] hover:underline">
                                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                                    View Patient Profile Document
                                  </a>
                                )}
                              </div>
                            )}

                            <div className="mt-4">
                              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#6F7068] mb-1">Doctor&apos;s Clinical Summary</span>
                              <p className="text-xs text-[#242522] bg-[#FAF8F5] px-3.5 py-2.5 rounded-xl border border-[#DED8CB]/70 leading-relaxed">
                                {app.summary || "No clinical summary provided."}
                              </p>
                            </div>

                            <div className="mt-3 text-xs text-[#6F7068]">
                              <span className="font-semibold text-[#242522]">Applicant:</span> {app.applicantType || "—"}
                              {app.applicantEmail ? ` (${app.applicantEmail})` : ""}
                              {app.doctorName ? ` · Doctor: ${app.doctorName}` : ""}
                            </div>

                            <div className="mt-4 grid gap-3 rounded-xl border border-[#DED8CB]/70 bg-[#FAF8F5] p-3.5 text-xs md:grid-cols-2">
                              <div><span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6F7068]">Patient–Doctor Connection</span><span className="font-semibold text-[#242522]">{app.doctorConnectionStatus}</span></div>
                              <div><span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6F7068]">Doctor Verification</span><span className="font-semibold text-[#242522]">{app.doctorVerificationStatus}</span></div>
                              <div><span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6F7068]">Hospital</span><span className="text-[#242522]">{app.doctorHospital}</span></div>
                              <div><span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6F7068]">Medical Registration</span><span className="text-[#242522]">{app.doctorRegistration}</span></div>
                            </div>
                          </div>

                          <div className="shrink-0 flex flex-col gap-2.5 lg:w-56">
                            <button
                              disabled={!canForward}
                              title={!canForward ? "A verified doctor and an approved patient connection are required before forwarding to Pharma." : undefined}
                              onClick={async () => {
                                try {
                                  await updateApplicationStatus(app.id, "Pending Pharma Acceptance", undefined, { email: user?.email || "Admin", role: "admin" });
                                  showToast("Clinical suitability approved. Application sent to the assigned Pharma company for formal acceptance.", "success");
                                  refreshAdminSummary();
                                } catch {
                                  showToast("Error updating application.", "error");
                                }
                              }}
                              className="focus-ring inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#00A7A0] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0B2E59] disabled:cursor-not-allowed disabled:opacity-45 w-full"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Final Clinical Approval
                            </button>
                            <button
                              onClick={async () => {
                                try {
                                  await updateApplicationStatus(app.id, "Rejected by Admin", undefined, { email: user?.email || "Admin", role: "admin" });
                                  showToast("Application rejected.", "success");
                                  refreshAdminSummary();
                                } catch {
                                  showToast("Error updating application.", "error");
                                }
                              }}
                              className="focus-ring rounded-xl border border-[#F2D6D3] bg-[#FBF0EF] px-4 py-2.5 text-xs font-semibold text-[#A64B44] transition-colors hover:bg-[#F7E0DE] w-full"
                            >
                              Reject Application
                            </button>
                            {!canForward && (
                              <p className="text-[11px] leading-snug text-[#8C6A3C] rounded-lg border border-[#E5D2BA] bg-[#F7EFE3]/70 px-3 py-2">
                                Forwarding is locked until the doctor is verified and the patient connection is approved.
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div>
              <SectionHeader
                eyebrow="Audit Log"
                title="Master Enrollment Registry"
                description="A read-only record of all patient applications submitted across the platform."
              />

              <div className="mt-5 overflow-hidden rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] shadow-xs">
                <div className="overflow-x-auto portal-scroll">
                  <table className="w-full text-left text-xs text-[#55564F]">
                    <thead className="bg-[#FAF8F5] text-[10px] font-semibold uppercase tracking-wider text-[#6F7068] border-b border-[#DED8CB]">
                      <tr>
                        <th className="px-5 py-3.5">Patient</th>
                        <th className="px-5 py-3.5">Applicant</th>
                        <th className="px-5 py-3.5">Trial &amp; Pharma</th>
                        <th className="px-5 py-3.5">Date</th>
                        <th className="px-5 py-3.5 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEEAE0]">
                      {enrollmentRegistry.map((app: any) => (
                        <tr key={app.id} className="hover:bg-[#FAF8F5] transition-colors">
                          <td className="px-5 py-3.5">
                            <div className="font-semibold text-[#242522]">{app.patientName}</div>
                            <div className="text-[11px] text-[#6F7068]">{app.patientEmail}</div>
                            {(app.cancerType || app.cancerStage) && (
                              <div className="mt-0.5 text-[11px] font-medium text-[#52685A]">
                                {app.cancerType || "—"}{app.cancerStage ? ` (${app.cancerStage})` : ""}
                              </div>
                            )}
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="font-medium text-[#242522]">{app.applicantType || "—"}</div>
                            <div className="text-[11px] text-[#6F7068]">{app.applicantEmail || "—"}</div>
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="font-semibold text-[#242522] max-w-[220px] truncate" title={app.trialTitle}>{app.trialTitle}</div>
                            <div className="text-[11px] text-[#6F7068] max-w-[220px] truncate">{app.pharmaEmail || "—"}</div>
                          </td>
                          <td className="px-5 py-3.5 whitespace-nowrap text-[#55564F]">
                            {new Date(app.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              app.status === "Accepted" ? "bg-[#EAEFEA] text-[#3B4F42]" :
                              app.status.startsWith("Rejected") ? "bg-[#FBF0EF] text-[#A64B44]" :
                              app.status === "Withdrawn" ? "bg-[#EEEAE0] text-[#6F7068]" :
                              "bg-[#B88648]/15 text-[#8C6A3C]"
                            }`}>
                              {app.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {enrollmentRegistry.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-5 py-10 text-center text-xs text-[#6F7068]">
                            No patient applications recorded in the registry yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "content" && (() => {
          const [eventDatePart = "", eventTimePart = "10:00"] = (eventForm.eventDate || "").split("T");
          const setEventDatePart = (nextDate: string) => {
            if (!nextDate) {
              setEventForm((prev) => ({ ...prev, eventDate: "" }));
              return;
            }
            setEventForm((prev) => {
              const time = (prev.eventDate || "").split("T")[1] || "10:00";
              return { ...prev, eventDate: `${nextDate}T${time}` };
            });
          };
          const setEventTimePart = (nextTime: string) => {
            setEventForm((prev) => {
              const date = (prev.eventDate || "").split("T")[0] || toLocalDateInput(0);
              return { ...prev, eventDate: `${date}T${nextTime}` };
            });
          };
          const publishedNewsCount = cmsNews.filter((item) => item.status === "published").length;

          return (
            <div className="animate-in fade-in duration-300 container-page px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <SectionHeader
                  eyebrow="Public Publishing"
                  title="News & Events Management"
                  description="Only administrators can create, edit, or remove public updates. Up to three published news items display on the landing page and News & Events directory."
                />
                <div className="inline-flex shrink-0 items-center rounded-xl border border-[#DED8CB] bg-[#FCFAF6] p-1 shadow-xs">
                  <button
                    type="button"
                    onClick={() => setContentView("news")}
                    className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                      contentView === "news"
                        ? "bg-[#242522] text-[#FCFAF6] shadow-xs"
                        : "text-[#55564F] hover:text-[#242522]"
                    }`}
                  >
                    <Newspaper className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>News ({publishedNewsCount}/3)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setContentView("event")}
                    className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                      contentView === "event"
                        ? "bg-[#242522] text-[#FCFAF6] shadow-xs"
                        : "text-[#55564F] hover:text-[#242522]"
                    }`}
                  >
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Events ({cmsEvents.length})</span>
                  </button>
                </div>
              </div>

              <div ref={contentFormRef}>
                {contentView === "news" ? (
                  <form onSubmit={saveNews} className="max-w-4xl rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] shadow-xs overflow-hidden">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#DED8CB]/60 bg-[#FAF8F5]/70 px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAEFEA] text-[#008F8A]">
                          <Newspaper className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div>
                          <h3 className="font-serif text-lg font-medium text-[#242522]">
                            {editingNewsId ? "Edit News Article" : "Publish News Article"}
                          </h3>
                          <p className="text-xs text-[#6F7068]">
                            Featured news appears on the landing page live feed (up to 3 published at once).
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center rounded-full bg-[#EEEAE0] px-3 py-1 text-[11px] font-semibold text-[#52685A]">
                        {publishedNewsCount}/3 published
                      </span>
                    </div>

                    <div className="p-6 sm:p-8 space-y-8">
                      <div>
                        <div className="flex items-center gap-2.5 pb-3 mb-5 border-b border-[#DED8CB]/60">
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#EEEAE0] text-[10px] font-bold text-[#52685A]">01</span>
                          <h4 className="text-sm font-semibold text-[#242522]">Article Content</h4>
                        </div>
                        <div className="space-y-5">
                          <div>
                            <label className={adminLabelClass}>
                              Headline <span className="text-[#A64B44]">*</span>
                            </label>
                            <input
                              value={newsForm.title}
                              onChange={(e) => setNewsForm({ ...newsForm, title: e.target.value })}
                              className={adminInputClass}
                              placeholder="e.g. New Multi-Centre Lung Cancer Protocol Opens Across 5 Sites"
                            />
                          </div>
                          <div>
                            <div className="flex items-center justify-between mb-1.5">
                              <label className="text-xs font-semibold text-[#242522]">
                                Short Tagline <span className="text-[#A64B44]">*</span>
                              </label>
                              <span className="text-[11px] text-[#6F7068]">{newsForm.tagline.length} characters</span>
                            </div>
                            <input
                              value={newsForm.tagline}
                              onChange={(e) => setNewsForm({ ...newsForm, tagline: e.target.value })}
                              className={adminInputClass}
                              placeholder="Concise one-line summary shown beneath the card title"
                            />
                          </div>
                          <div>
                            <label className={adminLabelClass}>
                              Full Description <span className="text-[#A64B44]">*</span>
                            </label>
                            <textarea
                              rows={4}
                              value={newsForm.description}
                              onChange={(e) => setNewsForm({ ...newsForm, description: e.target.value })}
                              className={`${adminInputClass} resize-y min-h-[112px]`}
                              placeholder="Detailed briefing shown when readers inspect or hover over the article..."
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center gap-2.5 pb-3 mb-5 border-b border-[#DED8CB]/60">
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#EEEAE0] text-[10px] font-bold text-[#52685A]">02</span>
                          <h4 className="text-sm font-semibold text-[#242522]">Category, Date &amp; Cover Photo</h4>
                        </div>
                        <div className="grid gap-5 md:grid-cols-2">
                          <div>
                            <label className={adminLabelClass}>Category</label>
                            <SearchableSelect
                              options={
                                newsForm.category && !NEWS_CATEGORY_PRESETS.includes(newsForm.category)
                                  ? [newsForm.category, ...NEWS_CATEGORY_PRESETS]
                                  : NEWS_CATEGORY_PRESETS
                              }
                              value={newsForm.category}
                              onChange={(val) => setNewsForm({ ...newsForm, category: val })}
                              placeholder="Select category"
                              ariaLabel="News category"
                            />
                          </div>

                          <div>
                            <div className="flex items-center justify-between mb-1.5">
                              <label className="text-xs font-semibold text-[#242522]">Publish Date (optional)</label>
                              <button
                                type="button"
                                onClick={() => {
                                  const today = toLocalDateInput(0);
                                  setNewsDateIso(today);
                                  setNewsForm({ ...newsForm, date: formatDisplayDate(today) });
                                }}
                                className="text-[11px] font-semibold text-[#008F8A] hover:underline"
                              >
                                Set today
                              </button>
                            </div>
                            <div className="relative">
                              <Calendar className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6F7068]/80" aria-hidden="true" />
                              <input
                                type="date"
                                value={newsDateIso}
                                onChange={(e) => {
                                  const nextIso = e.target.value;
                                  setNewsDateIso(nextIso);
                                  setNewsForm({ ...newsForm, date: nextIso ? formatDisplayDate(nextIso) : "" });
                                }}
                                className={`${adminInputClass} pl-10`}
                              />
                            </div>
                            {newsForm.date && (
                              <p className="mt-1.5 text-[11px] font-medium text-[#52685A]">
                                Displayed as: <span className="font-semibold text-[#242522]">{newsForm.date}</span>
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="mt-5">
                          <span className={adminLabelClass}>
                            Cover Photo {!editingNewsId && <span className="text-[#A64B44]">*</span>}
                          </span>
                          {newsPreviewUrl || newsForm.imageUrl ? (
                            <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-[#DED8CB] bg-[#FAF8F5] p-3.5">
                              <img
                                src={newsPreviewUrl || newsForm.imageUrl}
                                alt="News cover preview"
                                className="h-20 w-32 rounded-lg object-cover border border-[#DED8CB]/80 shrink-0"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold text-[#242522] truncate">
                                  {newsImage ? newsImage.name : "Current cover photo"}
                                </p>
                                {newsImage && (
                                  <p className="text-[11px] text-[#6F7068] mt-0.5">
                                    {(newsImage.size / 1024).toFixed(0)} KB
                                  </p>
                                )}
                                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                                  <label className="cursor-pointer rounded-lg border border-[#DED8CB] bg-[#FCFAF6] px-2.5 py-1 text-[11px] font-semibold text-[#242522] hover:bg-[#EEEAE0] transition-colors">
                                    Replace photo
                                    <input type="file" accept="image/*" onChange={(e) => setNewsImage(e.target.files?.[0] || null)} className="sr-only" />
                                  </label>
                                  {newsImage && (
                                    <button
                                      type="button"
                                      onClick={() => setNewsImage(null)}
                                      className="rounded-lg border border-[#F2D6D3] bg-[#FBF0EF] px-2.5 py-1 text-[11px] font-semibold text-[#A64B44] hover:bg-[#F7E0DE] transition-colors"
                                    >
                                      Remove
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          ) : (
                            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#DED8CB] bg-[#FAF8F5] px-6 py-8 text-center transition-colors hover:border-[#52685A] hover:bg-[#EEEAE0]/30">
                              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEEAE0] text-[#52685A]">
                                <Upload className="h-5 w-5" aria-hidden="true" />
                              </div>
                              <div>
                                <p className="text-xs font-semibold text-[#242522]">Click to upload a cover image</p>
                                <p className="text-[11px] text-[#6F7068] mt-0.5">JPG, PNG, or WebP · Landscape (16:9) recommended</p>
                              </div>
                              <input type="file" accept="image/*" onChange={(e) => setNewsImage(e.target.files?.[0] || null)} className="sr-only" />
                            </label>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 border-t border-[#DED8CB]/60 bg-[#FAF8F5]/70 px-6 py-4">
                      <button
                        type="button"
                        onClick={resetNewsEditor}
                        className="focus-ring rounded-xl border border-[#DED8CB] bg-[#FCFAF6] px-4 py-2.5 text-xs font-semibold text-[#242522] hover:bg-[#EEEAE0] transition-colors"
                      >
                        {editingNewsId ? "Cancel Edit" : "Clear Form"}
                      </button>
                      <button
                        disabled={contentSaving}
                        className="focus-ring inline-flex items-center justify-center gap-2 rounded-xl bg-[#00A7A0] px-6 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-[#0B2E59] disabled:opacity-60 transition-colors"
                      >
                        <Save className="h-4 w-4" aria-hidden="true" />
                        {contentSaving ? "Saving..." : editingNewsId ? "Save Changes" : "Publish News"}
                      </button>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={saveEvent} className="max-w-4xl rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] shadow-xs overflow-hidden">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#DED8CB]/60 bg-[#FAF8F5]/70 px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAEFEA] text-[#008F8A]">
                          <CalendarDays className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div>
                          <h3 className="font-serif text-lg font-medium text-[#242522]">
                            {editingEventId ? "Edit Event / Session" : "Schedule New Event"}
                          </h3>
                          <p className="text-xs text-[#6F7068]">
                            Create consortium workshops, webinars, or patient education sessions.
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center rounded-full bg-[#EEEAE0] px-3 py-1 text-[11px] font-semibold text-[#52685A]">
                        {cmsEvents.length} scheduled
                      </span>
                    </div>

                    <div className="p-6 sm:p-8 space-y-8">
                      <div>
                        <div className="flex items-center gap-2.5 pb-3 mb-5 border-b border-[#DED8CB]/60">
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#EEEAE0] text-[10px] font-bold text-[#52685A]">01</span>
                          <h4 className="text-sm font-semibold text-[#242522]">Event Details</h4>
                        </div>
                        <div className="space-y-5">
                          <div>
                            <label className={adminLabelClass}>
                              Event Title <span className="text-[#A64B44]">*</span>
                            </label>
                            <input
                              value={eventForm.title}
                              onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                              className={adminInputClass}
                              placeholder="e.g. Oncology Clinical Trial Design Workshop"
                            />
                          </div>
                          <div>
                            <div className="flex items-center justify-between mb-1.5">
                              <label className="text-xs font-semibold text-[#242522]">
                                Short Tagline <span className="text-[#A64B44]">*</span>
                              </label>
                              <span className="text-[11px] text-[#6F7068]">{eventForm.tagline.length} characters</span>
                            </div>
                            <input
                              value={eventForm.tagline}
                              onChange={(e) => setEventForm({ ...eventForm, tagline: e.target.value })}
                              className={adminInputClass}
                              placeholder="Brief summary for the upcoming events list"
                            />
                          </div>
                          <div>
                            <label className={adminLabelClass}>
                              Agenda &amp; Description <span className="text-[#A64B44]">*</span>
                            </label>
                            <textarea
                              rows={4}
                              value={eventForm.description}
                              onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                              className={`${adminInputClass} resize-y min-h-[112px]`}
                              placeholder="Outline speakers, target audience, and session topics..."
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center gap-2.5 pb-3 mb-5 border-b border-[#DED8CB]/60">
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#EEEAE0] text-[10px] font-bold text-[#52685A]">02</span>
                          <h4 className="text-sm font-semibold text-[#242522]">Date, Time &amp; Cover Photo</h4>
                        </div>

                        {/* Interactive Schedule Picker */}
                        <div className="rounded-xl border border-[#DED8CB]/80 bg-[#FAF8F5] p-4 sm:p-5 space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#242522]">
                              Quick Date Select
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {[
                                { label: "Today", offset: 0 },
                                { label: "Tomorrow", offset: 1 },
                                { label: "+3 Days", offset: 3 },
                                { label: "Next Week", offset: 7 },
                              ].map(({ label, offset }) => {
                                const iso = toLocalDateInput(offset);
                                const active = eventDatePart === iso;
                                return (
                                  <button
                                    key={label}
                                    type="button"
                                    onClick={() => setEventDatePart(iso)}
                                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all ${
                                      active
                                        ? "bg-[#242522] text-[#FCFAF6]"
                                        : "border border-[#DED8CB] bg-[#FCFAF6] text-[#55564F] hover:border-[#52685A] hover:text-[#242522]"
                                    }`}
                                  >
                                    {label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                              <label className={adminLabelClass}>
                                Event Date <span className="text-[#A64B44]">*</span>
                              </label>
                              <div className="relative">
                                <Calendar className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#008F8A]" aria-hidden="true" />
                                <input
                                  type="date"
                                  value={eventDatePart}
                                  onChange={(e) => setEventDatePart(e.target.value)}
                                  className={`${adminInputClass} bg-[#FCFAF6] pl-10`}
                                />
                              </div>
                            </div>
                            <div>
                              <label className={adminLabelClass}>
                                Start Time (IST) <span className="text-[#A64B44]">*</span>
                              </label>
                              <div className="relative">
                                <Clock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#008F8A]" aria-hidden="true" />
                                <input
                                  type="time"
                                  value={eventTimePart}
                                  onChange={(e) => setEventTimePart(e.target.value)}
                                  className={`${adminInputClass} bg-[#FCFAF6] pl-10`}
                                />
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-medium text-[#6F7068] mr-1">Common slots:</span>
                            {QUICK_TIME_SLOTS.map((slot) => {
                              const active = eventTimePart === slot.value;
                              return (
                                <button
                                  key={slot.value}
                                  type="button"
                                  onClick={() => setEventTimePart(slot.value)}
                                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all ${
                                    active
                                      ? "bg-[#00A7A0] text-white"
                                      : "border border-[#DED8CB] bg-[#FCFAF6] text-[#55564F] hover:border-[#00A7A0] hover:text-[#242522]"
                                  }`}
                                >
                                  {slot.label}
                                </button>
                              );
                            })}
                          </div>

                          {eventForm.eventDate && (
                            <div className="flex items-center gap-2.5 rounded-lg border border-[#C8D6CC] bg-[#EAEFEA]/60 px-3.5 py-2.5 text-xs">
                              <CalendarDays className="h-4 w-4 shrink-0 text-[#008F8A]" aria-hidden="true" />
                              <span className="text-[#52685A] font-medium">
                                Scheduled for{" "}
                                <strong className="font-semibold text-[#242522]">
                                  {formatReadableDateTime(eventForm.eventDate)}
                                </strong>
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="mt-5">
                          <span className={adminLabelClass}>
                            Cover Photo {!editingEventId && <span className="text-[#A64B44]">*</span>}
                          </span>
                          {eventPreviewUrl || eventForm.imageUrl ? (
                            <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-[#DED8CB] bg-[#FAF8F5] p-3.5">
                              <img
                                src={eventPreviewUrl || eventForm.imageUrl}
                                alt="Event cover preview"
                                className="h-20 w-32 rounded-lg object-cover border border-[#DED8CB]/80 shrink-0"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold text-[#242522] truncate">
                                  {eventImage ? eventImage.name : "Current cover photo"}
                                </p>
                                {eventImage && (
                                  <p className="text-[11px] text-[#6F7068] mt-0.5">
                                    {(eventImage.size / 1024).toFixed(0)} KB
                                  </p>
                                )}
                                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                                  <label className="cursor-pointer rounded-lg border border-[#DED8CB] bg-[#FCFAF6] px-2.5 py-1 text-[11px] font-semibold text-[#242522] hover:bg-[#EEEAE0] transition-colors">
                                    Replace photo
                                    <input type="file" accept="image/*" onChange={(e) => setEventImage(e.target.files?.[0] || null)} className="sr-only" />
                                  </label>
                                  {eventImage && (
                                    <button
                                      type="button"
                                      onClick={() => setEventImage(null)}
                                      className="rounded-lg border border-[#F2D6D3] bg-[#FBF0EF] px-2.5 py-1 text-[11px] font-semibold text-[#A64B44] hover:bg-[#F7E0DE] transition-colors"
                                    >
                                      Remove
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          ) : (
                            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#DED8CB] bg-[#FAF8F5] px-6 py-8 text-center transition-colors hover:border-[#52685A] hover:bg-[#EEEAE0]/30">
                              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEEAE0] text-[#52685A]">
                                <Upload className="h-5 w-5" aria-hidden="true" />
                              </div>
                              <div>
                                <p className="text-xs font-semibold text-[#242522]">Click to upload an event banner</p>
                                <p className="text-[11px] text-[#6F7068] mt-0.5">JPG, PNG, or WebP · Landscape (16:9) recommended</p>
                              </div>
                              <input type="file" accept="image/*" onChange={(e) => setEventImage(e.target.files?.[0] || null)} className="sr-only" />
                            </label>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 border-t border-[#DED8CB]/60 bg-[#FAF8F5]/70 px-6 py-4">
                      <button
                        type="button"
                        onClick={resetEventEditor}
                        className="focus-ring rounded-xl border border-[#DED8CB] bg-[#FCFAF6] px-4 py-2.5 text-xs font-semibold text-[#242522] hover:bg-[#EEEAE0] transition-colors"
                      >
                        {editingEventId ? "Cancel Edit" : "Clear Form"}
                      </button>
                      <button
                        disabled={contentSaving}
                        className="focus-ring inline-flex items-center justify-center gap-2 rounded-xl bg-[#00A7A0] px-6 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-[#0B2E59] disabled:opacity-60 transition-colors"
                      >
                        <Save className="h-4 w-4" aria-hidden="true" />
                        {contentSaving ? "Saving..." : editingEventId ? "Save Changes" : "Publish Event"}
                      </button>
                    </div>
                  </form>
                )}
              </div>

              <div className="grid gap-6 xl:grid-cols-2">
                <div className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-5 sm:p-6 shadow-xs">
                  <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-[#DED8CB]/60">
                    <h3 className="font-serif text-lg font-medium text-[#242522]">Published News</h3>
                    <span className="rounded-full bg-[#EEEAE0] px-2.5 py-0.5 text-[11px] font-semibold text-[#52685A]">
                      {cmsNews.length}
                    </span>
                  </div>
                  <div className="space-y-3">
                    {cmsNews.map((item) => (
                      <div key={item.id} className="rounded-xl border border-[#DED8CB]/80 bg-[#FAF8F5] p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#242522]">{item.title}</p>
                            <p className="mt-1 text-xs text-[#6F7068]">{item.tagline}</p>
                          </div>
                          {item.date && (
                            <span className="shrink-0 rounded-full bg-[#EEEAE0] px-2 py-0.5 text-[10px] font-semibold text-[#52685A]">
                              {item.date}
                            </span>
                          )}
                        </div>
                        <div className="mt-3 flex gap-4">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingNewsId(item.id);
                              setNewsImage(null);
                              setNewsDateIso("");
                              setNewsForm({
                                title: item.title,
                                tagline: item.tagline || "",
                                description: item.description || "",
                                imageUrl: item.imageUrl || "",
                                date: item.date || "",
                                category: item.category || "Consortium update",
                              });
                              setContentView("news");
                              contentFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                            }}
                            className="text-xs font-semibold text-[#52685A] hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await deleteCmsNewsItem(item.id);
                                showToast("News item removed.", "success");
                                await refreshCmsContent();
                              } catch {
                                showToast("Could not remove news item.", "error");
                              }
                            }}
                            className="text-xs font-semibold text-[#A64B44] hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                    {cmsNews.length === 0 && (
                      <div className="rounded-xl border border-dashed border-[#DED8CB] bg-[#FAF8F5] py-8 px-4 text-center">
                        <Newspaper className="mx-auto h-6 w-6 text-[#8C9087]" aria-hidden="true" />
                        <p className="mt-2 text-xs text-[#6F7068]">No news published yet.</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-5 sm:p-6 shadow-xs">
                  <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-[#DED8CB]/60">
                    <h3 className="font-serif text-lg font-medium text-[#242522]">Published Events</h3>
                    <span className="rounded-full bg-[#EEEAE0] px-2.5 py-0.5 text-[11px] font-semibold text-[#52685A]">
                      {cmsEvents.length}
                    </span>
                  </div>
                  <div className="space-y-3">
                    {cmsEvents.map((item) => (
                      <div key={item.id} className="rounded-xl border border-[#DED8CB]/80 bg-[#FAF8F5] p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#242522]">{item.title}</p>
                            <p className="mt-1 text-xs text-[#6F7068]">{item.tagline}</p>
                          </div>
                          {item.event_date && (
                            <span className="shrink-0 rounded-full bg-[#EAEFEA] px-2 py-0.5 text-[10px] font-semibold text-[#52685A]">
                              {formatReadableDateTime(item.event_date)}
                            </span>
                          )}
                        </div>
                        <div className="mt-3 flex gap-4">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEventId(item.id);
                              setEventImage(null);
                              setEventForm({
                                title: item.title,
                                tagline: item.tagline || "",
                                description: item.description || "",
                                imageUrl: item.image_url || "",
                                eventDate: item.event_date ? item.event_date.slice(0, 16) : "",
                              });
                              setContentView("event");
                              contentFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                            }}
                            className="text-xs font-semibold text-[#52685A] hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await deleteConsortiumEvent(item.id);
                                showToast("Event removed.", "success");
                                await refreshCmsContent();
                              } catch {
                                showToast("Could not remove event.", "error");
                              }
                            }}
                            className="text-xs font-semibold text-[#A64B44] hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                    {cmsEvents.length === 0 && (
                      <div className="rounded-xl border border-dashed border-[#DED8CB] bg-[#FAF8F5] py-8 px-4 text-center">
                        <CalendarDays className="mx-auto h-6 w-6 text-[#8C9087]" aria-hidden="true" />
                        <p className="mt-2 text-xs text-[#6F7068]">No events published yet.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
