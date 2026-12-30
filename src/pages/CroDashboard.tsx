import { Bell, FlaskConical, Link2, LogOut, Menu, Pencil, Search, Send, History, Settings, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ConfirmDialog } from "../components/ui/ActionDialog";
import { MemberNotificationsPanel } from "../components/workshops/MemberNotificationsPanel";
import { useApp } from "../context/AppContext";
import {
  fetchStakeholderVerificationStatus,
  fetchPharmaDrugs,
  fetchCroPharmaCollaborations,
  requestCollaboration,
  updateCroBid,
  withdrawCroBid,
  fetchCroResearchApplicants,
  decideResearchApplicant,
  fetchMyCroProfile,
  fetchUnreadNotificationsCount,
} from "../lib/supabaseApi";

type TabId = "opportunities" | "collaborations" | "pending" | "history" | "notifications" | "settings";

export function CroDashboard() {
  const { user, authLoading, logout, showToast } = useApp();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabId>("opportunities");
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
  
  const [drugs, setDrugs] = useState<any[]>([]);
  const [collaborations, setCollaborations] = useState<any[]>([]);
  
  const [requestingDrug, setRequestingDrug] = useState<any>(null);
  const [editingBid, setEditingBid] = useState<any>(null);
  const [withdrawTarget, setWithdrawTarget] = useState<any>(null);
  const [message, setMessage] = useState("");
  const [numberOfDoctors, setNumberOfDoctors] = useState<number>(1);
  const [totalBudget, setTotalBudget] = useState("");
  const [submittingBid, setSubmittingBid] = useState(false);

  const [oppSearch, setOppSearch] = useState("");
  const [oppAreaFilter, setOppAreaFilter] = useState("All");
  const [oppPhaseFilter, setOppPhaseFilter] = useState("All");

  const [reviewingCollab, setReviewingCollab] = useState<any>(null);
  const [applicants, setApplicants] = useState<any[]>([]);
  const [loadingApplicants, setLoadingApplicants] = useState(false);
  const [doctorConfirm, setDoctorConfirm] = useState<{ app: any; action: "Accepted" | "Rejected" } | null>(null);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const [croProfile, setCroProfile] = useState<any>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== "CRO") {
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
    fetchPharmaDrugs().then(setDrugs).catch(console.error);
    fetchCroPharmaCollaborations(user.email, "CRO").then(setCollaborations).catch(console.error);
    fetchMyCroProfile(user.email).then(setCroProfile).catch(() => null);
    fetchUnreadNotificationsCount(user.email).then(setUnreadNotifCount).catch(() => 0);
  }, [user]);

  useEffect(() => {
    if (!user?.email) return;
    fetchUnreadNotificationsCount(user.email).then(setUnreadNotifCount).catch(() => 0);
  }, [user?.email, activeTab]);

  const closeBidModal = () => {
    setRequestingDrug(null);
    setEditingBid(null);
    setMessage("");
    setNumberOfDoctors(1);
    setTotalBudget("");
  };

  const openNewBidModal = (drug: any) => {
    setEditingBid(null);
    setRequestingDrug(drug);
    setMessage("");
    setNumberOfDoctors(1);
    setTotalBudget("");
  };

  const openEditBidModal = (bid: any) => {
    setRequestingDrug(null);
    setEditingBid(bid);
    setMessage(bid.message || "");
    setNumberOfDoctors(Number(bid.number_of_doctors) || 1);
    setTotalBudget(bid.proposed_budget || "");
  };

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || (!requestingDrug && !editingBid) || submittingBid) return;
    setSubmittingBid(true);
    try {
      if (editingBid) {
        await updateCroBid(editingBid.id, {
          message: message.trim(),
          numberOfDoctors,
          totalBudget: totalBudget.trim(),
        });
        showToast("Pending bid updated!", "success");
      } else if (requestingDrug) {
        await requestCollaboration({
          croEmail: user.email,
          pharmaEmail: requestingDrug.pharma_email,
          drugId: requestingDrug.id,
          initiatedBy: "CRO",
          message: message.trim(),
          numberOfDoctors,
          totalBudget: totalBudget.trim(),
        });
        showToast("Collaboration request sent!", "success");
      }
      closeBidModal();
      const updated = await fetchCroPharmaCollaborations(user.email, "CRO");
      setCollaborations(updated);
    } catch (error: any) {
      showToast(error?.message || "Failed to save request.", "error");
    } finally {
      setSubmittingBid(false);
    }
  };

  const handleWithdrawBid = async (bid: any) => {
    if (!user) return;
    try {
      await withdrawCroBid(bid.id);
      showToast("Pending bid withdrawn.", "success");
      const updated = await fetchCroPharmaCollaborations(user.email, "CRO");
      setCollaborations(updated);
    } catch (error: any) {
      showToast(error?.message || "Could not withdraw bid.", "error");
    }
  };

  const openApplicantReview = async (collab: any) => {
    setReviewingCollab(collab);
    setLoadingApplicants(true);
    try {
      const data = await fetchCroResearchApplicants(collab.id);
      setApplicants(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load applicants.", "error");
    } finally {
      setLoadingApplicants(false);
    }
  };

  const handleDecideApplicant = async (appId: string, status: "Accepted" | "Rejected") => {
    if (!reviewingCollab) return;
    try {
      await decideResearchApplicant(appId, reviewingCollab.id, status);
      showToast(`Doctor application ${status.toLowerCase()}!`, "success");
      const updatedApps = await fetchCroResearchApplicants(reviewingCollab.id);
      setApplicants(updatedApps);
      if (user) {
        const updatedCollabs = await fetchCroPharmaCollaborations(user.email, "CRO");
        setCollaborations(updatedCollabs);
        const refreshed = updatedCollabs.find((c: any) => c.id === reviewingCollab.id);
        if (refreshed) setReviewingCollab(refreshed);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update applicant decision.", "error");
    }
  };

  const pendingRequests = collaborations.filter(c => c.status === "Pending");
  const activeCollabs = collaborations.filter(c => c.status === "Accepted");
  const rejectedRequests = collaborations.filter(c => c.status === "Rejected");

  // Filter out drugs we already have a pending, accepted, or closed request for
  const availableDrugs = useMemo(
    () => drugs.filter(d => d.status === "Approved for Research" && !collaborations.some(c => c.drug_id === d.id)),
    [drugs, collaborations],
  );

  const oppAreaOptions = useMemo(() => {
    const set = new Set<string>();
    for (const d of availableDrugs) {
      if (d.therapeutic_area) set.add(String(d.therapeutic_area).trim());
    }
    return Array.from(set).sort();
  }, [availableDrugs]);

  const oppPhaseOptions = useMemo(() => {
    const set = new Set<string>();
    for (const d of availableDrugs) {
      if (d.phase) set.add(String(d.phase).trim());
    }
    return Array.from(set).sort();
  }, [availableDrugs]);

  const filteredOpportunities = useMemo(() => {
    const q = oppSearch.trim().toLowerCase();
    return availableDrugs.filter((d) => {
      if (oppAreaFilter !== "All" && d.therapeutic_area !== oppAreaFilter) return false;
      if (oppPhaseFilter !== "All" && d.phase !== oppPhaseFilter) return false;
      if (!q) return true;
      return [d.drug_name, d.company_name, d.therapeutic_area, d.target_indication, d.description]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [availableDrugs, oppSearch, oppAreaFilter, oppPhaseFilter]);

  const totalDoctorsJoined = activeCollabs.reduce((sum, c) => sum + (Number(c.accepted_doctor_count) || 0), 0);
  const totalDoctorsTarget = activeCollabs.reduce((sum, c) => sum + Math.max(Number(c.number_of_doctors) || 1, 1), 0);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F9FC] text-sm font-semibold text-[#0B2E59]">
        Loading CRO Dashboard...
      </div>
    );
  }

  if (!user) return null;

  const navItems: { id: TabId; label: string; icon: any; badge?: number }[] = [
    { id: "opportunities", label: "Pipeline Opportunities", icon: FlaskConical },
    { id: "collaborations", label: "Active Collaborations", icon: Link2 },
    { id: "pending", label: "Sent Requests", icon: Send, badge: pendingRequests.length },
    { id: "history", label: "Bid History", icon: History, badge: rejectedRequests.length },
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
            aria-label="Open CRO navigation menu"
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
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#008F8A]">CRO Research Operations</span>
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
          <aside role="dialog" aria-modal="true" aria-label="CRO navigation menu" className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-modal">
            <div className="flex items-center justify-between border-b border-[#D7E3EC] px-4 py-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#008F8A]">Contract Research</p>
                <p className="truncate text-sm font-bold text-[#0B2E59]">{user.name}</p>
              </div>
              <button type="button" onClick={() => setSidebarOpen(false)} aria-label="Close CRO navigation menu" className="focus-ring grid h-8 w-8 place-items-center rounded-lg border border-[#D7E3EC] text-[#5B7083] hover:text-[#0B2E59]">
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
                    <span className="rounded-full bg-[#EEF7F8] px-2 py-0.5 text-[10px] font-medium text-[#0B2E59]">{item.badge}</span>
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
              <h2 className="text-xs font-semibold text-[#0B2E59] leading-tight">Contract Research</h2>
              <p className="text-[10px] text-[#5B7083]">Collaboration Portal</p>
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
                  <span className="rounded-full bg-[#EEF7F8] px-2 py-0.5 text-[10px] font-medium text-[#0B2E59]">{item.badge}</span>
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

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-8 bg-[#F5F9FC] relative">
          <header className="mb-6 flex items-center justify-between border-b border-[#D7E3EC]/80 pb-4">
            <h1 className="font-serif text-2xl font-medium text-[#0B2E59] tracking-tight flex items-center gap-2.5">
              {activeTab === "opportunities" && (
                <>
                  <span className="text-[#008F8A] bg-[#EEF7F8] p-1.5 rounded-lg">
                    <FlaskConical className="h-4 w-4 stroke-[1.75]" />
                  </span>
                  Biopharma Pipeline Opportunities
                </>
              )}
              {activeTab === "collaborations" && (
                <>
                  <span className="text-[#008F8A] bg-[#EEF7F8] p-1.5 rounded-lg">
                    <Link2 className="h-4 w-4 stroke-[1.75]" />
                  </span>
                  Active Clinical Collaborations
                </>
              )}
              {activeTab === "pending" && (
                <>
                  <span className="text-[#008F8A] bg-[#EEF7F8] p-1.5 rounded-lg">
                    <Send className="h-4 w-4 stroke-[1.75]" />
                  </span>
                  Pending Collaboration Requests
                </>
              )}
              {activeTab === "history" && (
                <>
                  <span className="text-[#008F8A] bg-[#EEF7F8] p-1.5 rounded-lg">
                    <History className="h-4 w-4 stroke-[1.75]" />
                  </span>
                  Bid History &amp; Closed Proposals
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
                  Verified CRO Profile
                </>
              )}
            </h1>
          </header>

          {activeTab !== "notifications" && activeTab !== "settings" && (
            <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                { label: "Open Opportunities", value: String(availableDrugs.length) },
                { label: "Pending Bids", value: String(pendingRequests.length) },
                { label: "Active Studies", value: String(activeCollabs.length) },
                { label: "Doctors Joined", value: totalDoctorsTarget > 0 ? `${totalDoctorsJoined} / ${totalDoctorsTarget}` : "0" },
              ].map((kpi) => (
                <div key={kpi.label} className="rounded-2xl border border-[#D7E3EC] bg-white p-4 shadow-xs">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B7083]">{kpi.label}</p>
                  <p className="mt-1 font-serif text-2xl font-medium text-[#0B2E59]">{kpi.value}</p>
                </div>
              ))}
            </div>
          )}

          {(requestingDrug || editingBid) && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2E59]/40 backdrop-blur-xs p-4">
              <form onSubmit={handleRequest} className="w-full max-w-md rounded-2xl border border-[#D7E3EC] bg-white p-6 shadow-md">
                <h3 className="font-serif text-lg font-medium text-[#0B2E59]">
                  {editingBid ? "Edit Pending Bid" : "Request Collaboration"}
                </h3>
                <p className="mt-1 text-xs text-[#5B7083]">
                  {editingBid
                    ? `Update your proposal to ${editingBid.pharma_company_name || editingBid.pharma_email} for ${editingBid.drug_name}.`
                    : `Propose CRO research operational support to ${requestingDrug.company_name} for ${requestingDrug.drug_name}.`}
                </p>
                <div className="mt-4">
                  <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">Capabilities &amp; Scope Message</label>
                  <textarea
                    required
                    rows={3}
                    className="w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs text-[#0B2E59] focus:border-[#00A7A0] focus:bg-white focus:outline-none"
                    placeholder="Briefly describe site network and monitoring capability..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div>
                    <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">Investigator Count</label>
                    <input
                      type="number"
                      min="1"
                      required
                      className="w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs text-[#0B2E59] focus:border-[#00A7A0] focus:bg-white focus:outline-none"
                      value={numberOfDoctors}
                      onChange={(e) => setNumberOfDoctors(parseInt(e.target.value) || 1)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">Estimated Budget</label>
                    <input
                      required
                      className="w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs text-[#0B2E59] focus:border-[#00A7A0] focus:bg-white focus:outline-none"
                      placeholder="e.g. ₹50,00,000"
                      value={totalBudget}
                      onChange={(e) => setTotalBudget(e.target.value)}
                    />
                  </div>
                </div>
                <div className="mt-6 flex justify-end gap-2.5 pt-4 border-t border-[#D7E3EC]/80">
                  <button
                    type="button"
                    className="rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-4 py-2 text-xs font-medium text-[#0B2E59] hover:bg-[#EEF7F8]"
                    onClick={closeBidModal}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingBid}
                    className="rounded-xl bg-[#0B2E59] px-4 py-2 text-xs font-medium text-[#FFFFFF] hover:bg-[#173B5D] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {submittingBid ? "Saving..." : editingBid ? "Save Changes" : "Send Proposal"}
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === "opportunities" && (
            <div className="space-y-4">
              {availableDrugs.length > 0 && (
                <div className="flex flex-col gap-3 rounded-2xl border border-[#D7E3EC] bg-white p-4 sm:flex-row sm:items-center">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A90A3]" aria-hidden="true" />
                    <input
                      type="text"
                      value={oppSearch}
                      onChange={(e) => setOppSearch(e.target.value)}
                      placeholder="Search by drug, sponsor, or indication..."
                      className="form-field h-10 pl-9 text-xs"
                    />
                  </div>
                  <select value={oppAreaFilter} onChange={(e) => setOppAreaFilter(e.target.value)} className="form-field h-10 text-xs sm:w-48">
                    <option value="All">All Areas</option>
                    {oppAreaOptions.map((a) => <option key={a} value={a}>{a}</option>)}
                  </select>
                  <select value={oppPhaseFilter} onChange={(e) => setOppPhaseFilter(e.target.value)} className="form-field h-10 text-xs sm:w-36">
                    <option value="All">All Phases</option>
                    {oppPhaseOptions.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredOpportunities.map((d) => (
                  <div key={d.id} className="flex flex-col justify-between rounded-2xl border border-[#D7E3EC] bg-white p-5 shadow-xs">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-serif text-base font-medium text-[#0B2E59]">{d.drug_name}</h4>
                          <p className="text-[11px] font-medium text-[#008F8A]">{d.company_name}</p>
                          <p className="text-xs text-[#5B7083] mt-1">
                            {d.therapeutic_area}
                            {d.target_indication && ` • ${d.target_indication}`}
                          </p>
                          {d.mechanism_of_action && (
                            <p className="text-[11px] text-[#5B7083]/80 mt-0.5">MoA: {d.mechanism_of_action}</p>
                          )}
                        </div>
                        <span className="rounded-full bg-[#EEF7F8] px-2.5 py-0.5 text-[10px] font-medium text-[#0B2E59]">
                          {d.phase}
                        </span>
                      </div>
                      <p className="mt-3 text-xs text-[#5B7083] line-clamp-3 leading-relaxed">{d.description}</p>
                    </div>
                    <button
                      className="mt-5 w-full rounded-xl bg-[#0B2E59] px-4 py-2.5 text-xs font-medium text-[#FFFFFF] hover:bg-[#173B5D] transition-colors"
                      onClick={() => openNewBidModal(d)}
                    >
                      Request Collaboration
                    </button>
                  </div>
                ))}
                {filteredOpportunities.length === 0 && (
                  <div className="col-span-full rounded-2xl border border-dashed border-[#D7E3EC] bg-white py-12 text-center text-xs text-[#5B7083]">
                    {availableDrugs.length === 0
                      ? "No new research pipeline opportunities available at this time."
                      : "No opportunities match your search/filter."}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "pending" && (
            <div className="space-y-3">
              {pendingRequests.map((r) => (
                <div key={r.id} className="flex flex-col gap-4 rounded-2xl border border-[#D7E3EC] bg-white p-5 shadow-xs sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-serif text-base font-medium text-[#0B2E59]">{r.drug_name}</h4>
                      <span className="rounded-full bg-[#E99B12]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#A86408]">
                        Pending Sponsor Review
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#5B7083]">
                      Sponsor: <strong className="text-[#0B2E59]">{r.pharma_company_name || r.pharma_email}</strong>
                      {r.created_at ? ` · Sent ${new Date(r.created_at).toLocaleDateString("en-IN")}` : ""}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-3 text-xs">
                      <span className="rounded-lg border border-[#D7E3EC]/80 bg-[#F8FBFD] px-2.5 py-1">
                        Budget: <strong className="text-[#0B2E59]">{r.proposed_budget || "Not specified"}</strong>
                      </span>
                      <span className="rounded-lg border border-[#D7E3EC]/80 bg-[#F8FBFD] px-2.5 py-1">
                        Target Doctors: <strong className="text-[#0B2E59]">{r.number_of_doctors || 1}</strong>
                      </span>
                    </div>
                    {r.message && <p className="mt-2.5 rounded-lg bg-[#F5F9FC] p-2.5 text-xs italic text-[#42576A]">"{r.message}"</p>}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => openEditBidModal(r)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3 py-2 text-xs font-semibold text-[#0B2E59] hover:bg-[#EEF7F8]"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setWithdrawTarget(r)}
                      className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Withdraw
                    </button>
                  </div>
                </div>
              ))}
              {pendingRequests.length === 0 && (
                <div className="rounded-2xl border border-dashed border-[#D7E3EC] bg-white py-12 text-center text-xs text-[#5B7083]">
                  No pending collaboration requests.
                </div>
              )}
            </div>
          )}

          {activeTab === "collaborations" && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {reviewingCollab && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2E59]/40 backdrop-blur-xs p-4">
                  <div className="w-full max-w-xl max-h-[85vh] flex flex-col rounded-2xl border border-[#D7E3EC] bg-white shadow-xl overflow-hidden">
                    <div className="p-6 border-b border-[#D7E3EC]/80 bg-[#F8FBFD]">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-serif text-lg font-medium text-[#0B2E59]">
                            Clinical Investigator Applicants
                          </h3>
                          <p className="mt-1 text-xs text-[#5B7083]">
                            Review credentialed doctors applying to research for <span className="font-semibold text-navy">{reviewingCollab.drug_name}</span>.
                          </p>
                        </div>
                        <span className="rounded-full bg-[#EEF7F8] px-3 py-1 text-xs font-semibold text-[#0B2E59]">
                          Target: {reviewingCollab.number_of_doctors || 1} Doctor{(reviewingCollab.number_of_doctors || 1) > 1 ? "s" : ""}
                        </span>
                      </div>
                    </div>

                    <div className="p-6 overflow-y-auto space-y-4 flex-1">
                      {(() => {
                        const target = Math.max(Number(reviewingCollab.number_of_doctors) || 1, 1);
                        const acceptedCount = applicants.filter((a) => a.status === "Accepted").length;
                        const isTeamFull = acceptedCount >= target;
                        return (
                          <>
                            {isTeamFull && (
                              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800">
                                Team is full ({acceptedCount} of {target} doctors accepted). Additional doctors cannot be accepted unless Pharma raises the target.
                              </div>
                            )}
                            {loadingApplicants ? (
                              <div className="py-8 text-center text-xs text-slate-500">Loading doctor applicants...</div>
                            ) : applicants.length === 0 ? (
                              <div className="py-8 text-center text-xs text-slate-500 bg-white rounded-xl border border-slate-200">
                                No doctor applications submitted for this study yet.
                              </div>
                            ) : (
                              applicants.map((app) => (
                                <div key={app.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                                  <div className="flex items-start justify-between gap-3">
                                    <div>
                                      <h4 className="text-sm font-bold text-navy">{app.doctor_name || app.doctor_email}</h4>
                                      <p className="text-xs text-slate-600">{app.doctor_email}</p>
                                      {(app.specialization || app.hospital_name) && (
                                        <p className="text-xs text-[#008F8A] mt-0.5 font-medium">
                                          {[app.specialization, app.hospital_name].filter(Boolean).join(" • ")}
                                        </p>
                                      )}
                                    </div>
                                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                      app.status === "Accepted"
                                        ? "bg-emerald-100 text-emerald-800"
                                        : app.status === "Rejected"
                                        ? "bg-red-100 text-red-800"
                                        : "bg-amber-100 text-amber-800"
                                    }`}>
                                      {app.status}
                                    </span>
                                  </div>

                                  {app.notes && (
                                    <div className="mt-2.5 rounded-lg bg-[#F8FBFD] p-2.5 text-xs text-slate-700 border border-[#D7E3EC]/80">
                                      <span className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">Clinical Note / Pitch</span>
                                      <p className="italic">"{app.notes}"</p>
                                    </div>
                                  )}

                                  {app.status === "Pending" && (
                                    <div className="mt-3 flex justify-end gap-2 pt-2 border-t border-slate-100">
                                      <button
                                        type="button"
                                        onClick={() => setDoctorConfirm({ app, action: "Rejected" })}
                                        className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50 transition-colors"
                                      >
                                        Decline
                                      </button>
                                      <button
                                        type="button"
                                        disabled={isTeamFull}
                                        onClick={() => setDoctorConfirm({ app, action: "Accepted" })}
                                        className="rounded-lg bg-teal px-3 py-1.5 text-xs font-bold text-white hover:bg-teal/90 transition-colors shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed"
                                      >
                                        {isTeamFull ? "Team Full" : "Accept Investigator"}
                                      </button>
                                    </div>
                                  )}
                                </div>
                              ))
                            )}
                          </>
                        );
                      })()}
                    </div>

                    <div className="p-4 border-t border-[#D7E3EC]/80 bg-[#F8FBFD] flex justify-end">
                      <button
                        type="button"
                        className="rounded-xl border border-[#D7E3EC] bg-white px-4 py-2 text-xs font-medium text-[#0B2E59] hover:bg-[#EEF7F8]"
                        onClick={() => setReviewingCollab(null)}
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {activeCollabs.map((r) => (
                <div key={r.id} className="rounded-2xl border border-[#D7E3EC] bg-white p-5 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEF7F8] text-[#008F8A]">
                        <Link2 className="h-4 w-4 stroke-[1.75]" />
                      </div>
                      <div>
                        <h4 className="font-serif text-base font-medium text-[#0B2E59]">{r.drug_name}</h4>
                        <p className="text-xs text-[#5B7083]">Sponsor: {r.pharma_company_name}</p>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600 bg-white p-2.5 rounded-xl border border-slate-200">
                      <div>
                        <span className="block text-[10px] text-slate-400 uppercase font-semibold">Budget</span>
                        <span className="font-bold text-navy">{r.proposed_budget || "Not specified"}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-400 uppercase font-semibold">Target Doctors</span>
                        <span className="font-bold text-navy">{r.number_of_doctors || 1}</span>
                      </div>
                    </div>

                    <div className="mt-3">
                      {(() => {
                        const target = Math.max(Number(r.number_of_doctors) || 1, 1);
                        const accepted = Number(r.accepted_doctor_count) || 0;
                        const pending = Number(r.pending_doctor_count) || 0;
                        const pct = Math.min(Math.round((accepted / target) * 100), 100);
                        return (
                          <>
                            <div className="mb-1 flex items-center justify-between text-[11px]">
                              <span className="font-semibold text-[#0B2E59]">{accepted} of {target} doctors joined</span>
                              {pending > 0 && <span className="font-semibold text-amber-700">{pending} new</span>}
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF4F8]">
                              <div className="h-full rounded-full bg-[#00A7A0] transition-all" style={{ width: `${pct}%` }} />
                            </div>
                          </>
                        );
                      })()}
                    </div>

                    {r.assigned_doctors && (
                      <div className="mt-3 text-xs text-[#0B2E59] bg-[#F8FBFD] p-2.5 rounded-xl border border-[#D7E3EC]/80">
                        <span className="text-[10px] text-[#5B7083] block uppercase tracking-wider font-semibold mb-0.5">Assigned Investigators</span>
                        {r.assigned_doctors}
                      </div>
                    )}
                  </div>

                  <button
                    className="mt-4 w-full rounded-xl bg-[#0B2E59] px-4 py-2.5 text-xs font-medium text-[#FFFFFF] hover:bg-[#173B5D] transition-colors shadow-2xs"
                    onClick={() => openApplicantReview(r)}
                  >
                    {(Number(r.pending_doctor_count) || 0) > 0
                      ? `Review Applicants (${r.pending_doctor_count} waiting)`
                      : `Review Applicants (${(Number(r.accepted_doctor_count) || 0)} joined)`}
                  </button>
                </div>
              ))}
              {activeCollabs.length === 0 && (
                <div className="col-span-full py-12 text-center text-xs text-[#5B7083]">
                  No active collaborations established yet.
                </div>
              )}
            </div>
          )}

          {activeTab === "history" && (
            <div className="space-y-3">
              <div className="mb-4">
                <p className="text-xs text-[#5B7083]">
                  Historical proposals that were declined or auto-closed when the sponsor selected another investigator network.
                </p>
              </div>
              {rejectedRequests.map((r) => (
                <div key={r.id} className="flex flex-col sm:flex-row sm:items-center justify-between rounded-xl border border-[#D7E3EC] bg-white p-4 shadow-xs gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-serif text-sm font-medium text-[#0B2E59]">{r.drug_name || "Investigational Drug"}</h4>
                      <span className="rounded-full bg-red-50 text-red-700 border border-red-200 px-2 py-0.5 text-[10px] font-bold">
                        Declined / Closed
                      </span>
                    </div>
                    <p className="text-xs text-[#5B7083] mt-0.5">Sponsor: {r.pharma_company_name || r.pharma_email}</p>
                    <div className="mt-2 flex flex-wrap gap-4 text-[11px] text-slate-500">
                      <span>Proposed Budget: <strong className="text-slate-700">{r.proposed_budget || "N/A"}</strong></span>
                      <span>Target Doctors: <strong className="text-slate-700">{r.number_of_doctors || 1}</strong></span>
                    </div>
                    {r.message && <p className="mt-1 text-xs italic text-[#5B7083]">"{r.message}"</p>}
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[11px] text-slate-400">
                      {r.created_at ? new Date(r.created_at).toLocaleDateString() : ""}
                    </span>
                  </div>
                </div>
              ))}
              {rejectedRequests.length === 0 && (
                <div className="py-12 text-center text-xs text-[#5B7083] bg-white rounded-xl border border-[#D7E3EC]">
                  No past declined or closed proposals on record.
                </div>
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
              <h2 className="mb-1 text-lg font-bold text-[#0B2E59]">Verified CRO Profile</h2>
              <p className="mb-5 text-xs text-[#5B7083]">
                These details come from your approved Consortium verification record. Contact Admin if anything needs updating.
              </p>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#0B2E59]">Organization Name</label>
                  <input type="text" readOnly value={croProfile?.company_name || user.name} className="mt-1 w-full rounded-xl border border-[#D7E3EC] bg-[#EEF7F8]/50 px-3.5 py-2.5 text-xs text-[#42576A]" />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#0B2E59]">Contact Person</label>
                    <input type="text" readOnly value={croProfile?.contact_name || "Not provided"} className="mt-1 w-full rounded-xl border border-[#D7E3EC] bg-[#EEF7F8]/50 px-3.5 py-2.5 text-xs text-[#42576A]" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0B2E59]">Phone</label>
                    <input type="text" readOnly value={croProfile?.phone || "Not provided"} className="mt-1 w-full rounded-xl border border-[#D7E3EC] bg-[#EEF7F8]/50 px-3.5 py-2.5 text-xs text-[#42576A]" />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#0B2E59]">Location</label>
                    <input type="text" readOnly value={[croProfile?.city, croProfile?.state].filter(Boolean).join(", ") || "Not provided"} className="mt-1 w-full rounded-xl border border-[#D7E3EC] bg-[#EEF7F8]/50 px-3.5 py-2.5 text-xs text-[#42576A]" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0B2E59]">CRO Registration ID</label>
                    <input type="text" readOnly value={croProfile?.cro_registration_id || "Not provided"} className="mt-1 w-full rounded-xl border border-[#D7E3EC] bg-[#EEF7F8]/50 px-3.5 py-2.5 text-xs text-[#42576A]" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0B2E59]">Registered Email</label>
                  <input type="text" readOnly value={croProfile?.email || user.email} className="mt-1 w-full rounded-xl border border-[#D7E3EC] bg-[#EEF7F8]/50 px-3.5 py-2.5 text-xs text-[#42576A]" />
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
      <ConfirmDialog
        open={Boolean(withdrawTarget)}
        title="Withdraw this bid?"
        description={`Cancel your pending bid for "${withdrawTarget?.drug_name || "this drug"}"? You can send a new bid later if the drug is still open for research.`}
        confirmLabel="Withdraw Bid"
        destructive
        onCancel={() => setWithdrawTarget(null)}
        onConfirm={() => {
          const target = withdrawTarget;
          setWithdrawTarget(null);
          if (target) void handleWithdrawBid(target);
        }}
      />
      <ConfirmDialog
        open={Boolean(doctorConfirm)}
        title={doctorConfirm?.action === "Accepted" ? "Accept this investigator?" : "Decline this application?"}
        description={
          doctorConfirm?.action === "Accepted"
            ? `Add ${doctorConfirm?.app?.doctor_name || doctorConfirm?.app?.doctor_email} to ${reviewingCollab?.drug_name}? The doctor will be notified right away.`
            : `Decline ${doctorConfirm?.app?.doctor_name || doctorConfirm?.app?.doctor_email}'s application for ${reviewingCollab?.drug_name}? The doctor will be notified.`
        }
        confirmLabel={doctorConfirm?.action === "Accepted" ? "Accept Investigator" : "Decline"}
        destructive={doctorConfirm?.action === "Rejected"}
        onCancel={() => setDoctorConfirm(null)}
        onConfirm={() => {
          const target = doctorConfirm;
          setDoctorConfirm(null);
          if (target) void handleDecideApplicant(target.app.id, target.action);
        }}
      />
    </div>
  );
}
