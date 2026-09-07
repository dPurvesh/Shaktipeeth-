import { FlaskConical, Link2, Plus, Users, UserRoundCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
<<<<<<< HEAD
import { fetchStakeholderVerificationStatus, fetchPharmaDrugs, createPharmaDrug, fetchCroPharmaCollaborations, updateCollaborationStatus, proposeTrial, fetchPharmaTrials, fetchPharmaApplications, updateApplicationStatus, proposeDrugForResearch } from "../lib/supabaseApi";
=======
import { fetchStakeholderVerificationStatus, fetchPharmaDrugs, createPharmaDrug, fetchCroPharmaCollaborations, updateCollaborationStatus, proposeTrial, fetchPharmaTrials, fetchPharmaApplications, updateApplicationStatus, fetchCroRecruitmentRequests, decideCroRecruitmentRequest } from "../lib/supabaseApi";
>>>>>>> origin/main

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
      eligibility: ""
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
    <div className="flex flex-col min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 flex h-20 w-full items-center justify-between border-b border-white/10 bg-gradient-to-r from-navy to-[#0e3a5e] px-4 sm:px-6 shadow-md">
        <div className="flex items-center gap-3 cursor-pointer group" onClick={() => navigate("/")}>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal to-emerald-500 text-white shadow-lg shadow-teal/20 transition-transform group-hover:scale-105">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="h-6 w-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 2L2 7l10 5 10-5-10-5z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M2 17l10 5 10-5" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M2 12l10 5 10-5" />
            </svg>
          </div>
          <div className="hidden sm:block">
            <span className="block text-xl font-extrabold text-white leading-none">Shaktipeeth</span>
            <span className="block text-[10px] font-bold uppercase tracking-widest text-emerald-300">Clinical Trial Consortium</span>
          </div>
        </div>

        <div className="flex items-center gap-5">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-bold text-white">{user.name}</p>
            <p className="text-xs text-slate-300 font-medium">{user.email}</p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-teal to-emerald-500 text-lg font-extrabold text-white shadow-lg ring-2 ring-white/20">
            {user.name.charAt(0)}
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-72 border-r border-slate-200 bg-white hidden lg:flex lg:flex-col shrink-0 shadow-sm relative z-10">
          <div className="flex items-center px-6 py-8 border-b border-slate-100">
            <div className="h-10 w-10 rounded-xl bg-teal/10 flex items-center justify-center mr-3 text-teal">
              <FlaskConical className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-navy leading-tight">Pharma</h2>
              <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Portal</p>
            </div>
          </div>
          <nav className="flex-1 space-y-2 px-4 py-6 overflow-y-auto">
            <button onClick={() => setActiveTab("drugs")} className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold transition-all ${activeTab === "drugs" ? "bg-teal/10 text-teal translate-x-1" : "text-slate-500 hover:bg-slate-50 hover:text-navy"}`}>
              <FlaskConical className="h-5 w-5" /> My Drugs
            </button>
            <button onClick={() => setActiveTab("collaborations")} className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold transition-all ${activeTab === "collaborations" ? "bg-teal/10 text-teal translate-x-1" : "text-slate-500 hover:bg-slate-50 hover:text-navy"}`}>
              <Link2 className="h-5 w-5" /> Active Research
            </button>
            <button onClick={() => setActiveTab("requests")} className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm font-bold transition-all ${activeTab === "requests" ? "bg-teal/10 text-teal translate-x-1" : "text-slate-500 hover:bg-slate-50 hover:text-navy"}`}>
              <div className="flex items-center gap-3"><Users className="h-5 w-5" /> Requests</div>
              {pendingRequests.length > 0 && <span className="rounded-full bg-teal px-2 py-0.5 text-xs text-white">{pendingRequests.length}</span>}
            </button>
            <button onClick={() => setActiveTab("proposals")} className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold transition-all ${activeTab === "proposals" ? "bg-teal/10 text-teal translate-x-1" : "text-slate-500 hover:bg-slate-50 hover:text-navy"}`}>
              <Plus className="h-5 w-5" /> Trial Proposals
            </button>
            <button onClick={() => setActiveTab("cro-recruitment")} className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm font-bold transition-all ${activeTab === "cro-recruitment" ? "bg-teal/10 text-teal translate-x-1" : "text-slate-500 hover:bg-slate-50 hover:text-navy"}`}>
              <div className="flex items-center gap-3"><UserRoundCheck className="h-5 w-5" /> CRO Recruitment</div>
              {croRecruitmentRequests.filter(r => r.status === "Requested").length > 0 && <span className="rounded-full bg-teal px-2 py-0.5 text-xs text-white">{croRecruitmentRequests.filter(r => r.status === "Requested").length}</span>}
            </button>
            <button onClick={() => setActiveTab("enrollments")} className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm font-bold transition-all ${activeTab === "enrollments" ? "bg-teal/10 text-teal translate-x-1" : "text-slate-500 hover:bg-slate-50 hover:text-navy"}`}>
              <div className="flex items-center gap-3"><Users className="h-5 w-5" /> Patient Enrollments</div>
              {enrollments.filter(e => e.status === "Pending").length > 0 && <span className="rounded-full bg-teal px-2 py-0.5 text-xs text-white">{enrollments.filter(e => e.status === "Pending").length}</span>}
            </button>
          </nav>
        </aside>

        <main className="flex-1 overflow-y-auto p-4 sm:p-8 lg:p-10 bg-slate-50 relative">
          <header className="mb-10 flex items-center justify-between border-b border-slate-200/60 pb-6">
            <h1 className="text-3xl font-extrabold text-navy tracking-tight flex items-center gap-3">
              {activeTab === "drugs" && <><span className="text-teal bg-teal/10 p-2 rounded-lg"><FlaskConical className="h-6 w-6" /></span> Drug Portfolio</>}
              {activeTab === "collaborations" && <><span className="text-teal bg-teal/10 p-2 rounded-lg"><Link2 className="h-6 w-6" /></span> Active Research</>}
              {activeTab === "requests" && <><span className="text-teal bg-teal/10 p-2 rounded-lg"><Users className="h-6 w-6" /></span> Inbound CRO Requests</>}
              {activeTab === "proposals" && <><span className="text-teal bg-teal/10 p-2 rounded-lg"><Plus className="h-6 w-6" /></span> Trial Proposals</>}
              {activeTab === "enrollments" && <><span className="text-teal bg-teal/10 p-2 rounded-lg"><Users className="h-6 w-6" /></span> Patient Enrollments</>}
              {activeTab === "cro-recruitment" && <><span className="text-teal bg-teal/10 p-2 rounded-lg"><UserRoundCheck className="h-6 w-6" /></span> CRO Recruitment Requests</>}
            </h1>
            {activeTab === "drugs" && (
              <button className="flex items-center rounded-xl bg-gradient-to-r from-teal to-emerald-500 px-5 py-2.5 font-bold text-white shadow-lg shadow-teal/20 hover:shadow-xl hover:-translate-y-0.5 transition-all" onClick={() => setShowAddForm(!showAddForm)}>
                <Plus className="mr-2 h-5 w-5" /> Add Drug
              </button>
            )}
            {activeTab === "proposals" && (
              <button className="flex items-center rounded-xl bg-gradient-to-r from-teal to-emerald-500 px-5 py-2.5 font-bold text-white shadow-lg shadow-teal/20 hover:shadow-xl hover:-translate-y-0.5 transition-all" onClick={() => setShowProposeForm(!showProposeForm)}>
                <Plus className="mr-2 h-5 w-5" /> Propose Trial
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
                    <label className="block"><span className="form-label">Therapeutic Area</span>
                      <input required className="form-field" placeholder="e.g. Oncology" value={drugForm.therapeuticArea} onChange={e => setDrugForm({...drugForm, therapeuticArea: e.target.value})} />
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
                          
                          {d.status === "Internal" ? (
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
          <div className="space-y-4">
            {pendingRequests.map(r => (
              <div key={r.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div>
                  <h4 className="font-bold text-navy">CRO Request for {r.drug_name}</h4>
                  <p className="text-sm text-slate-600">From: {r.cro_email}</p>
                  <p className="mt-2 text-sm italic text-slate-500">"{r.message}"</p>
                  <div className="mt-3 flex gap-3 text-xs font-bold text-slate-600">
                    <span className="bg-slate-100 px-2 py-1 rounded">Doctors: {r.number_of_doctors || 1}</span>
                    <span className="bg-slate-100 px-2 py-1 rounded">Budget: {r.proposed_budget || "Not specified"}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button className="rounded-md border border-slate-300 px-4 py-2 font-bold text-navy hover:bg-slate-100" onClick={() => handleStatus(r.id, "Rejected")}>Reject</button>
                  <button className="rounded-md bg-teal px-4 py-2 font-bold text-white hover:bg-teal/90" onClick={() => handleStatus(r.id, "Accepted")}>Approve</button>
                </div>
              </div>
            ))}
            {pendingRequests.length === 0 && <div className="py-12 text-center text-slate-500">No pending requests.</div>}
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
                  <label className="block"><span className="form-label">Therapeutic Area</span>
                    <input required className="form-field" placeholder="e.g. Oncology" value={trialForm.area} onChange={e => setTrialForm({...trialForm, area: e.target.value})} />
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

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {proposedTrials.map(t => (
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
