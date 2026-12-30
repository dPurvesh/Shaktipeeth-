import { Bell, FlaskConical, Link2, LogOut, Menu, Pencil, Plus, Settings, Trash2, Users, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ConfirmDialog } from "../components/ui/ActionDialog";
import { MemberNotificationsPanel } from "../components/workshops/MemberNotificationsPanel";
import { useApp } from "../context/AppContext";
import {
  fetchStakeholderVerificationStatus,
  fetchPharmaDrugs,
  createPharmaDrug,
  updatePharmaDrug,
  deletePharmaDrug,
  fetchCroPharmaCollaborations,
  fetchCroResearchApplicants,
  updateCollaborationStatus,
  proposeTrial,
  fetchPharmaTrials,
  fetchPharmaApplications,
  updateApplicationStatus,
  proposeDrugForResearch,
  fetchMyPharmaProfile,
  fetchUnreadNotificationsCount,
} from "../lib/supabaseApi";
import { CANCER_TYPES, OTHER_CANCER_LABEL, parseDiagnosisValue, formatDiagnosisForStorage } from "../constants/cancerTypes";

type TabId = "drugs" | "collaborations" | "requests" | "proposals" | "enrollments" | "notifications" | "settings";

const DRUG_PHASES = ["Pre-clinical", "Phase I", "Phase II", "Phase IIb", "Phase III", "Phase IV"];

export function PharmaDashboard() {
  const { user, authLoading, logout, showToast } = useApp();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabId>("drugs");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [drugs, setDrugs] = useState<any[]>([]);
  const [collaborations, setCollaborations] = useState<any[]>([]);

  const [showAddForm, setShowAddForm] = useState(false);
  const [editingDrugId, setEditingDrugId] = useState<string | null>(null);
  const [deletingDrug, setDeletingDrug] = useState<any>(null);
  const [drugForm, setDrugForm] = useState({ drugName: "", therapeuticArea: "", targetIndication: "", mechanismOfAction: "", phase: "Pre-clinical", description: "" });

  const [proposedTrials, setProposedTrials] = useState<any[]>([]);
  const [showProposeForm, setShowProposeForm] = useState(false);
  const [trialForm, setTrialForm] = useState({ drugId: "", title: "", area: "", phase: "Phase I", location: "", state: "", description: "", eligibility: "" });
  const [trialAreaFilter, setTrialAreaFilter] = useState("All");

  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const [pharmaProfile, setPharmaProfile] = useState<any>(null);
  const [bidConfirm, setBidConfirm] = useState<{ bid: any; action: "Accepted" | "Rejected" } | null>(null);
  const [viewingCollab, setViewingCollab] = useState<any>(null);
  const [collabDoctors, setCollabDoctors] = useState<any[]>([]);
  const [loadingCollabDoctors, setLoadingCollabDoctors] = useState(false);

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

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== "Pharma Company") {
      navigate("/stakeholder-portal");
      return;
    }

    async function checkStatus() {
      if (!user) return;
      const status = await fetchStakeholderVerificationStatus(user.email);
      if (status?.toLowerCase() !== "approved") {
        navigate("/stakeholder-dashboard");
      }
    }
    void checkStatus();
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (!user) return;
    fetchPharmaDrugs(user.email).then(setDrugs).catch(console.error);
    fetchCroPharmaCollaborations(user.email, "Pharma Company").then(setCollaborations).catch(console.error);
    fetchPharmaTrials(user.email).then(setProposedTrials).catch(console.error);
    fetchPharmaApplications(user.email).then(setEnrollments).catch(console.error);
    fetchMyPharmaProfile(user.email).then(setPharmaProfile).catch(() => null);
    fetchUnreadNotificationsCount(user.email).then(setUnreadNotifCount).catch(() => 0);
  }, [user]);

  useEffect(() => {
    if (!user?.email) return;
    fetchUnreadNotificationsCount(user.email).then(setUnreadNotifCount).catch(() => 0);
  }, [user?.email, activeTab]);

  // Re-fetch collaborations whenever Pharma opens research or requests tabs
  useEffect(() => {
    if (!user) return;
    if (activeTab === "collaborations" || activeTab === "requests") {
      fetchCroPharmaCollaborations(user.email, "Pharma Company").then(setCollaborations).catch(console.error);
    }
  }, [user, activeTab]);

  const handleAddDrug = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      if (editingDrugId) {
        await updatePharmaDrug(editingDrugId, {
          drugName: drugForm.drugName,
          therapeuticArea: drugForm.therapeuticArea,
          targetIndication: drugForm.targetIndication,
          mechanismOfAction: drugForm.mechanismOfAction,
          phase: drugForm.phase,
          description: drugForm.description,
        });
        showToast("Drug details updated!", "success");
      } else {
        await createPharmaDrug({
          pharmaEmail: user.email,
          companyName: user.name,
          drugName: drugForm.drugName,
          therapeuticArea: drugForm.therapeuticArea,
          targetIndication: drugForm.targetIndication,
          mechanismOfAction: drugForm.mechanismOfAction,
          phase: drugForm.phase,
          description: drugForm.description,
        });
        showToast("Drug added successfully!", "success");
      }
      setShowAddForm(false);
      setEditingDrugId(null);
      setDrugForm({ drugName: "", therapeuticArea: "", targetIndication: "", mechanismOfAction: "", phase: "Pre-clinical", description: "" });
      const updated = await fetchPharmaDrugs(user.email);
      setDrugs(updated);
    } catch (error: any) {
      showToast(error?.message || "Failed to save drug.", "error");
    }
  };

  const openEditDrug = (d: any) => {
    setEditingDrugId(d.id);
    setDrugForm({
      drugName: d.drug_name || "",
      therapeuticArea: d.therapeutic_area || "",
      targetIndication: d.target_indication || "",
      mechanismOfAction: d.mechanism_of_action || "",
      phase: d.phase || "Phase I",
      description: d.description || "",
    });
    setShowAddForm(true);
  };

  const handleDeleteDrug = async (drug: any) => {
    if (!user) return;
    try {
      await deletePharmaDrug(drug.id);
      showToast("Draft drug removed.", "success");
      setDrugs(await fetchPharmaDrugs(user.email));
    } catch (error: any) {
      showToast(error?.message || "Could not delete drug.", "error");
    }
  };

  const openCollabDoctors = async (collab: any) => {
    setViewingCollab(collab);
    setLoadingCollabDoctors(true);
    try {
      setCollabDoctors(await fetchCroResearchApplicants(collab.id));
    } catch {
      showToast("Could not load doctors for this study.", "error");
      setCollabDoctors([]);
    } finally {
      setLoadingCollabDoctors(false);
    }
  };

  const trialAreaOptions = useMemo(() => {
    const set = new Set<string>(CANCER_TYPES as readonly string[]);
    for (const t of proposedTrials) {
      if (t.area && typeof t.area === "string" && t.area.trim()) set.add(t.area.trim());
    }
    return Array.from(set);
  }, [proposedTrials]);

  const handleProposeFromDrug = (d: any) => {
    setTrialForm({
      drugId: d.id,
      title: d.drug_name,
      area: d.therapeutic_area,
      phase: d.phase,
      location: "",
      state: "",
      description: d.description,
      eligibility: "",
    });
    setActiveTab("proposals");
    setShowProposeForm(true);
  };

  const handleProposeForResearch = async (drugId: string) => {
    try {
      await proposeDrugForResearch(drugId);
      showToast("Drug proposed for research. Awaiting Admin approval.", "success");
      if (user) {
        const updated = await fetchPharmaDrugs(user.email);
        setDrugs(updated);
      }
    } catch (error: any) {
      showToast(error?.message || "Failed to propose drug for research.", "error");
    }
  };

  const handleStatus = async (id: string, status: "Accepted" | "Rejected") => {
    try {
      await updateCollaborationStatus(id, status);
      showToast(`Request ${status.toLowerCase()}`, "success");
      if (user) {
        const updated = await fetchCroPharmaCollaborations(user.email, "Pharma Company");
        setCollaborations(updated);
      }
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Failed to update status", "error");
    }
  };

  const handleEnrollmentDecision = async (id: string, status: "Accepted" | "Rejected by Pharma") => {
    if (!user) return;
    try {
      await updateApplicationStatus(id, status, undefined, { email: user.email, role: "pharma" });
      showToast(status === "Accepted" ? "Patient application approved. The doctor has been notified." : "Patient application declined.", "success");
      setEnrollments(await fetchPharmaApplications(user.email));
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not update the patient application.", "error");
    }
  };

  const handleProposeTrial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      await proposeTrial({
        drugId: trialForm.drugId || null,
        title: trialForm.title,
        area: trialForm.area,
        phase: trialForm.phase,
        location: trialForm.location,
        state: trialForm.state,
        sponsorType: "Pharma/Biotech",
        sponsor: user.name,
        principalInvestigator: "Pending Assignment",
        description: trialForm.description,
        fullDescription: trialForm.description,
        eligibility: trialForm.eligibility,
        proposerEmail: user.email,
      });
      showToast("Trial proposed successfully! Awaiting Admin verification.", "success");
      setShowProposeForm(false);
      setTrialForm({ drugId: "", title: "", area: "", phase: "Phase I", location: "", state: "", description: "", eligibility: "" });
      const updated = await fetchPharmaTrials(user.email);
      setProposedTrials(updated);
    } catch (error: any) {
      showToast(error?.message || "Failed to propose trial.", "error");
    }
  };

  const pendingRequests = collaborations.filter(c => c.status === "Pending" && c.initiated_by === "CRO");
  const activeCollabs = collaborations.filter(c => c.status === "Accepted");
  const pendingEnrollmentsCount = enrollments.filter(e => e.status === "Pending Pharma Acceptance").length;

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F9FC] text-sm font-semibold text-[#0B2E59]">
        Loading Pharma Dashboard...
      </div>
    );
  }

  if (!user) return null;

  const navItems: { id: TabId; label: string; icon: any; badge?: number }[] = [
    { id: "drugs", label: "My Drugs", icon: FlaskConical },
    { id: "collaborations", label: "Active Research", icon: Link2 },
    { id: "requests", label: "Inbound Requests", icon: Users, badge: pendingRequests.length },
    { id: "proposals", label: "Trial Proposals", icon: Plus },
    { id: "enrollments", label: "Patient Enrollments", icon: Users, badge: pendingEnrollmentsCount },
    { id: "notifications", label: "Notifications", icon: Bell, badge: unreadNotifCount },
    { id: "settings", label: "Profile Settings", icon: Settings },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-[#F5F9FC]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between border-b border-[#D7E3EC] bg-white px-4 sm:px-6 shadow-xs">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open pharma navigation menu"
            className="focus-ring grid h-9 w-9 place-items-center rounded-lg border border-[#D7E3EC] bg-[#F8FBFD] text-[#0B2E59] hover:bg-[#EEF7F8] lg:hidden"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="flex items-center gap-3 cursor-pointer group" onClick={() => navigate("/")}>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEF7F8] text-[#008F8A] transition-colors group-hover:bg-[#00A7A0] group-hover:text-[#FFFFFF]">
              <FlaskConical className="h-5 w-5 stroke-[1.75]" />
            </div>
            <div className="hidden sm:block">
              <span className="block font-serif text-base font-medium text-[#0B2E59] leading-tight">Shaktipeeth</span>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#008F8A]">Biopharma Sponsor Portal</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-xs font-medium text-[#0B2E59]">{user.name}</p>
            <p className="text-[11px] text-[#5B7083]">{user.email}</p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF7F8] text-xs font-medium text-[#0B2E59] border border-[#D7E3EC]">
            {user.name.charAt(0)}
          </div>
        </div>
      </header>

      {/* Mobile slide-out drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-[#0B2E59]/40 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
          <aside role="dialog" aria-modal="true" aria-label="Pharma navigation menu" className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-modal">
            <div className="flex items-center justify-between border-b border-[#D7E3EC] px-4 py-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#008F8A]">Biopharma Sponsor</p>
                <p className="truncate text-sm font-bold text-[#0B2E59]">{user.name}</p>
              </div>
              <button type="button" onClick={() => setSidebarOpen(false)} aria-label="Close pharma navigation menu" className="focus-ring grid h-8 w-8 place-items-center rounded-lg border border-[#D7E3EC] text-[#5B7083] hover:text-[#0B2E59]">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-xs font-medium transition-colors ${
                    activeTab === item.id
                      ? "bg-[#F8FBFD] border border-[#D7E3EC] text-[#0B2E59] shadow-xs"
                      : "text-[#5B7083] hover:bg-[#F8FBFD] hover:text-[#0B2E59]"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <item.icon className={`h-4 w-4 stroke-[1.75] ${activeTab === item.id ? "text-[#008F8A]" : "text-[#5B7083]"}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && item.badge > 0 ? (
                    <span className="rounded-full bg-[#00A7A0] px-2 py-0.5 text-[10px] font-bold text-white">{item.badge}</span>
                  ) : null}
                </button>
              ))}
            </nav>
            <div className="border-t border-[#D7E3EC]/80 p-4">
              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  void logout();
                  navigate("/stakeholder-portal");
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#5B7083] transition-colors hover:bg-[#A64B44]/10 hover:text-[#A64B44]"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-64 border-r border-[#D7E3EC] bg-white hidden lg:flex lg:flex-col shrink-0 relative z-10">
          <div className="flex items-center px-5 py-5 border-b border-[#D7E3EC]/80">
            <div className="h-8 w-8 rounded-lg bg-[#EEF7F8] flex items-center justify-center mr-2.5 text-[#008F8A]">
              <FlaskConical className="h-4 w-4 stroke-[1.75]" />
            </div>
            <div>
              <h2 className="text-xs font-semibold text-[#0B2E59] leading-tight">Biopharma Sponsor</h2>
              <p className="text-[10px] text-[#5B7083]">Therapeutic Pipeline</p>
            </div>
          </div>
          <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  activeTab === item.id
                    ? "bg-[#F8FBFD] border border-[#D7E3EC] text-[#0B2E59] shadow-xs"
                    : "text-[#5B7083] hover:bg-[#F8FBFD] hover:text-[#0B2E59]"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <item.icon className={`h-4 w-4 stroke-[1.75] ${activeTab === item.id ? "text-[#008F8A]" : "text-[#5B7083]"}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge && item.badge > 0 ? (
                  <span className="rounded-full bg-[#00A7A0] px-2 py-0.5 text-[10px] font-bold text-white">{item.badge}</span>
                ) : null}
              </button>
            ))}
          </nav>
          <div className="border-t border-[#D7E3EC]/80 p-4">
            <button
              type="button"
              onClick={() => {
                void logout();
                navigate("/stakeholder-portal");
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#5B7083] transition-colors hover:bg-[#A64B44]/10 hover:text-[#A64B44]"
            >
              <LogOut className="h-4 w-4" /> Sign Out
            </button>
          </div>
        </aside>

        <main className="flex-1 overflow-y-auto p-4 sm:p-8 bg-[#F5F9FC] relative">
          <header className="mb-6 flex items-center justify-between border-b border-[#D7E3EC]/80 pb-4">
            <h1 className="font-serif text-2xl font-medium text-[#0B2E59] tracking-tight flex items-center gap-2.5">
              {activeTab === "drugs" && (
                <>
                  <span className="text-[#008F8A] bg-[#EEF7F8] p-1.5 rounded-lg">
                    <FlaskConical className="h-4 w-4 stroke-[1.75]" />
                  </span>
                  Drug Development Portfolio
                </>
              )}
              {activeTab === "collaborations" && (
                <>
                  <span className="text-[#008F8A] bg-[#EEF7F8] p-1.5 rounded-lg">
                    <Link2 className="h-4 w-4 stroke-[1.75]" />
                  </span>
                  Active Research Collaborations
                </>
              )}
              {activeTab === "requests" && (
                <>
                  <span className="text-[#008F8A] bg-[#EEF7F8] p-1.5 rounded-lg">
                    <Users className="h-4 w-4 stroke-[1.75]" />
                  </span>
                  Inbound CRO Expressions of Interest
                </>
              )}
              {activeTab === "proposals" && (
                <>
                  <span className="text-[#008F8A] bg-[#EEF7F8] p-1.5 rounded-lg">
                    <Plus className="h-4 w-4 stroke-[1.75]" />
                  </span>
                  Clinical Trial Protocols & Proposals
                </>
              )}
              {activeTab === "enrollments" && (
                <>
                  <span className="text-[#008F8A] bg-[#EEF7F8] p-1.5 rounded-lg">
                    <Users className="h-4 w-4 stroke-[1.75]" />
                  </span>
                  Patient Enrollment Applications
                </>
              )}
              {activeTab === "notifications" && (
                <>
                  <span className="text-[#008F8A] bg-[#EEF7F8] p-1.5 rounded-lg">
                    <Bell className="h-4 w-4 stroke-[1.75]" />
                  </span>
                  Notifications &amp; Updates
                </>
              )}
              {activeTab === "settings" && (
                <>
                  <span className="text-[#008F8A] bg-[#EEF7F8] p-1.5 rounded-lg">
                    <Settings className="h-4 w-4 stroke-[1.75]" />
                  </span>
                  Verified Company Profile
                </>
              )}
            </h1>
            {activeTab === "drugs" && (
              <button
                className="flex items-center gap-1.5 rounded-xl bg-[#0B2E59] px-4 py-2 text-xs font-medium text-[#FFFFFF] hover:bg-[#173B5D] transition-colors"
                onClick={() => {
                  setEditingDrugId(null);
                  setDrugForm({ drugName: "", therapeuticArea: "", targetIndication: "", mechanismOfAction: "", phase: "Pre-clinical", description: "" });
                  setShowAddForm(!showAddForm);
                }}
              >
                <Plus className="h-3.5 w-3.5" /> Add Drug Candidate
              </button>
            )}
            {activeTab === "proposals" && (
              <button
                className="flex items-center gap-1.5 rounded-xl bg-[#0B2E59] px-4 py-2 text-xs font-medium text-[#FFFFFF] hover:bg-[#173B5D] transition-colors"
                onClick={() => setShowProposeForm(!showProposeForm)}
              >
                <Plus className="h-3.5 w-3.5" /> Propose Trial
              </button>
            )}
          </header>

        {activeTab === "drugs" && (
          <div className="space-y-6">
            {showAddForm && (
              <form onSubmit={handleAddDrug} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="mb-4 text-lg font-bold text-navy">{editingDrugId ? "Edit Saved Drug" : "Add New Drug in Pipeline"}</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="block"><span className="form-label">Drug Name</span>
                    <input required className="form-field" value={drugForm.drugName} onChange={e => setDrugForm({...drugForm, drugName: e.target.value})} />
                  </label>
                  <div className="grid grid-cols-2 gap-4 block">
                    <label className="block">
                      <span className="form-label">Therapeutic Area</span>
                      {(() => {
                        const parsed = parseDiagnosisValue(drugForm.therapeuticArea);
                        return (
                          <>
                            <select
                              required
                              className="form-field"
                              value={parsed.selectedOption}
                              onChange={(e) => {
                                const val = e.target.value;
                                setDrugForm({
                                  ...drugForm,
                                  therapeuticArea: formatDiagnosisForStorage(val, parsed.customText),
                                });
                              }}
                            >
                              <option value="">Select Cancer Type</option>
                              {parsed.isLegacy && (
                                <option value={parsed.selectedOption}>
                                  {parsed.selectedOption} (Custom)
                                </option>
                              )}
                              {CANCER_TYPES.map((item) => (
                                <option key={item} value={item}>{item}</option>
                              ))}
                            </select>
                            {parsed.isOther && (
                              <input
                                type="text"
                                className="form-field mt-2 text-sm"
                                placeholder="Please specify cancer type..."
                                value={parsed.customText}
                                onChange={(e) => {
                                  setDrugForm({
                                    ...drugForm,
                                    therapeuticArea: formatDiagnosisForStorage(OTHER_CANCER_LABEL, e.target.value),
                                  });
                                }}
                              />
                            )}
                          </>
                        );
                      })()}
                    </label>
                    <label className="block"><span className="form-label">Target Indication (Optional)</span>
                      <input className="form-field" placeholder="e.g. NSCLC" value={drugForm.targetIndication} onChange={e => setDrugForm({...drugForm, targetIndication: e.target.value})} />
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-4 block">
                    <label className="block"><span className="form-label">Trial Phase</span>
                      <select className="form-field" value={drugForm.phase} onChange={e => setDrugForm({...drugForm, phase: e.target.value})}>
                        {!DRUG_PHASES.includes(drugForm.phase) && <option value={drugForm.phase}>{drugForm.phase}</option>}
                        {DRUG_PHASES.map((p) => <option key={p} value={p}>{p}</option>)}
                      </select>
                    </label>
                    <label className="block"><span className="form-label">Mechanism of Action (Optional)</span>
                      <input className="form-field" placeholder="e.g. EGFR inhibitor" value={drugForm.mechanismOfAction} onChange={e => setDrugForm({...drugForm, mechanismOfAction: e.target.value})} />
                    </label>
                  </div>
                  <label className="block md:col-span-2"><span className="form-label">Description</span>
                    <textarea required className="form-field" rows={3} value={drugForm.description} onChange={e => setDrugForm({...drugForm, description: e.target.value})} />
                  </label>
                </div>
                <div className="mt-4 flex justify-end gap-3">
                  <button type="button" className="rounded-md border border-slate-300 px-4 py-2 font-bold text-navy hover:bg-slate-100" onClick={() => { setShowAddForm(false); setEditingDrugId(null); }}>Cancel</button>
                  <button type="submit" className="rounded-md bg-teal px-4 py-2 font-bold text-white hover:bg-teal/90">{editingDrugId ? "Save Changes" : "Save Drug"}</button>
                </div>
              </form>
            )}

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {drugs.map(d => (
                <div key={d.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-navy">{d.drug_name}</h4>
                      <p className="text-sm text-slate-500">
                        {d.therapeutic_area}
                        {d.target_indication && ` • ${d.target_indication}`}
                      </p>
                      {d.mechanism_of_action && (
                        <p className="text-xs text-slate-400 mt-0.5">MoA: {d.mechanism_of_action}</p>
                      )}
                    </div>
                    <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">{d.phase}</span>
                  </div>
                  <p className="mt-3 text-sm text-slate-600 line-clamp-3">{d.description}</p>
                  <div className="mt-4">
                    {(() => {
                      const existingTrial = proposedTrials.find(t => (t.drug_id && t.drug_id === d.id) || t.title === d.drug_name);
                      const isInTrialTrack = Boolean(
                        existingTrial && (existingTrial.approval_status === "Pending" || existingTrial.approval_status === "Approved")
                      );
                      const isInResearchTrack = d.status === "Pending Approval" || d.status === "Approved for Research";

                      if (isInTrialTrack && existingTrial) {
                        return (
                          <div className="w-full space-y-1">
                            <span
                              className={`block w-full rounded-lg px-3 py-2 text-center text-xs font-bold ${
                                existingTrial.approval_status === "Approved"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              Public Trial · {existingTrial.approval_status === "Approved" ? "Live" : "Pending Admin"}
                            </span>
                            <p className="text-center text-[10px] text-[#5B7083]">
                              Locked to Public Trial track
                            </p>
                          </div>
                        );
                      }

                      if (isInResearchTrack) {
                        return (
                          <div className="w-full space-y-1">
                            <span
                              className={`block w-full rounded-lg px-3 py-2 text-center text-xs font-bold ${
                                d.status === "Approved for Research"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              CRO Research · {d.status === "Approved for Research" ? "Open for CROs" : "Pending Admin"}
                            </span>
                            <p className="text-center text-[10px] text-[#5B7083]">
                              Locked to CRO Research track
                            </p>
                          </div>
                        );
                      }

                      return (
                        <div className="flex w-full flex-col gap-2">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5B7083]">
                            Choose one track
                          </p>
                          {(d.status === "Rejected" || existingTrial?.approval_status === "Rejected") && (
                            <p className="rounded-lg bg-red-50 px-2.5 py-1.5 text-[11px] font-medium text-red-700">
                              Previous submission was rejected — you may revise and resubmit.
                            </p>
                          )}
                          <button
                            type="button"
                            onClick={() => handleProposeFromDrug(d)}
                            className="block w-full rounded-lg bg-[#00A7A0]/10 px-3 py-2 text-center text-xs font-bold text-[#006B6E] transition-colors hover:bg-[#00A7A0]/20"
                          >
                            Propose as Public Trial
                          </button>
                          <button
                            type="button"
                            onClick={() => handleProposeForResearch(d.id)}
                            className="block w-full rounded-lg bg-[#0B2E59] px-3 py-2 text-center text-xs font-bold text-white transition-colors hover:bg-[#173B5D]"
                          >
                            Propose for Research (CROs)
                          </button>
                          <div className="flex gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => openEditDrug(d)}
                              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-[#D7E3EC] bg-[#F8FBFD] px-2.5 py-1.5 text-[11px] font-semibold text-[#0B2E59] hover:bg-[#EEF7F8]"
                            >
                              <Pencil className="h-3 w-3" aria-hidden="true" /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingDrug(d)}
                              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" /> Delete
                            </button>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              ))}
              {drugs.length === 0 && !showAddForm && <div className="col-span-full py-12 text-center text-slate-500">No drugs added yet.</div>}
            </div>
          </div>
        )}

        {activeTab === "requests" && (
          <div className="space-y-6">
            {(() => {
              const groupedRequests = pendingRequests.reduce((acc: Record<string, any[]>, curr: any) => {
                const key = curr.drug_name || "Investigational Drug";
                if (!acc[key]) acc[key] = [];
                acc[key].push(curr);
                return acc;
              }, {});

              const drugKeys = Object.keys(groupedRequests);

              if (drugKeys.length === 0) {
                return <div className="py-12 text-center text-slate-500">No pending CRO requests.</div>;
              }

              return drugKeys.map((drugName) => {
                const bids = groupedRequests[drugName];
                return (
                  <div key={drugName} className="rounded-2xl border border-[#D7E3EC] bg-white p-6 shadow-xs">
                    <div className="flex items-center justify-between border-b border-[#D7E3EC]/80 pb-3 mb-4">
                      <div>
                        <h3 className="font-serif text-lg font-medium text-[#0B2E59]">{drugName}</h3>
                        <p className="text-xs text-[#008F8A] font-medium">
                          {bids.length} competing CRO proposal{bids.length > 1 ? "s" : ""} awaiting your selection
                        </p>
                      </div>
                      <span className="rounded-full bg-[#EEF7F8] px-3 py-1 text-xs font-semibold text-[#0B2E59]">
                        Comparing {bids.length} Bid{bids.length > 1 ? "s" : ""}
                      </span>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      {bids.map((r: any) => (
                        <div key={r.id} className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h4 className="font-bold text-navy text-sm">{r.cro_company_name || r.company_name || r.cro_email}</h4>
                                <p className="text-xs text-slate-500">{r.cro_email}</p>
                                {r.created_at && (
                                  <p className="mt-0.5 text-[10px] text-slate-400">
                                    Submitted {new Date(r.created_at).toLocaleDateString("en-IN")}
                                  </p>
                                )}
                              </div>
                              <span className="rounded-full bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 text-[10px] font-bold">
                                Pending
                              </span>
                            </div>

                            <p className="mt-3 text-xs italic text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                              "{r.message}"
                            </p>

                            <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-bold text-slate-700">
                              <div className="bg-[#F8FBFD] p-2 rounded border border-[#D7E3EC]/80">
                                <span className="block text-[10px] text-slate-400 uppercase font-semibold">Doctors</span>
                                <span>{r.number_of_doctors || 1} Investigators</span>
                              </div>
                              <div className="bg-[#F8FBFD] p-2 rounded border border-[#D7E3EC]/80">
                                <span className="block text-[10px] text-slate-400 uppercase font-semibold">Proposed Budget</span>
                                <span className="text-[#008F8A]">{r.proposed_budget || "Not specified"}</span>
                              </div>
                            </div>
                          </div>

                          <div className="mt-4 flex gap-2 pt-3 border-t border-slate-100">
                            <button
                              type="button"
                              className="flex-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50 transition-colors"
                              onClick={() => setBidConfirm({ bid: r, action: "Rejected" })}
                            >
                              Reject Bid
                            </button>
                            <button
                              type="button"
                              className="flex-1 rounded-lg bg-teal px-3 py-1.5 text-xs font-bold text-white hover:bg-teal/90 transition-colors shadow-xs"
                              onClick={() => setBidConfirm({ bid: r, action: "Accepted" })}
                            >
                              Accept Bid
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        )}

        {activeTab === "collaborations" && (
          <div className="space-y-5">
            {viewingCollab && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2E59]/40 p-4 backdrop-blur-xs">
                <div className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#D7E3EC] bg-white shadow-xl">
                  <div className="flex items-start justify-between gap-3 border-b border-[#D7E3EC] bg-[#F8FBFD] p-5">
                    <div>
                      <h3 className="font-serif text-lg font-medium text-[#0B2E59]">
                        Doctors on {viewingCollab.drug_name}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#5B7083]">
                        CRO Partner: <strong className="text-[#0B2E59]">{viewingCollab.cro_company_name || viewingCollab.cro_email}</strong> · {viewingCollab.accepted_doctor_count ?? 0} of {viewingCollab.number_of_doctors || 1} doctors joined
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setViewingCollab(null)}
                      aria-label="Close doctors list"
                      className="rounded-lg p-1 text-[#5B7083] hover:bg-[#EEF7F8] hover:text-[#0B2E59]"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="flex-1 space-y-3 overflow-y-auto p-5">
                    {loadingCollabDoctors ? (
                      <p className="py-8 text-center text-xs text-[#5B7083]">Loading doctors...</p>
                    ) : collabDoctors.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-[#D7E3EC] bg-[#F5F9FC] py-8 text-center text-xs text-[#5B7083]">
                        No doctors have applied to this research collaboration yet.
                      </p>
                    ) : (
                      collabDoctors.map((doc) => (
                        <div key={doc.id} className="rounded-xl border border-[#D7E3EC] bg-white p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <h4 className="text-sm font-bold text-[#0B2E59]">{doc.doctor_name || doc.doctor_email}</h4>
                              <p className="text-xs text-[#5B7083]">{doc.doctor_email}</p>
                              {(doc.specialization || doc.hospital_name) && (
                                <p className="mt-1 text-xs font-medium text-[#008F8A]">
                                  {[doc.specialization, doc.hospital_name].filter(Boolean).join(" · ")}
                                </p>
                              )}
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                doc.status === "Accepted"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : doc.status === "Rejected"
                                    ? "bg-red-100 text-red-700"
                                    : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {doc.status}
                            </span>
                          </div>
                          {doc.notes && <p className="mt-2 rounded-lg bg-[#F5F9FC] p-2.5 text-xs italic text-[#42576A]">"{doc.notes}"</p>}
                        </div>
                      ))
                    )}
                  </div>
                  <div className="flex justify-end border-t border-[#D7E3EC] bg-[#F8FBFD] p-4">
                    <button
                      type="button"
                      onClick={() => setViewingCollab(null)}
                      className="rounded-xl border border-[#D7E3EC] bg-white px-4 py-2 text-xs font-semibold text-[#0B2E59] hover:bg-[#EEF7F8]"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {activeCollabs.map((r) => {
                const target = Math.max(Number(r.number_of_doctors) || 1, 1);
                const accepted = Number(r.accepted_doctor_count) || 0;
                const pending = Number(r.pending_doctor_count) || 0;
                const pct = Math.min(Math.round((accepted / target) * 100), 100);
                return (
                  <div key={r.id} className="flex flex-col justify-between rounded-2xl border border-[#8ED8D2] bg-white p-5 shadow-xs">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E4F8F6] text-[#008F8A]">
                            <Link2 className="h-5 w-5" />
                          </div>
                          <div>
                            <h4 className="font-bold text-[#0B2E59]">{r.drug_name || "Research Study"}</h4>
                            <p className="text-xs font-semibold text-[#008F8A]">{r.cro_company_name || r.cro_email}</p>
                            <p className="text-[11px] text-[#5B7083]">{r.cro_email}</p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          {accepted >= target ? "Team Full" : "Recruiting"}
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                        <div className="rounded-lg border border-[#D7E3EC]/80 bg-[#F8FBFD] p-2.5">
                          <span className="block text-[10px] font-semibold uppercase text-[#5B7083]">Agreed Budget</span>
                          <span className="font-bold text-[#0B2E59]">{r.proposed_budget || "Not specified"}</span>
                        </div>
                        <div className="rounded-lg border border-[#D7E3EC]/80 bg-[#F8FBFD] p-2.5">
                          <span className="block text-[10px] font-semibold uppercase text-[#5B7083]">Target Doctors</span>
                          <span className="font-bold text-[#0B2E59]">{r.number_of_doctors || 1} Investigators</span>
                        </div>
                      </div>

                      <div className="mt-4">
                        <div className="mb-1 flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-[#0B2E59]">{accepted} of {target} doctors joined</span>
                          {pending > 0 && <span className="font-semibold text-amber-700">{pending} waiting review</span>}
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF4F8]">
                          <div className="h-full rounded-full bg-[#00A7A0] transition-all" style={{ width: `${pct}%` }} />
                        </div>
                      </div>

                      {r.assigned_doctors && (
                        <div className="mt-4 rounded-xl border border-[#D7E3EC] bg-[#F5F9FC] p-3">
                          <p className="mb-0.5 text-[10px] font-bold uppercase tracking-wider text-[#5B7083]">Assigned Doctors</p>
                          <p className="text-xs font-semibold text-[#0B2E59]">{r.assigned_doctors}</p>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => void openCollabDoctors(r)}
                      className="mt-4 w-full rounded-xl bg-[#0B2E59] px-4 py-2 text-xs font-bold text-white hover:bg-[#173B5D]"
                    >
                      View Doctors ({accepted + pending})
                    </button>
                  </div>
                );
              })}
              {activeCollabs.length === 0 && (
                <div className="col-span-full rounded-2xl border border-dashed border-[#D7E3EC] bg-white py-12 text-center text-sm text-[#5B7083]">
                  No active research collaborations yet.
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "proposals" && (
          <div className="space-y-6">
            {showProposeForm && (
              <form onSubmit={handleProposeTrial} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="mb-4 text-lg font-bold text-navy">Propose New Clinical Trial</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="block"><span className="form-label">Trial Title</span>
                    <input required className="form-field" value={trialForm.title} onChange={e => setTrialForm({...trialForm, title: e.target.value})} />
                  </label>
                  <label className="block">
                    <span className="form-label">Therapeutic Area</span>
                    {(() => {
                      const parsed = parseDiagnosisValue(trialForm.area);
                      return (
                        <>
                          <select
                            required
                            className="form-field"
                            value={parsed.selectedOption}
                            onChange={(e) => {
                              const val = e.target.value;
                              setTrialForm({
                                ...trialForm,
                                area: formatDiagnosisForStorage(val, parsed.customText),
                              });
                            }}
                          >
                            <option value="">Select Cancer Type</option>
                            {parsed.isLegacy && (
                              <option value={parsed.selectedOption}>
                                {parsed.selectedOption} (Custom)
                              </option>
                            )}
                            {CANCER_TYPES.map((item) => (
                              <option key={item} value={item}>{item}</option>
                            ))}
                          </select>
                          {parsed.isOther && (
                            <input
                              type="text"
                              className="form-field mt-2 text-sm"
                              placeholder="Please specify cancer type..."
                              value={parsed.customText}
                              onChange={(e) => {
                                setTrialForm({
                                  ...trialForm,
                                  area: formatDiagnosisForStorage(OTHER_CANCER_LABEL, e.target.value),
                                });
                              }}
                            />
                          )}
                        </>
                      );
                    })()}
                  </label>
                  <label className="block"><span className="form-label">Trial Phase</span>
                    <select className="form-field" value={trialForm.phase} onChange={e => setTrialForm({...trialForm, phase: e.target.value})}>
                      <option>Phase I</option><option>Phase II</option><option>Phase IIb</option><option>Phase III</option><option>Phase IV</option>
                    </select>
                  </label>
                  <label className="block"><span className="form-label">Location (City)</span>
                    <input required className="form-field" value={trialForm.location} onChange={e => setTrialForm({...trialForm, location: e.target.value})} />
                  </label>
                  <label className="block"><span className="form-label">State</span>
                    <input required className="form-field" value={trialForm.state} onChange={e => setTrialForm({...trialForm, state: e.target.value})} />
                  </label>
                  <label className="block md:col-span-2"><span className="form-label">Description</span>
                    <textarea required className="form-field" rows={3} value={trialForm.description} onChange={e => setTrialForm({...trialForm, description: e.target.value})} />
                  </label>
                  <label className="block md:col-span-2"><span className="form-label">Eligibility Criteria</span>
                    <textarea required className="form-field" rows={2} value={trialForm.eligibility} onChange={e => setTrialForm({...trialForm, eligibility: e.target.value})} />
                  </label>
                </div>
                <div className="mt-4 flex justify-end gap-3">
                  <button type="button" className="rounded-md border border-slate-300 px-4 py-2 font-bold text-navy hover:bg-slate-100" onClick={() => setShowProposeForm(false)}>Cancel</button>
                  <button type="submit" className="rounded-md bg-teal px-4 py-2 font-bold text-white hover:bg-teal/90">Submit for Verification</button>
                </div>
              </form>
            )}

            <div className="flex items-center justify-between gap-4 flex-wrap bg-white p-4 rounded-xl border border-slate-200">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-navy">Filter by Area:</span>
                <select
                  value={trialAreaFilter}
                  onChange={(e) => setTrialAreaFilter(e.target.value)}
                  className="form-field max-w-xs py-1.5 text-sm"
                >
                  <option value="All">All Therapeutic Areas</option>
                  {trialAreaOptions.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Showing {proposedTrials.filter(t => trialAreaFilter === "All" || t.area === trialAreaFilter).length} of {proposedTrials.length} trials
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {proposedTrials
                .filter(t => trialAreaFilter === "All" || t.area === trialAreaFilter)
                .map(t => (
                <div key={t.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-navy">{t.title}</h4>
                      <p className="text-sm text-slate-500">{t.area}</p>
                    </div>
                    <span className={`rounded-full px-2 py-1 text-xs font-semibold ${t.approval_status === "Approved" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                      {t.approval_status}
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-slate-600 line-clamp-3">{t.description}</p>
                  <div className="mt-4 text-xs font-bold text-slate-400">
                    Phase: {t.phase} | Location: {t.location}
                  </div>
                </div>
              ))}
              {proposedTrials.length === 0 && !showProposeForm && <div className="col-span-full py-12 text-center text-slate-500">No trials proposed yet.</div>}
            </div>
          </div>
        )}
      {activeTab === "enrollments" && (
        <div className="animate-in fade-in duration-300 space-y-8">
          <div className="rounded-2xl border border-[#D7E3EC] bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-[#0B2E59]">Patient Enrollments</h2>
            <p className="mt-1 text-sm text-[#5B7083]">
              Review Admin-verified patient applications for your clinical trials. You see the patient, treating doctor, hospital, and full clinical eligibility summary before deciding.
            </p>
          </div>

          {enrollments.filter(app => app.status === "Pending Pharma Acceptance").length > 0 && (
            <section>
              <h3 className="mb-4 text-lg font-bold text-[#0B2E59]">
                Awaiting Your Decision ({enrollments.filter(app => app.status === "Pending Pharma Acceptance").length})
              </h3>
              <div className="grid gap-4">
                {enrollments.filter(app => app.status === "Pending Pharma Acceptance").map((app) => (
                  <article key={app.id} className="rounded-2xl border border-amber-200 bg-amber-50/40 p-6 shadow-sm">
                    <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                      <div className="flex-1 space-y-4">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider text-[#008F8A]">Admin Verified · {app.trialTitle}</p>
                          <h4 className="mt-1 text-xl font-bold text-[#0B2E59]">{app.patientName || "Not provided"}</h4>
                          <p className="text-xs text-[#5B7083]">{app.patientEmail}</p>
                        </div>
                        <div className="grid grid-cols-2 gap-3 rounded-xl border border-amber-200/70 bg-white p-4 text-xs sm:grid-cols-4">
                          <div><span className="block text-[10px] font-bold uppercase text-[#5B7083]">Cancer Type</span><span className="font-semibold text-[#0B2E59]">{app.cancerType || "Not provided"}</span></div>
                          <div><span className="block text-[10px] font-bold uppercase text-[#5B7083]">Stage</span><span className="font-semibold text-[#0B2E59]">{app.cancerStage || "Not provided"}</span></div>
                          <div><span className="block text-[10px] font-bold uppercase text-[#5B7083]">Age / Gender</span><span className="font-semibold text-[#0B2E59]">{[app.age, app.gender].filter(Boolean).join(" · ") || "Not provided"}</span></div>
                          <div><span className="block text-[10px] font-bold uppercase text-[#5B7083]">ECOG Status</span><span className="font-semibold text-[#0B2E59]">{app.performanceStatus || "Not provided"}</span></div>
                          <div className="col-span-2"><span className="block text-[10px] font-bold uppercase text-[#5B7083]">Treating Doctor</span><span className="font-semibold text-[#0B2E59]">{app.doctorName || app.applicantEmail}</span>{app.doctorContact && <span className="block text-[11px] text-[#5B7083]">{app.doctorContact}</span>}</div>
                          <div className="col-span-2"><span className="block text-[10px] font-bold uppercase text-[#5B7083]">Hospital</span><span className="font-semibold text-[#0B2E59]">{app.hospitalName || "Not specified"}</span></div>
                          <div className="col-span-2"><span className="block text-[10px] font-bold uppercase text-[#5B7083]">Biomarkers</span><span className="font-semibold text-[#0B2E59]">{app.biomarkers || "None"}</span></div>
                          <div className="col-span-2"><span className="block text-[10px] font-bold uppercase text-[#5B7083]">Prior Treatments</span><span className="font-semibold text-[#0B2E59]">{app.priorTreatments || "None"}</span></div>
                        </div>
                        {app.summary && (
                          <div className="rounded-xl border border-[#D7E3EC] bg-white p-3.5 text-xs text-[#42576A]">
                            <span className="mb-1 block text-[10px] font-bold uppercase text-[#5B7083]">Doctor's Clinical Summary</span>
                            <p>{app.summary}</p>
                          </div>
                        )}
                      </div>
                      <div className="flex shrink-0 gap-2.5 lg:flex-col">
                        <button onClick={() => void handleEnrollmentDecision(app.id, "Accepted")} className="rounded-xl bg-[#00A7A0] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#008F8A]">Approve</button>
                        <button onClick={() => void handleEnrollmentDecision(app.id, "Rejected by Pharma")} className="rounded-xl border border-red-200 bg-white px-5 py-2.5 text-xs font-bold text-red-700 hover:bg-red-50">Decline</button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          <section>
            <h3 className="mb-4 text-lg font-bold text-[#0B2E59]">
              Active Enrollments ({enrollments.filter(app => app.status === "Accepted").length})
            </h3>
            <div className="grid gap-4">
              {enrollments.filter(app => app.status === "Accepted").length === 0 ? (
                <div className="rounded-2xl border border-[#D7E3EC] bg-white p-8 text-center text-sm text-[#5B7083]">
                  No active patient enrollments for your trials yet.
                </div>
              ) : (
                enrollments.filter(app => app.status === "Accepted").map((app) => (
                  <div key={app.id} className="rounded-2xl border border-[#D7E3EC] bg-white p-6 shadow-sm">
                    <div className="flex flex-col justify-between gap-6 lg:flex-row">
                      <div className="flex-1">
                        <div className="mb-2 flex items-center gap-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-[#008F8A]">Trial:</span>
                          <span className="text-sm font-bold text-[#0B2E59]">{app.trialTitle}</span>
                        </div>
                        <h3 className="text-xl font-bold text-[#0B2E59]">{app.patientName}</h3>
                        <p className="mb-4 text-xs text-[#5B7083]">{app.patientEmail}</p>

                        <div className="mb-4 grid grid-cols-2 gap-4 rounded-xl border border-[#D7E3EC]/80 bg-[#F5F9FC] p-4 text-xs md:grid-cols-4">
                          <div><span className="mb-1 block font-bold uppercase text-[#5B7083]">Age</span>{app.age || "—"}</div>
                          <div><span className="mb-1 block font-bold uppercase text-[#5B7083]">Gender</span>{app.gender || "—"}</div>
                          <div><span className="mb-1 block font-bold uppercase text-[#5B7083]">Cancer Type</span>{app.cancerType || "—"}</div>
                          <div><span className="mb-1 block font-bold uppercase text-[#5B7083]">Stage</span>{app.cancerStage || "—"}</div>
                          <div className="col-span-2"><span className="mb-1 block font-bold uppercase text-[#5B7083]">Hospital</span>{app.hospitalName || "Not specified"}</div>
                          <div className="col-span-2"><span className="mb-1 block font-bold uppercase text-[#5B7083]">Doctor</span>{app.doctorName || app.applicantEmail}</div>
                          <div className="col-span-2"><span className="mb-1 block font-bold uppercase text-[#5B7083]">Biomarkers</span>{app.biomarkers || "None"}</div>
                          <div className="col-span-2"><span className="mb-1 block font-bold uppercase text-[#5B7083]">ECOG Status</span>{app.performanceStatus || "—"}</div>
                          <div className="col-span-4"><span className="mb-1 block font-bold uppercase text-[#5B7083]">Prior Treatments</span>{app.priorTreatments || "None"}</div>
                        </div>

                        {app.summary && (
                          <div>
                            <span className="mb-1 block text-xs font-bold uppercase text-[#5B7083]">Doctor's Clinical Summary</span>
                            <p className="rounded-xl border border-[#D7E3EC] bg-white p-3 text-xs text-[#42576A]">{app.summary}</p>
                          </div>
                        )}
                      </div>

                      <div className="shrink-0 text-right">
                        <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                          {app.status}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          {enrollments.filter(app => app.status === "Rejected by Pharma" || app.status === "Withdrawn").length > 0 && (
            <section>
              <h3 className="mb-4 text-lg font-bold text-[#0B2E59]">
                Declined / Withdrawn ({enrollments.filter(app => app.status === "Rejected by Pharma" || app.status === "Withdrawn").length})
              </h3>
              <div className="grid gap-3">
                {enrollments.filter(app => app.status === "Rejected by Pharma" || app.status === "Withdrawn").map((app) => (
                  <div key={app.id} className="flex flex-col justify-between gap-3 rounded-xl border border-[#D7E3EC] bg-white p-4 sm:flex-row sm:items-center">
                    <div>
                      <p className="text-sm font-bold text-[#0B2E59]">{app.patientName} · <span className="font-normal text-[#5B7083]">{app.trialTitle}</span></p>
                      <p className="text-xs text-[#5B7083]">{app.cancerType || "—"} · {app.hospitalName || "Not specified"} · Dr. {app.doctorName || app.applicantEmail}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">{app.status}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
      {activeTab === "notifications" && (
        <div className="rounded-2xl border border-[#D7E3EC] bg-white p-6 shadow-sm">
          <MemberNotificationsPanel email={user.email} onUnreadCountChange={setUnreadNotifCount} />
        </div>
      )}

      {activeTab === "settings" && (
        <div className="max-w-2xl rounded-2xl border border-[#D7E3EC] bg-white p-6 shadow-sm">
          <h2 className="mb-1 text-lg font-bold text-[#0B2E59]">Verified Company Profile</h2>
          <p className="mb-5 text-xs text-[#5B7083]">
            These details come from your approved Consortium verification record. Contact Admin if anything needs updating.
          </p>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#0B2E59]">Company Name</label>
              <input type="text" readOnly value={pharmaProfile?.company_name || user.name} className="mt-1 w-full rounded-xl border border-[#D7E3EC] bg-[#EEF7F8]/50 px-3.5 py-2.5 text-xs text-[#42576A]" />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#0B2E59]">Contact Person</label>
                <input type="text" readOnly value={pharmaProfile?.contact_name || "Not provided"} className="mt-1 w-full rounded-xl border border-[#D7E3EC] bg-[#EEF7F8]/50 px-3.5 py-2.5 text-xs text-[#42576A]" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B2E59]">Phone</label>
                <input type="text" readOnly value={pharmaProfile?.phone || "Not provided"} className="mt-1 w-full rounded-xl border border-[#D7E3EC] bg-[#EEF7F8]/50 px-3.5 py-2.5 text-xs text-[#42576A]" />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#0B2E59]">Location</label>
                <input type="text" readOnly value={[pharmaProfile?.city, pharmaProfile?.state].filter(Boolean).join(", ") || "Not provided"} className="mt-1 w-full rounded-xl border border-[#D7E3EC] bg-[#EEF7F8]/50 px-3.5 py-2.5 text-xs text-[#42576A]" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B2E59]">Manufacturing License</label>
                <input type="text" readOnly value={pharmaProfile?.manufacturing_license || "Not provided"} className="mt-1 w-full rounded-xl border border-[#D7E3EC] bg-[#EEF7F8]/50 px-3.5 py-2.5 text-xs text-[#42576A]" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0B2E59]">Registered Email</label>
              <input type="text" readOnly value={pharmaProfile?.email || user.email} className="mt-1 w-full rounded-xl border border-[#D7E3EC] bg-[#EEF7F8]/50 px-3.5 py-2.5 text-xs text-[#42576A]" />
            </div>
          </div>
        </div>
      )}
      </main>
    </div>
    <ConfirmDialog
      open={Boolean(bidConfirm)}
      title={bidConfirm?.action === "Accepted" ? "Accept this CRO bid?" : "Reject this CRO bid?"}
      description={
        bidConfirm?.action === "Accepted"
          ? `Selecting ${bidConfirm?.bid?.cro_company_name || bidConfirm?.bid?.cro_email} for ${bidConfirm?.bid?.drug_name} will automatically decline any other competing CRO bids for this drug.`
          : `Decline the bid from ${bidConfirm?.bid?.cro_company_name || bidConfirm?.bid?.cro_email} for ${bidConfirm?.bid?.drug_name}?`
      }
      confirmLabel={bidConfirm?.action === "Accepted" ? "Accept Bid" : "Reject Bid"}
      destructive={bidConfirm?.action === "Rejected"}
      onCancel={() => setBidConfirm(null)}
      onConfirm={() => {
        const target = bidConfirm;
        setBidConfirm(null);
        if (target) void handleStatus(target.bid.id, target.action);
      }}
    />
    <ConfirmDialog
      open={Boolean(deletingDrug)}
      title="Delete saved drug?"
      description={`Permanently remove "${deletingDrug?.drug_name || "this drug"}" from your saved list? This cannot be undone.`}
      confirmLabel="Delete Drug"
      destructive
      onCancel={() => setDeletingDrug(null)}
      onConfirm={() => {
        const target = deletingDrug;
        setDeletingDrug(null);
        if (target) void handleDeleteDrug(target);
      }}
    />
  </div>
);
}
