import { zodResolver } from "@hookform/resolvers/zod";
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  FilePlus2,
  FlaskConical,
  LayoutDashboard,
  Lock,
  Menu,
  Newspaper,
  Pill,
  Save,
  Search,
  Trash2,
  UserCheck,
  UsersRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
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
import { AdminUsersAndApprovals } from "../components/admin/AdminUsersAndApprovals";
import { AdminWorkshops } from "../components/admin/AdminWorkshops";
import { SectionHeader } from "../components/SectionHeader";
import { ConfirmDialog, PromptDialog } from "../components/ui/ActionDialog";
import { useApp } from "../context/AppContext";
import { CANCER_TYPES } from "../constants/cancerTypes";
import {
  fetchAdminSubmissionSummary,
  fetchStakeholderKpiCounts,
  updateContactMessageStatus,
  deleteContactMessage,
  updateStakeholderVerificationStatus,
  updateAdvocateVerificationStatus,
  approveTrial,
  rejectTrial,
  fetchAdminEnrollmentRegistry,
  fetchAdminPendingApplications,
  updateApplicationStatus,
  fetchAdminPendingResearchDrugs,
  approveDrugForResearch,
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
  fetchAllWorkshopsForAdmin,
  type AdminSubmissionSummary,
} from "../lib/supabaseApi";
import type { SponsorType, Trial, TrialPhase, TrialStatus } from "../types";

const TAB_GROUPS: Array<{
  heading: string;
  items: Array<{ id: string; label: string; icon: LucideIcon }>;
}> = [
  {
    heading: "Operations",
    items: [
      { id: "overview", label: "Overview", icon: LayoutDashboard },
      { id: "workshops", label: "Workshops", icon: CalendarDays },
      { id: "enrollments", label: "Enrollments", icon: ClipboardCheck },
    ],
  },
  {
    heading: "Research",
    items: [
      { id: "trials", label: "Trials", icon: FlaskConical },
      { id: "research_drugs", label: "Drugs for Research", icon: Pill },
    ],
  },
  {
    heading: "Approvals & People",
    items: [
      { id: "users", label: "Users & Approvals", icon: UserCheck },
      { id: "memberships", label: "Express Interest", icon: UsersRound },
    ],
  },
  {
    heading: "Publishing",
    items: [
      { id: "content", label: "Content", icon: Newspaper },
    ],
  },
];

const ALL_TABS = TAB_GROUPS.flatMap((group) => group.items);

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
  "Pharma Company": [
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
  const [trialLoading, setTrialLoading] = useState(false);
  const [editingTrial, setEditingTrial] = useState<Trial | null>(null);
  const [adminSummary, setAdminSummary] = useState<AdminSubmissionSummary>(emptyAdminSummary);
  const [stakeholderKpis, setStakeholderKpis] = useState<{ label: string; value: number }[]>([]);
  const [adminDataLoading, setAdminDataLoading] = useState(false);
  const [finalApprovals, setFinalApprovals] = useState<Record<string, boolean>>({});
  const [checklistTicks, setChecklistTicks] = useState<Record<string, Record<number, boolean>>>({});
  const [rejectPrompt, setRejectPrompt] = useState<{ kind: "stakeholder" | "advocate"; id: string } | null>(null);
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
  const [pendingWorkshopsBadge, setPendingWorkshopsBadge] = useState(0);
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    destructive?: boolean;
    onConfirm: () => Promise<void> | void;
  } | null>(null);
  const [enrollmentSearch, setEnrollmentSearch] = useState("");
  const [enrollmentStatusFilter, setEnrollmentStatusFilter] = useState("All");
  const [activeTab, setActiveTab] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!sidebarOpen) return;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [sidebarOpen]);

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
      try {
        const ws = await fetchAllWorkshopsForAdmin();
        setPendingWorkshopsBadge(
          ws.filter((w) => w.status === "pending" || w.attendee_list_access === "requested").length,
        );
      } catch {
        setPendingWorkshopsBadge(0);
      }
    } catch (error) {
      console.error(error);
      setAdminSummary(emptyAdminSummary);
      showToast("Could not load admin submissions. Check Supabase admin read policies or addon tables.", "error");
    } finally {
      setAdminDataLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading || user?.role !== "Admin") {
      return;
    }

    void refreshAdminSummary();
  }, [authLoading, user?.role]);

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
      memberships: adminSummary.messages.filter((item) => item.status !== "Resolved").length,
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
    () =>
      Object.entries(
        adminSummary.patients.reduce<Record<string, number>>((counts, patient) => {
          counts[patient.createdAt] = (counts[patient.createdAt] ?? 0) + 1;
          return counts;
        }, {}),
      ).map(([date, patients]) => ({ date, patients })),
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
    setTrialLoading(false);
  };

  const beginEditTrial = (trial: Trial) => {
    setEditingTrial(trial);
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
    setTrialLoading(false);
  };


  const updateInquiryStatus = async (id: string, status: "New" | "Reviewed" | "Resolved") => {
    const previous = adminSummary.messages;
    setAdminSummary((current) => ({
      ...current,
      messages: current.messages.map((item) => (item.id === id ? { ...item, status } : item)),
    }));
    try {
      await updateContactMessageStatus(id, status);
      showToast(`Inquiry marked as ${status.toLowerCase()}.`, "success");
    } catch (error) {
      console.error(error);
      setAdminSummary((current) => ({ ...current, messages: previous }));
      showToast("Could not update inquiry status.", "error");
    }
  };

  const removeInquiry = async (id: string) => {
    const previous = adminSummary.messages;
    setAdminSummary((current) => ({
      ...current,
      messages: current.messages.filter((item) => item.id !== id),
    }));
    try {
      await deleteContactMessage(id);
      showToast("Inquiry deleted.", "success");
    } catch (error) {
      console.error(error);
      setAdminSummary((current) => ({ ...current, messages: previous }));
      showToast("Could not delete inquiry.", "error");
    }
  };

  const performVerificationUpdate = async (id: string, status: string, reason?: string) => {
    const previous = adminSummary.verificationRequests;
    setAdminSummary((current) => ({
      ...current,
      verificationRequests: current.verificationRequests.map((item) => (item.id === id ? { ...item, status, rejectionReason: reason } : item)),
    }));

    try {
      const targetReq = adminSummary.verificationRequests.find((item) => item.id === id);
      await updateStakeholderVerificationStatus(id, status, reason, targetReq?.roleType);
      showToast(`Stakeholder verification marked as ${status.toLowerCase()}.`, "success");
      void refreshAdminSummary();
    } catch (error) {
      console.error(error);
      setAdminSummary((current) => ({ ...current, verificationRequests: previous }));
      showToast("Could not save stakeholder verification status to Supabase.", "error");
    }
  };

  const updateVerificationRequest = async (id: string, status: string) => {
    if (status === "Rejected") {
      setRejectPrompt({ kind: "stakeholder", id });
      return;
    }
    await performVerificationUpdate(id, status);
  };

  const performAdvocateUpdate = async (id: string, status: string, reason?: string) => {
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

  const updateAdvocateRequest = async (id: string, status: string) => {
    if (status === "Rejected") {
      setRejectPrompt({ kind: "advocate", id });
      return;
    }
    await performAdvocateUpdate(id, status);
  };

  const resetNewsEditor = () => {
    setEditingNewsId(null);
    setNewsImage(null);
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
      <article key={request.id} className="relative rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold uppercase tracking-wide text-teal">{request.roleType}</p>
            <h4 className="break-words font-bold text-navy text-lg">{request.fullName}</h4>
            <p className="break-words font-semibold text-slate-800">{request.organization}</p>
            
            <div className="mt-3 grid gap-x-4 gap-y-1 sm:grid-cols-2 text-sm text-slate-600">
              <p className="break-all"><strong>Email:</strong> {request.email}</p>
              <p><strong>Phone:</strong> {request.phone}</p>
              <p><strong>Location:</strong> {request.city}, {request.state}</p>
              <p className="break-words"><strong>Specialization:</strong> {request.specialization}</p>
              <p className="break-all"><strong>Credential ID:</strong> <code className="bg-slate-100 px-1 rounded font-bold text-navy">{request.verificationId}</code></p>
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
                          className="mt-0.5 h-4.5 w-4.5 rounded border-slate-300 text-teal focus:ring-teal cursor-pointer"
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

          <div className="flex flex-col items-end gap-3 lg:w-64 lg:shrink-0 mt-4 lg:mt-0">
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
                    className="h-4.5 w-4.5 rounded border-slate-300 text-teal focus:ring-teal cursor-pointer"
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
      <div className="flex min-h-[70vh] items-center justify-center bg-[#F5F9FC] text-sm font-semibold text-[#0B2E59]">
        Loading Admin Dashboard...
      </div>
    );
  }

  if (user?.role !== "Admin") {
    return (
      <section className="relative min-h-[85vh] flex items-center justify-center py-16 px-4 bg-[#F5F9FC]">
        <div className="w-full max-w-md">
          <form
            onSubmit={loginForm.handleSubmit(onAdminLogin)}
            className="rounded-2xl border border-[#D7E3EC] bg-white p-8 md:p-10 shadow-sm"
            noValidate
          >
            <div className="flex flex-col items-center gap-3 text-center mb-8 border-b border-[#D7E3EC]/80 pb-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF7F8] text-[#008F8A]">
                <Lock className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#008F8A]">Restricted Access</p>
                <h1 className="mt-1 font-serif text-2xl font-medium tracking-tight text-[#0B2E59]">
                  Consortium Administration
                </h1>
                <p className="mt-1 text-xs text-[#5B7083]">
                  Authenticated governance, registry oversight, and stakeholder credential review
                </p>
              </div>
            </div>

            <div className="grid gap-4">
              <div>
                <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">
                  Administrator Email
                </label>
                <input
                  className="w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs text-[#0B2E59] focus:border-[#00A7A0] focus:bg-white focus:outline-none transition-colors"
                  type="email"
                  placeholder="admin@shaktipeethtrials.org"
                  {...loginForm.register("email")}
                />
                {loginForm.formState.errors.email && (
                  <p className="mt-1 text-xs text-[#A64B44]">{loginForm.formState.errors.email.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">
                  Password / Security OTP
                </label>
                <input
                  className="w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs text-[#0B2E59] focus:border-[#00A7A0] focus:bg-white focus:outline-none transition-colors"
                  type="password"
                  placeholder="Enter administrator credential"
                  {...loginForm.register("otp")}
                />
                {loginForm.formState.errors.otp && (
                  <p className="mt-1 text-xs text-[#A64B44]">{loginForm.formState.errors.otp.message}</p>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="mt-6 w-full rounded-xl bg-[#0B2E59] px-5 py-3 text-xs font-medium text-[#FFFFFF] hover:bg-[#173B5D] transition-colors disabled:cursor-wait disabled:opacity-60 focus:outline-none focus:ring-1 focus:ring-[#00A7A0]"
            >
              {loginLoading ? "Verifying Credentials..." : "Authenticate Administrator"}
            </button>
          </form>
        </div>
      </section>
    );
  }

  const tabBadges: Record<string, number> = {
    workshops: pendingWorkshopsBadge,
    enrollments: pendingEnrollments.length,
    trials: adminSummary.trialApprovals.filter(
      (item) => item.status !== "Approved" && item.status !== "Rejected",
    ).length,
    research_drugs: pendingResearchDrugs.length,
    users: pendingVerifications.length,
    memberships: dashboardCounts.memberships,
  };

  const activeTabMeta = ALL_TABS.find((tab) => tab.id === activeTab) ?? ALL_TABS[0];

  const renderSidebarNav = (onSelect?: () => void) => (
    <nav className="space-y-6" aria-label="Admin Tabs">
      {TAB_GROUPS.map((group) => (
        <div key={group.heading}>
          <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-[0.08em] text-[#7A90A3]">
            {group.heading}
          </p>
          <div className="space-y-1">
            {group.items.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              const badge = tabBadges[tab.id] || 0;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    onSelect?.();
                  }}
                  aria-current={isActive ? "page" : undefined}
                  className={`focus-ring flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm transition-all ${
                    isActive
                      ? "bg-[#0B2E59] font-semibold text-white shadow-[0_6px_16px_rgba(11,46,89,0.16)]"
                      : "font-medium text-[#42576A] hover:bg-[#EEF4F8] hover:text-[#0B2E59]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${isActive ? "text-[#32C1B8]" : "text-[#7A90A3]"}`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{tab.label}</span>
                  </span>
                  {badge > 0 && (
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                        isActive ? "bg-white/20 text-white" : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <>
      <div className="min-h-[calc(100vh-4.5rem)] bg-[#F5F9FC] lg:flex">
        {/* Mobile / tablet tab trigger */}
        <div className="sticky top-[4.5rem] z-30 flex items-center justify-between gap-3 border-b border-[#D7E3EC] bg-white px-4 py-2.5 shadow-sm lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="focus-ring inline-flex items-center gap-2 rounded-xl border border-[#D7E3EC] bg-[#F5F9FC] px-3 py-2 text-xs font-semibold text-[#0B2E59] hover:bg-[#EEF4F8]"
            aria-label="Open admin menu"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
            <span>Menu</span>
          </button>
          <div className="flex min-w-0 items-center gap-2 text-sm font-bold text-[#0B2E59]">
            <activeTabMeta.icon className="h-4 w-4 shrink-0 text-[#00A7A0]" aria-hidden="true" />
            <span className="truncate">{activeTabMeta.label}</span>
            {(tabBadges[activeTabMeta.id] || 0) > 0 && (
              <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                {tabBadges[activeTabMeta.id]}
              </span>
            )}
          </div>
        </div>

        {/* Mobile slide-out sidebar drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="absolute inset-0 bg-[#0B2E59]/40 backdrop-blur-sm"
              onClick={() => setSidebarOpen(false)}
              aria-hidden="true"
            />
            <aside
              role="dialog"
              aria-modal="true"
              aria-label="Admin navigation menu"
              className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-modal"
            >
              <div className="flex items-center justify-between border-b border-[#D7E3EC] px-4 py-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#008F8A]">Admin Workspace</p>
                  <p className="text-sm font-bold text-[#0B2E59]">Consortium Console</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="focus-ring grid h-8 w-8 place-items-center rounded-lg border border-[#D7E3EC] text-[#5B7083] hover:text-[#0B2E59]"
                  aria-label="Close admin menu"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-3.5 py-5">{renderSidebarNav(() => setSidebarOpen(false))}</div>
            </aside>
          </div>
        )}

        {/* Desktop sticky left sidebar */}
        <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:border-r lg:border-[#D7E3EC] lg:bg-white">
          <div className="sticky top-[4.5rem] h-[calc(100vh-4.5rem)] overflow-y-auto px-3.5 py-6">
            <div className="mb-6 px-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#008F8A]">Admin Workspace</p>
              <p className="mt-0.5 text-base font-extrabold tracking-tight text-[#0B2E59]">Consortium Console</p>
            </div>
            {renderSidebarNav()}
          </div>
        </aside>

        {/* Main workspace */}
        <div className="min-w-0 flex-1 overflow-x-hidden pb-16">
        {activeTab === "overview" && (
          <div className="pt-6">
            <section className="bg-transparent py-6">
        <div className="container-page">
          <SectionHeader eyebrow="Admin dashboard" title="Consortium operations overview" />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {[
              ["Trials", trials.length],
              ["Registered Patients", dashboardCounts.patients],
              ["Open Inquiries", dashboardCounts.memberships],
              ["Pending Applications", dashboardCounts.applications],
              ["Trial Proposals", dashboardCounts.proposals],
            ].map(([label, value]) => (
              <div key={label} className="contrast-panel rounded-md border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-sm font-bold uppercase tracking-wide text-slate-500">{label}</p>
                <p className="mt-2 text-3xl font-bold text-navy">{value}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-4">
            {stakeholderKpis.map(({ label, value }) => (
              <div key={label} className="contrast-panel rounded-md border border-teal/20 bg-teal/5 p-5 shadow-sm">
                <p className="text-sm font-bold uppercase tracking-wide text-teal">{label}</p>
                <p className="mt-2 text-3xl font-bold text-navy">{value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
            <section className="bg-mist py-16 contrast-surface">
        <div className="container-page">
          <SectionHeader eyebrow="Analytics" title="Trial and registration trends" />
          <div className="mt-10 grid gap-6 xl:grid-cols-3">
            <div className="contrast-panel rounded-md border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="flex items-center gap-2 font-bold text-navy">
                <BarChart3 className="h-5 w-5 text-teal" aria-hidden="true" />
                Trials by area
              </h3>
              <div className="mt-4 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trialAreaData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="area" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="trials" fill="#0D9488" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="contrast-panel rounded-md border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-bold text-navy">Registrations over time</h3>
              <div className="mt-4 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={registrationTrendData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Line type="monotone" dataKey="patients" stroke="#0A2342" strokeWidth={3} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="contrast-panel rounded-md border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-bold text-navy">Applications per trial</h3>
              <div className="mt-4 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={applicationChartData} dataKey="value" nameKey="name" outerRadius={95} label>
                      {applicationChartData.map((entry, index) => (
                        <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      </section>
          </div>
        )}

        {activeTab === "trials" && (
          <div className="animate-in fade-in duration-300 pt-8">
            <section className="py-16">
        <div className="container-page grid gap-8 xl:grid-cols-[1.1fr_0.9fr]">
          <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <Edit3 className="h-6 w-6 text-teal" aria-hidden="true" />
              <h2 className="text-2xl font-bold text-navy">Manage Trials</h2>
            </div>
            <div className="mt-4 flex items-center justify-between gap-4 flex-wrap bg-white p-4 rounded-xl border border-slate-200">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-navy">Filter by Area:</span>
                <select
                  value={trialAreaFilter}
                  onChange={(e) => setTrialAreaFilter(e.target.value)}
                  className="form-field max-w-xs py-1.5 text-sm"
                >
                  <option value="All">All Therapeutic Areas</option>
                  {Array.from(
                    new Set<string>([
                      ...(CANCER_TYPES as readonly string[]),
                      ...trials.map((t) => (t.area || "").trim()).filter(Boolean),
                    ]),
                  ).map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Showing {trials.filter((t) => trialAreaFilter === "All" || t.area === trialAreaFilter).length} of {trials.length} trials
              </p>
            </div>
            <div className="mt-6 grid gap-4">
              {trials.filter((t) => trialAreaFilter === "All" || t.area === trialAreaFilter).map((trial) => (
                <article key={trial.id} className="rounded-md border border-slate-200 bg-mist p-4">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                      <h3 className="font-bold text-navy">{trial.title}</h3>
                      <p className="mt-1 text-sm text-slate-600">
                        {trial.phase} - {trial.location}, {trial.state}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <select
                        value={trial.status}
                        onChange={(event) => updateTrialStatus(trial.id, event.target.value as TrialStatus)}
                        className="form-field max-w-44 py-2"
                        aria-label={`Update status for ${trial.title}`}
                      >
                        {["Recruiting", "Active", "Completed"].map((item) => (
                          <option key={item}>{item}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => beginEditTrial(trial)}
                        className="focus-ring rounded-md border border-slate-300 p-3 text-navy hover:border-teal"
                        aria-label={`Edit ${trial.title}`}
                      >
                        <Edit3 className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmAction({
                            title: "Delete clinical trial?",
                            description: `Remove "${trial.title}" from the consortium catalog? This cannot be undone.`,
                            confirmLabel: "Delete Trial",
                            destructive: true,
                            onConfirm: () => deleteTrial(trial.id),
                          })
                        }
                        className="focus-ring rounded-md border border-red-200 p-3 text-red-700 hover:bg-red-50"
                        aria-label={`Delete ${trial.title}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <form onSubmit={editingTrial ? editTrialForm.handleSubmit(onEditTrial) : trialForm.handleSubmit(onAddTrial)} className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm" noValidate>
            <div className="flex items-center gap-3">
              {editingTrial ? <Edit3 className="h-6 w-6 text-teal" aria-hidden="true" /> : <FilePlus2 className="h-6 w-6 text-teal" aria-hidden="true" />}
              <h2 className="text-2xl font-bold text-navy">{editingTrial ? "Edit Trial" : "Add Trial"}</h2>
            </div>
            {editingTrial && (
              <div className="mt-4 flex items-center justify-between rounded-md bg-teal/10 p-3 text-sm font-semibold text-slate-700">
                Editing: {editingTrial.title}
                <button
                  type="button"
                  onClick={() => setEditingTrial(null)}
                  className="focus-ring rounded-md p-1 text-navy hover:bg-white"
                  aria-label="Cancel editing"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {[
                ["title", "Trial title"],
                ["location", "City"],
                ["state", "State"],
                ["sponsor", "Sponsor"],
                ["principalInvestigator", "Principal investigator"],
              ].map(([name, label]) => (
                <label key={name}>
                  <span className="form-label">{label}</span>
                  <input className="form-field" {...(editingTrial ? editTrialForm.register(name as keyof TrialValues) : trialForm.register(name as keyof TrialValues))} />
                  {(editingTrial ? editTrialForm.formState.errors[name as keyof TrialValues] : trialForm.formState.errors[name as keyof TrialValues]) && (
                    <p className="form-error">{(editingTrial ? editTrialForm.formState.errors[name as keyof TrialValues] : trialForm.formState.errors[name as keyof TrialValues])?.message}</p>
                  )}
                </label>
              ))}
              <label>
                <span className="form-label">Therapeutic area</span>
                {(() => {
                  const currentVal = editingTrial ? editTrialForm.watch("area") : trialForm.watch("area");
                  const isLegacy = currentVal && !CANCER_TYPES.includes(currentVal as any);
                  return (
                    <select
                      className="form-field"
                      {...(editingTrial ? editTrialForm.register("area") : trialForm.register("area"))}
                    >
                      <option value="">Select Cancer Type / Area</option>
                      {isLegacy && (
                        <option value={currentVal}>{currentVal} (Custom/Legacy)</option>
                      )}
                      {CANCER_TYPES.map((item) => (
                        <option key={item} value={item}>{item}</option>
                      ))}
                    </select>
                  );
                })()}
                {(editingTrial ? editTrialForm.formState.errors.area : trialForm.formState.errors.area) && (
                  <p className="form-error">{(editingTrial ? editTrialForm.formState.errors.area : trialForm.formState.errors.area)?.message}</p>
                )}
              </label>
              <label>
                <span className="form-label">Phase</span>
                <select className="form-field" {...(editingTrial ? editTrialForm.register("phase") : trialForm.register("phase"))}>
                  {["Phase I", "Phase II", "Phase III", "Phase IV"].map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
              <label>
                <span className="form-label">Status</span>
                <select className="form-field" {...(editingTrial ? editTrialForm.register("status") : trialForm.register("status"))}>
                  {["Recruiting", "Active", "Completed"].map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
              <label>
                <span className="form-label">Sponsor type</span>
                <select className="form-field" {...(editingTrial ? editTrialForm.register("sponsorType") : trialForm.register("sponsorType"))}>
                  {["Academic", "Pharma/Biotech", "Government", "CRO"].map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
              <label>
                <span className="form-label">Sites</span>
                <input className="form-field" placeholder="Hospital A, Hospital B" {...(editingTrial ? editTrialForm.register("sites") : trialForm.register("sites"))} />
                {(editingTrial ? editTrialForm.formState.errors.sites : trialForm.formState.errors.sites) && (
                  <p className="form-error">{(editingTrial ? editTrialForm.formState.errors.sites : trialForm.formState.errors.sites)?.message}</p>
                )}
              </label>
            </div>
            <label className="mt-4 block">
              <span className="form-label">Brief description</span>
              <textarea className="form-field min-h-28" {...(editingTrial ? editTrialForm.register("description") : trialForm.register("description"))} />
              {(editingTrial ? editTrialForm.formState.errors.description : trialForm.formState.errors.description) && (
                <p className="form-error">{(editingTrial ? editTrialForm.formState.errors.description : trialForm.formState.errors.description)?.message}</p>
              )}
            </label>
            <button type="submit" disabled={trialLoading} className="focus-ring mt-6 inline-flex items-center gap-2 rounded-md bg-teal px-5 py-3 font-bold text-white hover:bg-navy disabled:cursor-wait disabled:opacity-70">
              <Save className="h-4 w-4" aria-hidden="true" />
              {trialLoading ? "Saving..." : editingTrial ? "Save Trial Changes" : "Add Trial"}
            </button>
          </form>
        </div>
      </section>
            <section className="py-8">
              <div className="container-page">
                <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm max-w-4xl mx-auto">
                  <div className="mt-8 grid gap-4">
              <h3 className="font-bold text-navy">Stakeholder Trial Proposals</h3>
              {adminSummary.stakeholderProposals.map((proposal) => (
                <article key={proposal.id} className="rounded-md border border-slate-200 bg-mist p-4">
                  <p className="font-bold text-navy">{proposal.trialTitle}</p>
                  <p className="text-sm text-slate-600">
                    {proposal.organization} - {proposal.email}
                  </p>
                  <span className="mt-3 inline-flex rounded-full bg-teal/10 px-3 py-1 text-sm font-bold text-teal">{proposal.status}</span>
                </article>
              ))}
              {adminSummary.trialApprovals.map((proposal) => (
                <article key={proposal.id} className="rounded-md border border-slate-200 bg-mist p-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="font-bold text-navy">{proposal.title}</p>
                    <p className="text-sm text-slate-600">
                      Pharma Company - {proposal.pharmaEmail}
                    </p>
                    <span className="mt-3 inline-flex rounded-full bg-teal/10 px-3 py-1 text-sm font-bold text-teal">{proposal.status}</span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmAction({
                          title: "Reject trial proposal?",
                          description: `Mark "${proposal.title}" as Rejected so Pharma can see the decision and revise or resubmit.`,
                          confirmLabel: "Reject Proposal",
                          destructive: true,
                          onConfirm: async () => {
                            try {
                              await rejectTrial(proposal.id);
                              showToast("Trial proposal marked as rejected.", "success");
                              refreshAdminSummary();
                              await refreshTrials();
                            } catch {
                              showToast("Failed to reject trial.", "error");
                            }
                          },
                        })
                      }
                      className="rounded bg-red-50 border border-red-200 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100"
                    >
                      Reject
                    </button>
                    <button type="button" onClick={async () => {
                      try {
                        await approveTrial(proposal.id);
                        showToast("Trial approved and added to global registry.", "success");
                        refreshAdminSummary();
                        await refreshTrials();
                      } catch (e) {
                        showToast("Failed to approve trial.", "error");
                      }
                    }} className="rounded bg-teal px-3 py-1.5 text-xs font-bold text-white hover:bg-navy">
                      Approve Trial
                    </button>
                  </div>
                </article>
              ))}
              {adminSummary.stakeholderProposals.length === 0 && adminSummary.trialApprovals.length === 0 && <p className="rounded-md bg-mist p-4 text-slate-700">No stakeholder trial proposals found.</p>}
            </div>
            
                </div>
              </div>
            </section>
          </div>
        )}

        {activeTab === "research_drugs" && (
          <div className="container-page py-10">
            <SectionHeader
              title="Drugs for Research"
              description="Review drugs proposed by Pharma companies for CRO collaboration."
            />
            <div className="mt-8 space-y-6">
              {pendingResearchDrugs.map((drug) => (
                <div key={drug.id} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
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
                        onClick={() =>
                          setConfirmAction({
                            title: "Approve drug for CRO research?",
                            description: `"${drug.drug_name}" will be opened to verified CROs for bidding and locked out of the Public Trial track.`,
                            confirmLabel: "Approve for Research",
                            onConfirm: () => handleApproveResearchDrug(drug.id, "Approved for Research"),
                          })
                        }
                      >
                        <CheckCircle2 className="h-4 w-4" /> Approve
                      </button>
                      <button
                        className="flex w-full min-w-[120px] items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-bold text-red-700 hover:bg-red-100"
                        onClick={() =>
                          setConfirmAction({
                            title: "Reject research drug proposal?",
                            description: `"${drug.drug_name}" will be marked Rejected so Pharma can edit and resubmit.`,
                            confirmLabel: "Reject Drug",
                            destructive: true,
                            onConfirm: () => handleApproveResearchDrug(drug.id, "Rejected"),
                          })
                        }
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
          <AdminUsersAndApprovals
            adminSummary={adminSummary}
            loading={adminDataLoading}
            onRefresh={refreshAdminSummary}
            renderVerificationCard={renderVerificationCard}
            onViewDocument={handleViewDocument}
            onDownloadDocument={handleDownloadDocument}
          />
        )}

        {activeTab === "workshops" && (
          <AdminWorkshops onCountsChange={setPendingWorkshopsBadge} />
        )}

        {activeTab === "memberships" && (
          <div className="container-page min-w-0 space-y-6 py-8">
            <div className="rounded-2xl border border-[#D7E3EC] bg-white p-6 shadow-xs">
              <p className="text-xs font-bold uppercase tracking-wider text-[#008F8A]">Public Inquiries</p>
              <h2 className="mt-1 font-serif text-2xl font-medium text-[#0B2E59]">Express Interest Inbox</h2>
              <p className="mt-1 text-xs text-[#5B7083]">
                All submissions from the public Express Interest form appear here.
              </p>

              <div className="mt-6 space-y-3">
                {adminSummary.messages.map((item) => (
                  <article key={`msg-${item.id}`} className="rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-[#0B2E59]">{item.name}</h3>
                          <span className="rounded-full bg-[#E4F8F6] px-2.5 py-0.5 text-[10px] font-bold text-[#006B6E]">
                            {item.queryType || "General Inquiry"}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              item.status === "Resolved"
                                ? "bg-emerald-100 text-emerald-800"
                                : item.status === "Reviewed"
                                  ? "bg-blue-100 text-blue-800"
                                  : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {item.status || "New"}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#5B7083]">
                          {item.email}
                          {item.organization ? ` · ${item.organization}` : ""}
                          {item.createdAt ? ` · ${new Date(item.createdAt).toLocaleDateString("en-IN")}` : ""}
                        </p>
                        {item.message && (
                          <p className="mt-2.5 rounded-lg border border-[#D7E3EC]/70 bg-white p-3 text-xs leading-relaxed text-[#42576A]">
                            {item.message}
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {item.status !== "Reviewed" && item.status !== "Resolved" && (
                          <button
                            type="button"
                            onClick={() => void updateInquiryStatus(item.id, "Reviewed")}
                            className="focus-ring rounded-xl border border-[#D7E3EC] bg-white px-3 py-1.5 text-xs font-bold text-[#0B2E59] hover:bg-[#EEF7F8]"
                          >
                            Mark Reviewed
                          </button>
                        )}
                        {item.status !== "Resolved" && (
                          <button
                            type="button"
                            onClick={() => void updateInquiryStatus(item.id, "Resolved")}
                            className="focus-ring inline-flex items-center gap-1.5 rounded-xl bg-[#00A7A0] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#008F8A]"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Resolve
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmAction({
                              title: "Delete inquiry?",
                              description: `Remove the Express Interest message from ${item.name}?`,
                              confirmLabel: "Delete",
                              destructive: true,
                              onConfirm: () => removeInquiry(item.id),
                            })
                          }
                          className="focus-ring rounded-xl border border-red-200 bg-white px-2.5 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50"
                          aria-label={`Delete inquiry from ${item.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
                {adminSummary.messages.length === 0 && (
                  <p className="rounded-xl border border-dashed border-[#D7E3EC] bg-[#F5F9FC] p-10 text-center text-xs text-[#5B7083]">
                    No Express Interest inquiries yet.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === "enrollments" && (
          <div className="animate-in fade-in duration-300 pt-8">
            <section className="py-8">
              <div className="container-page">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-extrabold text-navy">Clinical suitability review</h2>
                    <p className="text-slate-500">Make the final clinical decision by reviewing the patient's medical data, the connected doctor's verification, and the trial fit. Approved cases then go to Pharma for formal acceptance.</p>
                  </div>
                </div>

                <div className="mb-12 grid gap-6">
                  {pendingEnrollments.length === 0 ? (
                    <div className="contrast-panel rounded-md border border-slate-200 bg-white p-8 text-center shadow-sm">
                      <p className="text-slate-500">No pending patient applications to review.</p>
                    </div>
                  ) : (
                    pendingEnrollments.map((app) => (
                      <div key={app.id} className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
                        <div className="flex flex-col lg:flex-row gap-6 justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="text-xs font-bold uppercase tracking-wider text-teal">Trial:</span>
                              <span className="text-sm font-bold text-navy">{app.trialTitle}</span>
                            </div>
                            
                            <h3 className="text-xl font-bold text-navy mb-4">{app.patientName}</h3>
                            
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-md border border-slate-100 mb-4 text-sm">
                              <div><span className="block text-slate-500 font-bold mb-1">Age</span>{app.age}</div>
                              <div><span className="block text-slate-500 font-bold mb-1">Gender</span>{app.gender}</div>
                              <div><span className="block text-slate-500 font-bold mb-1">Cancer Type</span>{app.cancerType}</div>
                              <div><span className="block text-slate-500 font-bold mb-1">Stage</span>{app.cancerStage}</div>
                              <div className="col-span-2"><span className="block text-slate-500 font-bold mb-1">Biomarkers</span>{app.biomarkers || "None"}</div>
                              <div className="col-span-2"><span className="block text-slate-500 font-bold mb-1">ECOG Status</span>{app.performanceStatus}</div>
                              <div className="col-span-4"><span className="block text-slate-500 font-bold mb-1">Prior Treatments</span>{app.priorTreatments || "None"}</div>
                              <div className="col-span-4"><span className="block text-slate-500 font-bold mb-1">Patient Phone</span>{app.patientPhone || "Not provided"}</div>
                            </div>
                            
                            {app.medicalHistoryDoc && (
                              <div className="mb-4">
                                <a href={app.medicalHistoryDoc} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm font-bold text-teal hover:text-emerald-600 underline">
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"></path></svg>
                                  View Medical History Document
                                </a>
                              </div>
                            )}
                            {app.patientProfileDocument && app.patientProfileDocument !== app.medicalHistoryDoc && (
                              <div className="mb-4">
                                <a href={app.patientProfileDocument} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm font-bold text-teal hover:text-emerald-600 underline">
                                  View patient profile document
                                </a>
                              </div>
                            )}
                            
                            <div>
                              <span className="block text-slate-500 font-bold mb-1 text-sm">Doctor's Clinical Summary</span>
                              <p className="text-sm text-slate-700 bg-white p-3 rounded border border-slate-200">{app.summary}</p>
                            </div>
                            
                            <div className="mt-4 text-sm text-slate-500">
                              <span className="font-bold">Applicant:</span> {app.applicantType} ({app.applicantEmail}) 
                              {app.doctorName && ` | Doctor: ${app.doctorName}`}
                            </div>
                            <div className="mt-4 grid gap-3 rounded-md border border-slate-200 bg-slate-50 p-4 text-sm md:grid-cols-2">
                              <div><span className="block text-xs font-bold uppercase text-slate-500">Patient–doctor connection</span><span className="font-bold text-navy">{app.doctorConnectionStatus}</span></div>
                              <div><span className="block text-xs font-bold uppercase text-slate-500">Doctor verification</span><span className="font-bold text-navy">{app.doctorVerificationStatus}</span></div>
                              <div><span className="block text-xs font-bold uppercase text-slate-500">Hospital</span>{app.doctorHospital}</div>
                              <div><span className="block text-xs font-bold uppercase text-slate-500">Medical registration</span>{app.doctorRegistration}</div>
                            </div>
                          </div>
                          
                          <div className="shrink-0 flex flex-col gap-3 min-w-[150px] text-right">
                            <button
                              disabled={!["Approved", "Accepted"].includes(app.doctorConnectionStatus) || app.doctorVerificationStatus !== "Approved"}
                              title={!["Approved", "Accepted"].includes(app.doctorConnectionStatus) || app.doctorVerificationStatus !== "Approved" ? "A verified doctor and an approved patient connection are required before forwarding to Pharma." : undefined}
                              onClick={() =>
                                setConfirmAction({
                                  title: "Forward patient to Pharma?",
                                  description: `Confirm clinical suitability for ${app.patientName || app.patientEmail} and send to Pharma for final acceptance.`,
                                  confirmLabel: "Forward to Pharma",
                                  onConfirm: async () => {
                                    try {
                                      await updateApplicationStatus(app.id, "Pending Pharma Acceptance", undefined, { email: user?.email || "Admin", role: "admin" });
                                      showToast("Clinical suitability approved. Application sent to the assigned Pharma company for formal acceptance.", "success");
                                      refreshAdminSummary();
                                    } catch {
                                      showToast("Error updating application.", "error");
                                    }
                                  },
                                })
                              }
                              className="focus-ring rounded bg-teal px-4 py-2 font-bold text-white hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-40 w-full"
                            >
                              Final Clinical Approval
                            </button>
                            {(!["Approved", "Accepted"].includes(app.doctorConnectionStatus) || app.doctorVerificationStatus !== "Approved") && (
                              <p className="text-xs text-amber-700">Forwarding is locked until the doctor is verified and the patient connection is approved.</p>
                            )}
                            <button
                              onClick={() =>
                                setConfirmAction({
                                  title: "Reject patient application?",
                                  description: `Reject ${app.patientName || app.patientEmail}'s application for "${app.trialTitle}"? It will not be forwarded to Pharma.`,
                                  confirmLabel: "Reject Application",
                                  destructive: true,
                                  onConfirm: async () => {
                                    try {
                                      await updateApplicationStatus(app.id, "Rejected by Admin", undefined, { email: user?.email || "Admin", role: "admin" });
                                      showToast("Application rejected.", "success");
                                      refreshAdminSummary();
                                    } catch {
                                      showToast("Error updating application.", "error");
                                    }
                                  },
                                })
                              }
                              className="focus-ring rounded border border-red-200 px-4 py-2 font-bold text-red-600 hover:bg-red-50 w-full"
                            >
                              Reject Application
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <h2 className="text-2xl font-extrabold text-navy">Master Enrollment Registry</h2>
                    <p className="text-slate-500">A read-only audit log of all patient applications submitted across the platform.</p>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7A90A3]" aria-hidden="true" />
                      <input
                        type="text"
                        value={enrollmentSearch}
                        onChange={(e) => setEnrollmentSearch(e.target.value)}
                        placeholder="Search patient, trial..."
                        className="form-field h-9 w-full pl-9 text-xs sm:w-52"
                      />
                    </div>
                    <select
                      value={enrollmentStatusFilter}
                      onChange={(e) => setEnrollmentStatusFilter(e.target.value)}
                      className="form-field h-9 text-xs sm:w-44"
                    >
                      <option value="All">All Statuses</option>
                      <option value="Pending Admin Approval">Pending Admin Approval</option>
                      <option value="Pending Pharma Acceptance">Pending Pharma Acceptance</option>
                      <option value="Accepted">Accepted</option>
                      <option value="Submitted">Submitted</option>
                      <option value="Rejected by Admin">Rejected by Admin</option>
                      <option value="Rejected by Pharma">Rejected by Pharma</option>
                      <option value="Withdrawn">Withdrawn</option>
                    </select>
                  </div>
                </div>

                <div className="contrast-panel overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-slate-600">
                      <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="px-6 py-4 font-bold text-navy">Patient</th>
                          <th className="px-6 py-4 font-bold text-navy">Applicant</th>
                          <th className="px-6 py-4 font-bold text-navy">Trial & Pharma</th>
                          <th className="px-6 py-4 font-bold text-navy">Date</th>
                          <th className="px-6 py-4 font-bold text-navy text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {enrollmentRegistry
                          .filter((app: any) => {
                            if (enrollmentStatusFilter !== "All" && app.status !== enrollmentStatusFilter) return false;
                            const q = enrollmentSearch.trim().toLowerCase();
                            if (!q) return true;
                            return [app.patientName, app.patientEmail, app.trialTitle, app.pharmaEmail, app.applicantEmail, app.cancerType]
                              .join(" ")
                              .toLowerCase()
                              .includes(q);
                          })
                          .map((app: any) => (
                          <tr key={app.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-6 py-4">
                              <div className="font-bold text-navy">{app.patientName}</div>
                              <div className="text-xs text-slate-400">{app.patientEmail}</div>
                              <div className="mt-1 text-xs text-teal">{app.cancerType} ({app.cancerStage})</div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="font-bold text-slate-700">{app.applicantType}</div>
                              <div className="text-xs text-slate-500">{app.applicantEmail}</div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="font-bold text-navy max-w-[200px] truncate" title={app.trialTitle}>{app.trialTitle}</div>
                              <div className="text-xs text-slate-500 max-w-[200px] truncate">{app.pharmaEmail}</div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              {new Date(app.createdAt).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-4 text-right">
                              <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${
                                app.status === "Accepted" ? "bg-emerald-100 text-emerald-800" :
                                app.status.startsWith("Rejected") ? "bg-red-100 text-red-800" :
                                app.status === "Withdrawn" ? "bg-slate-100 text-slate-600" :
                                "bg-amber-100 text-amber-800"
                              }`}>
                                {app.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                        {enrollmentRegistry.length === 0 && (
                          <tr>
                            <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                              No patient applications recorded in the registry yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {activeTab === "content" && (
          <div className="animate-in fade-in duration-300 pt-8">
            <section className="py-8">
              <div className="container-page">
                <div className="mx-auto max-w-6xl space-y-8">
                  <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="text-2xl font-bold text-navy">News Management</h2>
                    <p className="mt-2 text-sm text-slate-600">Only administrators can create, edit, or remove public news updates (maximum of three published on the public news page). Workshops and educational sessions are managed under the dedicated <strong>Workshops</strong> tab.</p>
                  </div>

                  <div className="grid gap-8 xl:grid-cols-2">
                    <form onSubmit={saveNews} className="rounded-md border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                      <div className="flex items-center justify-between gap-3"><h3 className="text-lg font-bold text-navy">{editingNewsId ? "Edit news" : "Publish news"}</h3><span className="rounded-full bg-mist px-3 py-1 text-xs font-bold text-slate-700">{cmsNews.filter((item) => item.status === "published").length}/3 published</span></div>
                      <input value={newsForm.title} onChange={(e) => setNewsForm({ ...newsForm, title: e.target.value })} className="form-field" placeholder="News headline" aria-label="News headline" />
                      <input value={newsForm.tagline} onChange={(e) => setNewsForm({ ...newsForm, tagline: e.target.value })} className="form-field" placeholder="Short tagline" aria-label="News tagline" />
                      <textarea value={newsForm.description} onChange={(e) => setNewsForm({ ...newsForm, description: e.target.value })} className="form-field min-h-28" placeholder="Detailed description shown on hover" aria-label="News detailed description" />
                      <div className="grid gap-4 sm:grid-cols-2"><input value={newsForm.category} onChange={(e) => setNewsForm({ ...newsForm, category: e.target.value })} className="form-field" placeholder="Category" aria-label="News category" /><input value={newsForm.date} onChange={(e) => setNewsForm({ ...newsForm, date: e.target.value })} className="form-field" placeholder="Display date (optional)" aria-label="News display date" /></div>
                      <label className="block text-sm font-semibold text-slate-700">Photo <input type="file" accept="image/*" onChange={(e) => setNewsImage(e.target.files?.[0] || null)} className="mt-1 block w-full text-xs" /></label>
                      <div className="flex gap-3"><button disabled={contentSaving} className="focus-ring rounded-md bg-navy px-4 py-2.5 text-sm font-bold text-white hover:bg-teal disabled:opacity-60">{contentSaving ? "Saving..." : editingNewsId ? "Save news" : "Publish news"}</button>{editingNewsId && <button type="button" onClick={resetNewsEditor} className="focus-ring rounded-md border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700">Cancel</button>}</div>
                    </form>

                    <div className="flex flex-col justify-between rounded-md border border-[#BDE9E4] bg-[#E4F8F6]/50 p-6 shadow-sm">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-[#008F8A]">Moved to Workshops</p>
                        <h3 className="mt-1 text-lg font-bold text-[#0B2E59]">Hosting &amp; Approving Workshops</h3>
                        <p className="mt-2 text-sm leading-relaxed text-[#42576A]">
                          To ensure every workshop includes its hosting hospital, speaker, target audience, seat capacity, private meeting link, and automatic member notifications, create and manage sessions from the dedicated <strong>Workshops</strong> tab.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab("workshops")}
                        className="focus-ring mt-5 inline-flex w-fit items-center gap-2 rounded-xl bg-[#0B2E59] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#173B5D]"
                      >
                        <CalendarDays className="h-4 w-4 text-[#32C1B8]" aria-hidden="true" />
                        Open Workshops Tab
                      </button>
                    </div>
                  </div>

                  <div className="rounded-md border border-slate-200 bg-white p-6 shadow-sm"><h3 className="text-lg font-bold text-navy">Published news</h3><div className="mt-4 space-y-3">{cmsNews.map((item) => <div key={item.id} className="flex flex-col gap-4 rounded-md border border-slate-200 p-4 sm:flex-row sm:items-start">{item.imageUrl && <img src={item.imageUrl} alt={item.title} className="h-20 w-28 shrink-0 rounded-lg object-cover border border-[#D7E3EC]" />}<div className="min-w-0 flex-1"><p className="font-bold text-navy">{item.title}</p><p className="mt-1 text-sm text-slate-600">{item.tagline}</p><div className="mt-3 flex gap-3"><button type="button" onClick={() => { setEditingNewsId(item.id); setNewsImage(null); setNewsForm({ title: item.title, tagline: item.tagline || "", description: item.description || "", imageUrl: item.imageUrl || "", date: item.date || "", category: item.category || "Consortium update" }); }} className="text-sm font-bold text-teal hover:underline">Edit</button><button type="button" onClick={() => setConfirmAction({ title: "Remove news item?", description: `Delete "${item.title}" from the public News & Events page?`, confirmLabel: "Remove", destructive: true, onConfirm: async () => { try { await deleteCmsNewsItem(item.id); showToast("News item removed.", "success"); await refreshCmsContent(); } catch { showToast("Could not remove news item.", "error"); } } })} className="text-sm font-bold text-red-700 hover:underline">Remove</button></div></div></div>)}{cmsNews.length === 0 && <p className="text-sm text-slate-600">No news published yet.</p>}</div></div>
                </div>
              </div>
            </section>
          </div>
        )}
        </div>
      </div>
      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction?.title || ""}
        description={confirmAction?.description || ""}
        confirmLabel={confirmAction?.confirmLabel || "Confirm"}
        destructive={confirmAction?.destructive}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          const action = confirmAction;
          setConfirmAction(null);
          if (action) void action.onConfirm();
        }}
      />
      <PromptDialog
        open={Boolean(rejectPrompt)}
        title="Reject verification application"
        description={
          rejectPrompt?.kind === "advocate"
            ? "Please provide a reason for rejecting this advocate application."
            : "Please provide a reason for rejecting this stakeholder application."
        }
        placeholder="Reason for rejection..."
        submitLabel="Reject Application"
        onCancel={() => setRejectPrompt(null)}
        onSubmit={(reason) => {
          const target = rejectPrompt;
          setRejectPrompt(null);
          if (!target) return;
          if (target.kind === "advocate") {
            void performAdvocateUpdate(target.id, "Rejected", reason);
          } else {
            void performVerificationUpdate(target.id, "Rejected", reason);
          }
        }}
      />
    </>
  );
}
