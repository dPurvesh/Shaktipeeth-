import { FlaskConical, Link2, Send, Users, History } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { fetchStakeholderVerificationStatus, fetchPharmaDrugs, fetchCroPharmaCollaborations, requestCollaboration, fetchCroResearchApplicants, decideResearchApplicant } from "../lib/supabaseApi";

type TabId = "opportunities" | "collaborations" | "pending" | "history";

export function CroDashboard() {
  const { user, showToast } = useApp();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabId>("opportunities");
  
  const [drugs, setDrugs] = useState<any[]>([]);
  const [collaborations, setCollaborations] = useState<any[]>([]);
  
  const [requestingDrug, setRequestingDrug] = useState<any>(null);
  const [message, setMessage] = useState("");
  const [numberOfDoctors, setNumberOfDoctors] = useState<number>(1);
  const [totalBudget, setTotalBudget] = useState("");
  const [submittingBid, setSubmittingBid] = useState(false);

  const [reviewingCollab, setReviewingCollab] = useState<any>(null);
  const [applicants, setApplicants] = useState<any[]>([]);
  const [loadingApplicants, setLoadingApplicants] = useState(false);

  useEffect(() => {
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
  }, [user, navigate]);

  useEffect(() => {
    if (!user) return;
    fetchPharmaDrugs().then(setDrugs).catch(console.error);
    fetchCroPharmaCollaborations(user.email, "CRO").then(setCollaborations).catch(console.error);
  }, [user]);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !requestingDrug || submittingBid) return;
    setSubmittingBid(true);
    try {
      await requestCollaboration({
        croEmail: user.email,
        pharmaEmail: requestingDrug.pharma_email,
        drugId: requestingDrug.id,
        initiatedBy: "CRO",
        message: message,
        numberOfDoctors: numberOfDoctors,
        totalBudget: totalBudget,
      });
      showToast("Collaboration request sent!", "success");
      setRequestingDrug(null);
      setMessage("");
      setNumberOfDoctors(1);
      setTotalBudget("");
      const updated = await fetchCroPharmaCollaborations(user.email, "CRO");
      setCollaborations(updated);
    } catch (error: any) {
      showToast(error?.message || "Failed to send request.", "error");
    } finally {
      setSubmittingBid(false);
    }
  };

  const openApplicantReview = async (collab: any) => {
    setReviewingCollab(collab);
    setLoadingApplicants(true);
    try {
      const data = await fetchCroResearchApplicants(collab.id);
      setApplicants(data);
    } catch (err) {
      showToast("Failed to load applicants.", "error");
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
      }
    } catch (err) {
      showToast("Failed to update applicant decision.", "error");
    }
  };

  const pendingRequests = collaborations.filter(c => c.status === "Pending");
  const activeCollabs = collaborations.filter(c => c.status === "Accepted");
  const rejectedRequests = collaborations.filter(c => c.status === "Rejected");
  
  // Filter out drugs we already have a pending or accepted request for, and ensure they are approved for research
  const availableDrugs = drugs.filter(d => d.status === "Approved for Research" && !collaborations.some(c => c.drug_id === d.id));

  if (!user) return null;

  return (
    <div className="flex flex-col min-h-screen bg-[#F6F3EC]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between border-b border-[#DED8CB] bg-[#FCFAF6] px-4 sm:px-6 shadow-xs">
        <div className="flex items-center gap-3 cursor-pointer group" onClick={() => navigate("/")}>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEEAE0] text-[#52685A] transition-colors group-hover:bg-[#52685A] group-hover:text-[#FCFAF6]">
            <FlaskConical className="h-5 w-5 stroke-[1.75]" />
          </div>
          <div className="hidden sm:block">
            <span className="block font-serif text-base font-medium text-[#242522] leading-tight">Shaktipeeth</span>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#52685A]">CRO Research Operations</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-xs font-medium text-[#242522]">{user.name}</p>
            <p className="text-[11px] text-[#6F7068]">{user.email}</p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEEAE0] text-xs font-medium text-[#242522] border border-[#DED8CB]">
            {user.name.charAt(0)}
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-64 border-r border-[#DED8CB] bg-[#FCFAF6] hidden lg:flex lg:flex-col shrink-0 relative z-10">
          <div className="flex items-center px-5 py-5 border-b border-[#DED8CB]/60">
            <div className="h-8 w-8 rounded-lg bg-[#EEEAE0] flex items-center justify-center mr-2.5 text-[#52685A]">
              <FlaskConical className="h-4 w-4 stroke-[1.75]" />
            </div>
            <div>
              <h2 className="text-xs font-semibold text-[#242522] leading-tight">Contract Research</h2>
              <p className="text-[10px] text-[#6F7068]">Collaboration Portal</p>
            </div>
          </div>
          <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
            <button
              onClick={() => setActiveTab("opportunities")}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                activeTab === "opportunities"
                  ? "bg-[#FAF8F5] border border-[#DED8CB] text-[#242522] shadow-xs"
                  : "text-[#6F7068] hover:bg-[#FAF8F5] hover:text-[#242522]"
              }`}
            >
              <FlaskConical className={`h-4 w-4 stroke-[1.75] ${activeTab === "opportunities" ? "text-[#52685A]" : "text-[#6F7068]"}`} />
              Pipeline Opportunities
            </button>
            <button
              onClick={() => setActiveTab("collaborations")}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                activeTab === "collaborations"
                  ? "bg-[#FAF8F5] border border-[#DED8CB] text-[#242522] shadow-xs"
                  : "text-[#6F7068] hover:bg-[#FAF8F5] hover:text-[#242522]"
              }`}
            >
              <Link2 className={`h-4 w-4 stroke-[1.75] ${activeTab === "collaborations" ? "text-[#52685A]" : "text-[#6F7068]"}`} />
              Active Collaborations
            </button>
            <button
              onClick={() => setActiveTab("pending")}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                activeTab === "pending"
                  ? "bg-[#FAF8F5] border border-[#DED8CB] text-[#242522] shadow-xs"
                  : "text-[#6F7068] hover:bg-[#FAF8F5] hover:text-[#242522]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Send className={`h-4 w-4 stroke-[1.75] ${activeTab === "pending" ? "text-[#52685A]" : "text-[#6F7068]"}`} />
                <span>Sent Requests</span>
              </div>
              {pendingRequests.length > 0 && (
                <span className="rounded-full bg-[#EEEAE0] px-2 py-0.5 text-[10px] font-medium text-[#242522]">
                  {pendingRequests.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab("history")}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                activeTab === "history"
                  ? "bg-[#FAF8F5] border border-[#DED8CB] text-[#242522] shadow-xs"
                  : "text-[#6F7068] hover:bg-[#FAF8F5] hover:text-[#242522]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <History className={`h-4 w-4 stroke-[1.75] ${activeTab === "history" ? "text-[#52685A]" : "text-[#6F7068]"}`} />
                <span>Bid History</span>
              </div>
              {rejectedRequests.length > 0 && (
                <span className="rounded-full bg-[#EEEAE0] px-2 py-0.5 text-[10px] font-medium text-[#6F7068]">
                  {rejectedRequests.length}
                </span>
              )}
            </button>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-8 bg-[#F6F3EC] relative">
          <header className="mb-6 flex items-center justify-between border-b border-[#DED8CB]/60 pb-4">
            <h1 className="font-serif text-2xl font-medium text-[#242522] tracking-tight flex items-center gap-2.5">
              {activeTab === "opportunities" && (
                <>
                  <span className="text-[#52685A] bg-[#EEEAE0] p-1.5 rounded-lg">
                    <FlaskConical className="h-4 w-4 stroke-[1.75]" />
                  </span>
                  Biopharma Pipeline Opportunities
                </>
              )}
              {activeTab === "collaborations" && (
                <>
                  <span className="text-[#52685A] bg-[#EEEAE0] p-1.5 rounded-lg">
                    <Link2 className="h-4 w-4 stroke-[1.75]" />
                  </span>
                  Active Clinical Collaborations
                </>
              )}
              {activeTab === "pending" && (
                <>
                  <span className="text-[#52685A] bg-[#EEEAE0] p-1.5 rounded-lg">
                    <Send className="h-4 w-4 stroke-[1.75]" />
                  </span>
                  Pending Collaboration Requests
                </>
              )}
              {activeTab === "history" && (
                <>
                  <span className="text-[#52685A] bg-[#EEEAE0] p-1.5 rounded-lg">
                    <History className="h-4 w-4 stroke-[1.75]" />
                  </span>
                  Bid History & Closed Proposals
                </>
              )}
            </h1>
          </header>

          {activeTab === "opportunities" && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {requestingDrug && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#242522]/40 backdrop-blur-xs p-4">
                  <form onSubmit={handleRequest} className="w-full max-w-md rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-6 shadow-md">
                    <h3 className="font-serif text-lg font-medium text-[#242522]">Request Collaboration</h3>
                    <p className="mt-1 text-xs text-[#6F7068]">
                      Propose CRO research operational support to {requestingDrug.company_name} for {requestingDrug.drug_name}.
                    </p>
                    <div className="mt-4">
                      <label className="block text-xs font-medium text-[#242522] mb-1.5">Capabilities & Scope Message</label>
                      <textarea
                        required
                        rows={3}
                        className="w-full rounded-xl border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none"
                        placeholder="Briefly describe site network and monitoring capability..."
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4 mt-4">
                      <div>
                        <label className="block text-xs font-medium text-[#242522] mb-1.5">Investigator Count</label>
                        <input
                          type="number"
                          min="1"
                          required
                          className="w-full rounded-xl border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none"
                          value={numberOfDoctors}
                          onChange={(e) => setNumberOfDoctors(parseInt(e.target.value) || 1)}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#242522] mb-1.5">Estimated Budget</label>
                        <input
                          required
                          className="w-full rounded-xl border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none"
                          placeholder="e.g. ₹50,00,000"
                          value={totalBudget}
                          onChange={(e) => setTotalBudget(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="mt-6 flex justify-end gap-2.5 pt-4 border-t border-[#DED8CB]/60">
                      <button
                        type="button"
                        className="rounded-xl border border-[#DED8CB] bg-[#FAF8F5] px-4 py-2 text-xs font-medium text-[#242522] hover:bg-[#EEEAE0]"
                        onClick={() => setRequestingDrug(null)}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={submittingBid}
                        className="rounded-xl bg-[#242522] px-4 py-2 text-xs font-medium text-[#FCFAF6] hover:bg-[#333530] disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {submittingBid ? "Transmitting..." : "Send Proposal"}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {availableDrugs.map((d) => (
                <div key={d.id} className="flex flex-col justify-between rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-5 shadow-xs">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-serif text-base font-medium text-[#242522]">{d.drug_name}</h4>
                        <p className="text-[11px] font-medium text-[#52685A]">{d.company_name}</p>
                        <p className="text-xs text-[#6F7068] mt-1">
                          {d.therapeutic_area}
                          {d.target_indication && ` • ${d.target_indication}`}
                        </p>
                        {d.mechanism_of_action && (
                          <p className="text-[11px] text-[#6F7068]/80 mt-0.5">MoA: {d.mechanism_of_action}</p>
                        )}
                      </div>
                      <span className="rounded-full bg-[#EEEAE0] px-2.5 py-0.5 text-[10px] font-medium text-[#242522]">
                        {d.phase}
                      </span>
                    </div>
                    <p className="mt-3 text-xs text-[#6F7068] line-clamp-3 leading-relaxed">{d.description}</p>
                  </div>
                  <button
                    className="mt-5 w-full rounded-xl bg-[#242522] px-4 py-2.5 text-xs font-medium text-[#FCFAF6] hover:bg-[#333530] transition-colors"
                    onClick={() => setRequestingDrug(d)}
                  >
                    Request Collaboration
                  </button>
                </div>
              ))}
              {availableDrugs.length === 0 && (
                <div className="col-span-full py-12 text-center text-xs text-[#6F7068]">
                  No new research pipeline opportunities available at this time.
                </div>
              )}
            </div>
          )}

          {activeTab === "pending" && (
            <div className="space-y-3">
              {pendingRequests.map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded-xl border border-[#DED8CB] bg-[#FCFAF6] p-4 shadow-xs">
                  <div>
                    <h4 className="font-serif text-sm font-medium text-[#242522]">Collaboration Dossier: {r.drug_name}</h4>
                    <p className="text-xs text-[#6F7068]">Transmitted to: {r.pharma_company_name}</p>
                    <p className="mt-1 text-xs italic text-[#6F7068]">"{r.message}"</p>
                  </div>
                  <span className="rounded-full bg-[#B88648]/15 px-3 py-1 text-xs font-medium text-[#B88648]">
                    Pending Sponsor Review
                  </span>
                </div>
              ))}
              {pendingRequests.length === 0 && (
                <div className="py-12 text-center text-xs text-[#6F7068]">No pending collaboration requests.</div>
              )}
            </div>
          )}

          {activeTab === "collaborations" && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {reviewingCollab && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#242522]/40 backdrop-blur-xs p-4">
                  <div className="w-full max-w-xl max-h-[85vh] flex flex-col rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] shadow-xl overflow-hidden">
                    <div className="p-6 border-b border-[#DED8CB]/60 bg-[#FAF8F5]">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-serif text-lg font-medium text-[#242522]">
                            Clinical Investigator Applicants
                          </h3>
                          <p className="mt-1 text-xs text-[#6F7068]">
                            Review credentialed doctors applying to research for <span className="font-semibold text-navy">{reviewingCollab.drug_name}</span>.
                          </p>
                        </div>
                        <span className="rounded-full bg-[#EEEAE0] px-3 py-1 text-xs font-semibold text-[#242522]">
                          Target: {reviewingCollab.number_of_doctors || 1} Doctor{(reviewingCollab.number_of_doctors || 1) > 1 ? "s" : ""}
                        </span>
                      </div>
                    </div>

                    <div className="p-6 overflow-y-auto space-y-4 flex-1">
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
                                  <p className="text-xs text-[#52685A] mt-0.5 font-medium">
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
                              <div className="mt-2.5 rounded-lg bg-[#FAF8F5] p-2.5 text-xs text-slate-700 border border-[#DED8CB]/60">
                                <span className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">Clinical Note / Pitch</span>
                                <p className="italic">"{app.notes}"</p>
                              </div>
                            )}

                            {app.status === "Pending" && (
                              <div className="mt-3 flex justify-end gap-2 pt-2 border-t border-slate-100">
                                <button
                                  type="button"
                                  onClick={() => handleDecideApplicant(app.id, "Rejected")}
                                  className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50 transition-colors"
                                >
                                  Decline
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDecideApplicant(app.id, "Accepted")}
                                  className="rounded-lg bg-teal px-3 py-1.5 text-xs font-bold text-white hover:bg-teal/90 transition-colors shadow-2xs"
                                >
                                  Accept Investigator
                                </button>
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>

                    <div className="p-4 border-t border-[#DED8CB]/60 bg-[#FAF8F5] flex justify-end">
                      <button
                        type="button"
                        className="rounded-xl border border-[#DED8CB] bg-white px-4 py-2 text-xs font-medium text-[#242522] hover:bg-[#EEEAE0]"
                        onClick={() => setReviewingCollab(null)}
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {activeCollabs.map((r) => (
                <div key={r.id} className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-5 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEEAE0] text-[#52685A]">
                        <Link2 className="h-4 w-4 stroke-[1.75]" />
                      </div>
                      <div>
                        <h4 className="font-serif text-base font-medium text-[#242522]">{r.drug_name}</h4>
                        <p className="text-xs text-[#6F7068]">Sponsor: {r.pharma_company_name}</p>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600 bg-white p-2.5 rounded-xl border border-slate-200">
                      <div>
                        <span className="block text-[10px] text-slate-400 uppercase font-semibold">Budget</span>
                        <span className="font-bold text-navy">{r.proposed_budget || "Agreed"}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-400 uppercase font-semibold">Target Doctors</span>
                        <span className="font-bold text-navy">{r.number_of_doctors || 1}</span>
                      </div>
                    </div>

                    {r.assigned_doctors && (
                      <div className="mt-3 text-xs text-[#242522] bg-[#FAF8F5] p-2.5 rounded-xl border border-[#DED8CB]/60">
                        <span className="text-[10px] text-[#6F7068] block uppercase tracking-wider font-semibold mb-0.5">Assigned Investigators</span>
                        {r.assigned_doctors}
                      </div>
                    )}
                  </div>

                  <button
                    className="mt-4 w-full rounded-xl bg-[#242522] px-4 py-2.5 text-xs font-medium text-[#FCFAF6] hover:bg-[#333530] transition-colors shadow-2xs"
                    onClick={() => openApplicantReview(r)}
                  >
                    Review Doctor Applicants
                  </button>
                </div>
              ))}
              {activeCollabs.length === 0 && (
                <div className="col-span-full py-12 text-center text-xs text-[#6F7068]">
                  No active collaborations established yet.
                </div>
              )}
            </div>
          )}

          {activeTab === "history" && (
            <div className="space-y-3">
              <div className="mb-4">
                <p className="text-xs text-[#6F7068]">
                  Historical proposals that were declined or auto-closed when the sponsor selected another investigator network.
                </p>
              </div>
              {rejectedRequests.map((r) => (
                <div key={r.id} className="flex flex-col sm:flex-row sm:items-center justify-between rounded-xl border border-[#DED8CB] bg-[#FCFAF6] p-4 shadow-xs gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-serif text-sm font-medium text-[#242522]">{r.drug_name || "Investigational Drug"}</h4>
                      <span className="rounded-full bg-red-50 text-red-700 border border-red-200 px-2 py-0.5 text-[10px] font-bold">
                        Declined / Closed
                      </span>
                    </div>
                    <p className="text-xs text-[#6F7068] mt-0.5">Sponsor: {r.pharma_company_name || r.pharma_email}</p>
                    <div className="mt-2 flex flex-wrap gap-4 text-[11px] text-slate-500">
                      <span>Proposed Budget: <strong className="text-slate-700">{r.proposed_budget || "N/A"}</strong></span>
                      <span>Target Doctors: <strong className="text-slate-700">{r.number_of_doctors || 1}</strong></span>
                    </div>
                    {r.message && <p className="mt-1 text-xs italic text-[#6F7068]">"{r.message}"</p>}
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[11px] text-slate-400">
                      {r.created_at ? new Date(r.created_at).toLocaleDateString() : ""}
                    </span>
                  </div>
                </div>
              ))}
              {rejectedRequests.length === 0 && (
                <div className="py-12 text-center text-xs text-[#6F7068] bg-white rounded-xl border border-[#DED8CB]">
                  No past declined or closed proposals on record.
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
