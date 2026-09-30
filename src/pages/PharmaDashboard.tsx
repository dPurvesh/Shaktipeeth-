import { FlaskConical, Link2, Plus, Users, UserRoundCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import {
  fetchStakeholderVerificationStatus,
  fetchPharmaDrugs,
  createPharmaDrug,
  fetchCroPharmaCollaborations,
  updateCollaborationStatus,
  proposeTrial,
  fetchPharmaTrials,
  fetchPharmaApplications,
  updateApplicationStatus,
  proposeDrugForResearch,
  fetchCroRecruitmentRequests,
  decideCroRecruitmentRequest,
} from "../lib/supabaseApi";
import { CANCER_TYPES, OTHER_CANCER_LABEL, parseDiagnosisValue, formatDiagnosisForStorage } from "../constants/cancerTypes";

type TabId = "drugs" | "collaborations" | "requests" | "proposals" | "enrollments" | "cro-recruitment";

export function PharmaDashboard() {
  const { user, showToast } = useApp();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabId>("drugs");
  
  const [drugs, setDrugs] = useState<any[]>([]);
  const [collaborations, setCollaborations] = useState<any[]>([]);
  
  const [showAddForm, setShowAddForm] = useState(false);
  const [drugForm, setDrugForm] = useState({ drugName: "", therapeuticArea: "", targetIndication: "", mechanismOfAction: "", phase: "Pre-clinical", description: "" });

  const [proposedTrials, setProposedTrials] = useState<any[]>([]);
  const [showProposeForm, setShowProposeForm] = useState(false);
  const [trialForm, setTrialForm] = useState({ title: "", area: "", phase: "Phase I", location: "", state: "", description: "", eligibility: "", needsCroRecruitment: false, targetInvestigatorSpecialty: "", targetInvestigatorCount: "" });
  const [trialAreaFilter, setTrialAreaFilter] = useState("All");

  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [croRecruitmentRequests, setCroRecruitmentRequests] = useState<any[]>([]);

  useEffect(() => {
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
  }, [user, navigate]);

  useEffect(() => {
    if (!user) return;
    fetchPharmaDrugs(user.email).then(setDrugs).catch(console.error);
    fetchCroPharmaCollaborations(user.email, "Pharma Company").then(setCollaborations).catch(console.error);
    fetchPharmaTrials(user.email).then(setProposedTrials).catch(console.error);
    fetchPharmaApplications(user.email).then(setEnrollments).catch(console.error);
    fetchCroRecruitmentRequests(user.email).then(setCroRecruitmentRequests).catch(console.error);
  }, [user]);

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
      setShowAddForm(false);
      setDrugForm({ drugName: "", therapeuticArea: "", targetIndication: "", mechanismOfAction: "", phase: "Pre-clinical", description: "" });
      const updated = await fetchPharmaDrugs(user.email);
      setDrugs(updated);
    } catch (error) {
      showToast("Failed to add drug.", "error");
    }
  };

  const handleProposeFromDrug = (d: any) => {
    setTrialForm({
      title: d.drug_name,
      area: d.therapeutic_area,
      phase: d.phase,
      location: "",
      state: "",
      description: d.description,
      eligibility: "",
      needsCroRecruitment: false,
      targetInvestigatorSpecialty: "",
      targetInvestigatorCount: "",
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
    } catch (error) {
      showToast("Failed to propose drug for research.", "error");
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
      showToast("Failed to update status", "error");
    }
  };

  const handleCroRequestDecision = async (request: any, status: "Accepted" | "Rejected") => {
    try {
      await decideCroRecruitmentRequest(request, status);
      showToast(`CRO recruitment request ${status.toLowerCase()}.`, "success");
      if (user) setCroRecruitmentRequests(await fetchCroRecruitmentRequests(user.email));
    } catch (error) {
      showToast("Could not update the CRO recruitment request.", "error");
    }
  };

  const handleEnrollmentDecision = async (id: string, status: "Accepted" | "Rejected by Pharma") => {
    if (!user) return;
    try {
      await updateApplicationStatus(id, status, undefined, { email: user.email, role: "pharma" });
      showToast(status === "Accepted" ? "Patient application approved. The doctor has been notified." : "Patient application declined.", "success");
      setEnrollments(await fetchPharmaApplications(user.email));
    } catch (error) {
      showToast("Could not update the patient application.", "error");
    }
  };

  const handleProposeTrial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      await proposeTrial({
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
        proposerEmail: user.email
        , needsCroRecruitment: trialForm.needsCroRecruitment
        , targetInvestigatorSpecialty: trialForm.targetInvestigatorSpecialty
        , targetInvestigatorCount: Number(trialForm.targetInvestigatorCount) || null
      });
      showToast("Trial proposed successfully! Awaiting Admin verification.", "success");
      setShowProposeForm(false);
      setTrialForm({ title: "", area: "", phase: "Phase I", location: "", state: "", description: "", eligibility: "", needsCroRecruitment: false, targetInvestigatorSpecialty: "", targetInvestigatorCount: "" });
      const updated = await fetchPharmaTrials(user.email);
      setProposedTrials(updated);
    } catch (error) {
      showToast("Failed to propose trial.", "error");
    }
  };

  const pendingRequests = collaborations.filter(c => c.status === "Pending" && c.initiated_by === "CRO");
  const activeCollabs = collaborations.filter(c => c.status === "Accepted");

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
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#52685A]">Biopharma Sponsor Portal</span>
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
              <h2 className="text-xs font-semibold text-[#242522] leading-tight">Biopharma Sponsor</h2>
              <p className="text-[10px] text-[#6F7068]">Therapeutic Pipeline</p>
            </div>
          </div>
          <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
            <button
              onClick={() => setActiveTab("drugs")}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                activeTab === "drugs"
                  ? "bg-[#FAF8F5] border border-[#DED8CB] text-[#242522] shadow-xs"
                  : "text-[#6F7068] hover:bg-[#FAF8F5] hover:text-[#242522]"
              }`}
            >
              <FlaskConical className={`h-4 w-4 stroke-[1.75] ${activeTab === "drugs" ? "text-[#52685A]" : "text-[#6F7068]"}`} />
              My Drugs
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
              Active Research
            </button>
            <button
              onClick={() => setActiveTab("requests")}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                activeTab === "requests"
                  ? "bg-[#FAF8F5] border border-[#DED8CB] text-[#242522] shadow-xs"
                  : "text-[#6F7068] hover:bg-[#FAF8F5] hover:text-[#242522]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Users className={`h-4 w-4 stroke-[1.75] ${activeTab === "requests" ? "text-[#52685A]" : "text-[#6F7068]"}`} />
                <span>Inbound Requests</span>
              </div>
              {pendingRequests.length > 0 && (
                <span className="rounded-full bg-[#EEEAE0] px-2 py-0.5 text-[10px] font-medium text-[#242522]">
                  {pendingRequests.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab("proposals")}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                activeTab === "proposals"
                  ? "bg-[#FAF8F5] border border-[#DED8CB] text-[#242522] shadow-xs"
                  : "text-[#6F7068] hover:bg-[#FAF8F5] hover:text-[#242522]"
              }`}
            >
              <Plus className={`h-4 w-4 stroke-[1.75] ${activeTab === "proposals" ? "text-[#52685A]" : "text-[#6F7068]"}`} />
              Trial Proposals
            </button>
            <button
              onClick={() => setActiveTab("cro-recruitment")}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                activeTab === "cro-recruitment"
                  ? "bg-[#FAF8F5] border border-[#DED8CB] text-[#242522] shadow-xs"
                  : "text-[#6F7068] hover:bg-[#FAF8F5] hover:text-[#242522]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <UserRoundCheck className={`h-4 w-4 stroke-[1.75] ${activeTab === "cro-recruitment" ? "text-[#52685A]" : "text-[#6F7068]"}`} />
                <span>CRO Recruitment</span>
              </div>
              {croRecruitmentRequests.filter(r => r.status === "Requested").length > 0 && (
                <span className="rounded-full bg-[#EEEAE0] px-2 py-0.5 text-[10px] font-medium text-[#242522]">
                  {croRecruitmentRequests.filter(r => r.status === "Requested").length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab("enrollments")}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                activeTab === "enrollments"
                  ? "bg-[#FAF8F5] border border-[#DED8CB] text-[#242522] shadow-xs"
                  : "text-[#6F7068] hover:bg-[#FAF8F5] hover:text-[#242522]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Users className={`h-4 w-4 stroke-[1.75] ${activeTab === "enrollments" ? "text-[#52685A]" : "text-[#6F7068]"}`} />
                <span>Patient Enrollments</span>
              </div>
              {enrollments.filter(e => e.status === "Pending").length > 0 && (
                <span className="rounded-full bg-[#EEEAE0] px-2 py-0.5 text-[10px] font-medium text-[#242522]">
                  {enrollments.filter(e => e.status === "Pending").length}
                </span>
              )}
            </button>
          </nav>
        </aside>

        <main className="flex-1 overflow-y-auto p-4 sm:p-8 bg-[#F6F3EC] relative">
          <header className="mb-6 flex items-center justify-between border-b border-[#DED8CB]/60 pb-4">
            <h1 className="font-serif text-2xl font-medium text-[#242522] tracking-tight flex items-center gap-2.5">
              {activeTab === "drugs" && (
                <>
                  <span className="text-[#52685A] bg-[#EEEAE0] p-1.5 rounded-lg">
                    <FlaskConical className="h-4 w-4 stroke-[1.75]" />
                  </span>
                  Drug Development Portfolio
                </>
              )}
              {activeTab === "collaborations" && (
                <>
                  <span className="text-[#52685A] bg-[#EEEAE0] p-1.5 rounded-lg">
                    <Link2 className="h-4 w-4 stroke-[1.75]" />
                  </span>
                  Active Research Collaborations
                </>
              )}
              {activeTab === "requests" && (
                <>
                  <span className="text-[#52685A] bg-[#EEEAE0] p-1.5 rounded-lg">
                    <Users className="h-4 w-4 stroke-[1.75]" />
                  </span>
                  Inbound CRO Expressions of Interest
                </>
              )}
              {activeTab === "proposals" && (
                <>
                  <span className="text-[#52685A] bg-[#EEEAE0] p-1.5 rounded-lg">
                    <Plus className="h-4 w-4 stroke-[1.75]" />
                  </span>
                  Clinical Trial Protocols & Proposals
                </>
              )}
              {activeTab === "enrollments" && (
                <>
                  <span className="text-[#52685A] bg-[#EEEAE0] p-1.5 rounded-lg">
                    <Users className="h-4 w-4 stroke-[1.75]" />
                  </span>
                  Patient Enrollment Applications
                </>
              )}
              {activeTab === "cro-recruitment" && (
                <>
                  <span className="text-[#52685A] bg-[#EEEAE0] p-1.5 rounded-lg">
                    <UserRoundCheck className="h-4 w-4 stroke-[1.75]" />
                  </span>
                  CRO Site & Investigator Recruitment
                </>
              )}
            </h1>
            {activeTab === "drugs" && (
              <button
                className="flex items-center gap-1.5 rounded-xl bg-[#242522] px-4 py-2 text-xs font-medium text-[#FCFAF6] hover:bg-[#333530] transition-colors"
                onClick={() => setShowAddForm(!showAddForm)}
              >
                <Plus className="h-3.5 w-3.5" /> Add Drug Candidate
              </button>
            )}
            {activeTab === "proposals" && (
              <button
                className="flex items-center gap-1.5 rounded-xl bg-[#242522] px-4 py-2 text-xs font-medium text-[#FCFAF6] hover:bg-[#333530] transition-colors"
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
                <h3 className="mb-4 text-lg font-bold text-navy">Add New Drug in Pipeline</h3>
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
                        <option>Pre-clinical</option><option>Phase I</option><option>Phase II</option><option>Phase III</option>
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
                  <button type="button" className="rounded-md border border-slate-300 px-4 py-2 font-bold text-navy hover:bg-slate-100" onClick={() => setShowAddForm(false)}>Cancel</button>
                  <button type="submit" className="rounded-md bg-teal px-4 py-2 font-bold text-white hover:bg-teal/90">Save Drug</button>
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
                  <div className="mt-4 flex justify-end">
                    {(() => {
                      const existingTrial = proposedTrials.find(t => t.title === d.drug_name);
                      
                      return (
                        <div className="flex flex-col gap-2 w-full">
                          {existingTrial ? (
                            <span className={`block text-center w-full px-3 py-1.5 rounded-md text-xs font-bold ${existingTrial.approval_status === "Approved" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                              Trial {existingTrial.approval_status}
                            </span>
                          ) : (
                            <button onClick={() => handleProposeFromDrug(d)} className="block w-full text-center text-xs font-bold text-teal hover:text-navy px-3 py-1.5 bg-teal/10 hover:bg-teal/20 rounded-md transition-colors">
                              Propose as Public Trial
                            </button>
                          )}
                          
                          {d.status !== "Pending Approval" && d.status !== "Approved for Research" ? (
                            <button onClick={() => handleProposeForResearch(d.id)} className="block w-full text-center text-xs font-bold text-white bg-navy hover:bg-navy/90 px-3 py-1.5 rounded-md transition-colors">
                              Propose for Research (CROs)
                            </button>
                          ) : (
                            <span className={`block text-center w-full px-3 py-1.5 rounded-md text-xs font-bold ${d.status === "Approved for Research" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                              Research {d.status}
                            </span>
                          )}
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
                  <div key={drugName} className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-6 shadow-xs">
                    <div className="flex items-center justify-between border-b border-[#DED8CB]/60 pb-3 mb-4">
                      <div>
                        <h3 className="font-serif text-lg font-medium text-[#242522]">{drugName}</h3>
                        <p className="text-xs text-[#52685A] font-medium">
                          {bids.length} competing CRO proposal{bids.length > 1 ? "s" : ""} awaiting your selection
                        </p>
                      </div>
                      <span className="rounded-full bg-[#EEEAE0] px-3 py-1 text-xs font-semibold text-[#242522]">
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
                              </div>
                              <span className="rounded-full bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 text-[10px] font-bold">
                                Pending
                              </span>
                            </div>

                            <p className="mt-3 text-xs italic text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                              "{r.message}"
                            </p>

                            <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-bold text-slate-700">
                              <div className="bg-[#FAF8F5] p-2 rounded border border-[#DED8CB]/60">
                                <span className="block text-[10px] text-slate-400 uppercase font-semibold">Doctors</span>
                                <span>{r.number_of_doctors || 1} Investigators</span>
                              </div>
                              <div className="bg-[#FAF8F5] p-2 rounded border border-[#DED8CB]/60">
                                <span className="block text-[10px] text-slate-400 uppercase font-semibold">Proposed Budget</span>
                                <span className="text-[#52685A]">{r.proposed_budget || "Not specified"}</span>
                              </div>
                            </div>
                          </div>

                          <div className="mt-4 flex gap-2 pt-3 border-t border-slate-100">
                            <button
                              type="button"
                              className="flex-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50 transition-colors"
                              onClick={() => handleStatus(r.id, "Rejected")}
                            >
                              Reject Bid
                            </button>
                            <button
                              type="button"
                              className="flex-1 rounded-lg bg-teal px-3 py-1.5 text-xs font-bold text-white hover:bg-teal/90 transition-colors shadow-xs"
                              onClick={() => handleStatus(r.id, "Accepted")}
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
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {activeCollabs.map(r => (
              <div key={r.id} className="rounded-xl border border-teal/20 bg-teal/5 p-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal/10 text-teal">
                    <Link2 className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-navy">{r.drug_name}</h4>
                    <p className="text-sm text-slate-600">CRO Partner: {r.cro_email}</p>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-slate-500">
                      <p>Budget: <span className="font-bold text-navy">{r.proposed_budget}</span></p>
                      <p>Doctors: <span className="font-bold text-navy">{r.number_of_doctors}</span></p>
                    </div>
                  </div>
                </div>
                {r.assigned_doctors && (
                  <div className="mt-4 pt-3 border-t border-teal/10">
                    <p className="text-xs uppercase tracking-wider font-bold text-slate-400 mb-1">Assigned Doctors</p>
                    <p className="text-sm font-semibold text-navy bg-white p-2 rounded border border-slate-100">{r.assigned_doctors}</p>
                  </div>
                )}
              </div>
            ))}
            {activeCollabs.length === 0 && <div className="col-span-full py-12 text-center text-slate-500">No active research collaborations yet.</div>}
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
                      <option>Phase I</option><option>Phase II</option><option>Phase III</option><option>Phase IV</option>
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
                  <label className="flex items-center gap-3 rounded-lg border border-teal/20 bg-teal/5 p-4 md:col-span-2">
                    <input type="checkbox" checked={trialForm.needsCroRecruitment} onChange={e => setTrialForm({...trialForm, needsCroRecruitment: e.target.checked})} />
                    <span className="font-bold text-navy">Needs CRO support for investigator recruitment</span>
                  </label>
                  {trialForm.needsCroRecruitment && <>
                    <label className="block"><span className="form-label">Target investigator specialty</span><input required className="form-field" placeholder="e.g. Medical Oncology" value={trialForm.targetInvestigatorSpecialty} onChange={e => setTrialForm({...trialForm, targetInvestigatorSpecialty: e.target.value})} /></label>
                    <label className="block"><span className="form-label">Target investigator count</span><input required type="number" min="1" className="form-field" value={trialForm.targetInvestigatorCount} onChange={e => setTrialForm({...trialForm, targetInvestigatorCount: e.target.value})} /></label>
                  </>}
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
                  {CANCER_TYPES.map((item) => (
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
      {activeTab === "cro-recruitment" && (
        <div className="space-y-4">
          {croRecruitmentRequests.map((request) => (
            <article key={request.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div><p className="text-xs font-bold uppercase tracking-widest text-teal">{request.trials?.title || request.trial_id}</p><h3 className="mt-1 text-lg font-bold text-navy">{request.cro_verifications?.company_name || "Verified CRO"}</h3><p className="text-sm text-slate-600">{request.cro_verifications?.email}</p><p className="mt-2 text-sm text-slate-600">Target: {request.trials?.target_investigator_count || "Not specified"} investigators · {request.trials?.target_investigator_specialty || "Open specialty"}</p><p className="mt-2 text-sm italic text-slate-500">{request.message}</p></div>
                <div className="flex items-center gap-2"><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">{request.status}</span>{request.status === "Requested" && <><button type="button" onClick={() => void handleCroRequestDecision(request, "Rejected")} className="rounded-md border border-red-200 px-3 py-2 text-sm font-bold text-red-700">Reject</button><button type="button" onClick={() => void handleCroRequestDecision(request, "Accepted")} className="rounded-md bg-teal px-3 py-2 text-sm font-bold text-white">Accept CRO</button></>}</div>
              </div>
            </article>
          ))}
          {croRecruitmentRequests.length === 0 && <p className="rounded-xl bg-white p-8 text-slate-500">No CRO recruitment requests yet.</p>}
        </div>
      )}
      {activeTab === "enrollments" && (
        <div className="animate-in fade-in duration-300 pt-8">
          <section className="py-8">
            <div className="container-page">
              <div className="mb-6">
                <h2 className="text-2xl font-extrabold text-navy">Patient Enrollments</h2>
                <p className="text-slate-500">Review Admin-verified patient applications for your clinical trials. Only the minimum eligibility data is shared here.</p>
              </div>

              {enrollments.filter(app => app.status === "Pending Pharma Acceptance").length > 0 && (
                <section className="mb-8">
                  <h3 className="mb-4 text-lg font-bold text-navy">Awaiting your decision</h3>
                  <div className="grid gap-4">
                    {enrollments.filter(app => app.status === "Pending Pharma Acceptance").map((app) => (
                      <article key={app.id} className="contrast-panel rounded-md border border-amber-200 bg-amber-50/40 p-5 shadow-sm">
                        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                          <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-teal">Admin verified · {app.trialTitle}</p>
                            <h4 className="mt-1 text-xl font-bold text-navy">{app.patientName}</h4>
                            <p className="text-sm text-slate-600">{app.patientEmail}</p>
                            <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                              <div><span className="block text-xs font-bold uppercase text-slate-500">Cancer type</span>{app.cancerType || "Not provided"}</div>
                              <div><span className="block text-xs font-bold uppercase text-slate-500">Stage</span>{app.cancerStage || "Not provided"}</div>
                              <div><span className="block text-xs font-bold uppercase text-slate-500">Treating doctor</span>{app.doctorName || app.applicantEmail}</div>
                            </div>
                          </div>
                          <div className="flex shrink-0 gap-3">
                            <button onClick={() => void handleEnrollmentDecision(app.id, "Rejected by Pharma")} className="rounded-md border border-red-200 px-4 py-2 font-bold text-red-700 hover:bg-red-50">Decline</button>
                            <button onClick={() => void handleEnrollmentDecision(app.id, "Accepted")} className="rounded-md bg-teal px-4 py-2 font-bold text-white hover:bg-teal/90">Approve</button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              )}

              <div className="grid gap-6">
                  {enrollments.filter(app => app.status === "Accepted").length === 0 ? (
                    <div className="contrast-panel rounded-md border border-slate-200 bg-white p-8 text-center shadow-sm">
                      <p className="text-slate-500">No active patient enrollments for your trials yet.</p>
                    </div>
                  ) : (
                    enrollments.filter(app => app.status === "Accepted").map((app) => (
                      <div key={app.id} className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
                      <div className="flex flex-col lg:flex-row gap-6 justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-teal">Trial:</span>
                            <span className="text-sm font-bold text-navy">{app.trialTitle}</span>
                          </div>
                          
                          <h3 className="text-xl font-bold text-navy mb-4">
                            {app.patientName}
                          </h3>
                          
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-md border border-slate-100 mb-4 text-sm">
                            <div><span className="block text-slate-500 font-bold mb-1">Age</span>{app.age}</div>
                            <div><span className="block text-slate-500 font-bold mb-1">Gender</span>{app.gender}</div>
                            <div><span className="block text-slate-500 font-bold mb-1">Cancer Type</span>{app.cancerType}</div>
                            <div><span className="block text-slate-500 font-bold mb-1">Stage</span>{app.cancerStage}</div>
                            <div className="col-span-2"><span className="block text-slate-500 font-bold mb-1">Biomarkers</span>{app.biomarkers || "None"}</div>
                            <div className="col-span-2"><span className="block text-slate-500 font-bold mb-1">ECOG Status</span>{app.performanceStatus}</div>
                            <div className="col-span-4"><span className="block text-slate-500 font-bold mb-1">Prior Treatments</span>{app.priorTreatments || "None"}</div>
                          </div>
                          
                          <div>
                            <span className="block text-slate-500 font-bold mb-1 text-sm">Doctor's Clinical Summary</span>
                            <p className="text-sm text-slate-700 bg-white p-3 rounded border border-slate-200">{app.summary}</p>
                          </div>
                          
                          <div className="mt-4 text-sm text-slate-500">
                            <span className="font-bold">Applicant:</span> {app.applicantType} ({app.applicantEmail}) 
                            {app.doctorName && ` | Doctor: ${app.doctorName}`}
                          </div>
                        </div>
                        
                        <div className="shrink-0 flex flex-col gap-3 min-w-[150px] text-right">
                          <div className="mb-2">
                            <span className={`inline-block rounded-full px-3 py-1 text-sm font-bold ${
                              app.status === "Accepted" ? "bg-emerald-100 text-emerald-800" :
                              app.status.startsWith("Rejected") ? "bg-red-100 text-red-800" :
                              app.status === "Withdrawn" ? "bg-slate-100 text-slate-600" :
                              "bg-amber-100 text-amber-800"
                            }`}>
                              {app.status}
                            </span>
                          </div>
                          
                          {app.rejectionReason && (
                            <div className="text-left mt-2 text-xs text-red-600 bg-red-50 p-2 rounded">
                              <span className="font-bold">Reason:</span> {app.rejectionReason}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </div>
      )}
      </main>
    </div>
  </div>
);
}
