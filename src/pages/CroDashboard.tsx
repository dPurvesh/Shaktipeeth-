import { FlaskConical, Link2, Send, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { fetchStakeholderVerificationStatus, fetchPharmaDrugs, fetchCroPharmaCollaborations, requestCollaboration, assignDoctorsToResearch } from "../lib/supabaseApi";

type TabId = "opportunities" | "collaborations" | "pending";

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

  const [assigningCollab, setAssigningCollab] = useState<any>(null);
  const [assignedDoctorsInput, setAssignedDoctorsInput] = useState("");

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
    if (!user || !requestingDrug) return;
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
    } catch (error) {
      showToast("Failed to send request.", "error");
    }
  };

  const handleAssignDoctors = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !assigningCollab) return;
    try {
      await assignDoctorsToResearch(assigningCollab.id, assignedDoctorsInput);
      showToast("Doctors assigned successfully!", "success");
      setAssigningCollab(null);
      setAssignedDoctorsInput("");
      const updated = await fetchCroPharmaCollaborations(user.email, "CRO");
      setCollaborations(updated);
    } catch (error) {
      showToast("Failed to assign doctors.", "error");
    }
  };

  const pendingRequests = collaborations.filter(c => c.status === "Pending");
  const activeCollabs = collaborations.filter(c => c.status === "Accepted");
  
  // Filter out drugs we already have a pending or accepted request for, and ensure they are approved for research
  const availableDrugs = drugs.filter(d => d.status === "Approved for Research" && !collaborations.some(c => c.drug_id === d.id));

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
              <h2 className="text-sm font-extrabold text-navy leading-tight">CRO</h2>
              <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Portal</p>
            </div>
          </div>
          <nav className="flex-1 space-y-2 px-4 py-6 overflow-y-auto">
            <button onClick={() => setActiveTab("opportunities")} className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold transition-all ${activeTab === "opportunities" ? "bg-teal/10 text-teal translate-x-1" : "text-slate-500 hover:bg-slate-50 hover:text-navy"}`}>
              <FlaskConical className="h-5 w-5" /> Drug Opportunities
            </button>
            <button onClick={() => setActiveTab("collaborations")} className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold transition-all ${activeTab === "collaborations" ? "bg-teal/10 text-teal translate-x-1" : "text-slate-500 hover:bg-slate-50 hover:text-navy"}`}>
              <Link2 className="h-5 w-5" /> Active Collaborations
            </button>
            <button onClick={() => setActiveTab("pending")} className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm font-bold transition-all ${activeTab === "pending" ? "bg-teal/10 text-teal translate-x-1" : "text-slate-500 hover:bg-slate-50 hover:text-navy"}`}>
              <div className="flex items-center gap-3"><Send className="h-5 w-5" /> Pending Requests</div>
              {pendingRequests.length > 0 && <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs text-slate-700">{pendingRequests.length}</span>}
            </button>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-8 lg:p-10 bg-slate-50 relative">
          <header className="mb-10 flex items-center justify-between border-b border-slate-200/60 pb-6">
            <h1 className="text-3xl font-extrabold text-navy tracking-tight flex items-center gap-3">
              {activeTab === "opportunities" && <><span className="text-teal bg-teal/10 p-2 rounded-lg"><FlaskConical className="h-6 w-6" /></span> Browse Pharma Drug Pipeline</>}
              {activeTab === "collaborations" && <><span className="text-teal bg-teal/10 p-2 rounded-lg"><Link2 className="h-6 w-6" /></span> Active Pharma Collaborations</>}
              {activeTab === "pending" && <><span className="text-teal bg-teal/10 p-2 rounded-lg"><Send className="h-6 w-6" /></span> Sent Requests</>}
            </h1>
          </header>

        {activeTab === "opportunities" && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {requestingDrug && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                <form onSubmit={handleRequest} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                  <h3 className="text-xl font-bold text-navy">Request Collaboration</h3>
                  <p className="mt-1 text-sm text-slate-600">You are requesting to collaborate with {requestingDrug.company_name} on {requestingDrug.drug_name}.</p>
                  <label className="mt-4 block">
                    <span className="form-label">Message to Pharma</span>
                    <textarea required rows={3} className="form-field" placeholder="Briefly describe your CRO's capabilities for this trial..." value={message} onChange={e => setMessage(e.target.value)} />
                  </label>
                  <div className="grid grid-cols-2 gap-4 mt-4">
                    <label className="block">
                      <span className="form-label">Number of Doctors</span>
                      <input type="number" min="1" required className="form-field" value={numberOfDoctors} onChange={e => setNumberOfDoctors(parseInt(e.target.value) || 1)} />
                    </label>
                    <label className="block">
                      <span className="form-label">Total Budget Estimate</span>
                      <input required className="form-field" placeholder="e.g. $50,000" value={totalBudget} onChange={e => setTotalBudget(e.target.value)} />
                    </label>
                  </div>
                  <div className="mt-6 flex justify-end gap-3">
                    <button type="button" className="rounded-md border border-slate-300 px-4 py-2 font-bold text-navy hover:bg-slate-100" onClick={() => setRequestingDrug(null)}>Cancel</button>
                    <button type="submit" className="rounded-md bg-teal px-4 py-2 font-bold text-white hover:bg-teal/90">Send Request</button>
                  </div>
                </form>
              </div>
            )}

            {availableDrugs.map(d => (
              <div key={d.id} className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-navy">{d.drug_name}</h4>
                      <p className="text-xs font-semibold uppercase text-teal">{d.company_name}</p>
                      <p className="text-sm text-slate-500 mt-1">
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
                </div>
                <button className="mt-5 w-full rounded-md bg-teal px-4 py-2 font-bold text-white hover:bg-teal/90" onClick={() => setRequestingDrug(d)}>Request Collaboration</button>
              </div>
            ))}
            {availableDrugs.length === 0 && <div className="col-span-full py-12 text-center text-slate-500">No new opportunities available right now.</div>}
          </div>
        )}

        {activeTab === "pending" && (
          <div className="space-y-4">
            {pendingRequests.map(r => (
              <div key={r.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div>
                  <h4 className="font-bold text-navy">Request for {r.drug_name}</h4>
                  <p className="text-sm text-slate-600">Sent to: {r.pharma_company_name}</p>
                  <p className="mt-2 text-sm italic text-slate-500">"{r.message}"</p>
                </div>
                <span className="rounded-full bg-yellow-100 px-3 py-1 text-sm font-semibold text-yellow-700">Pending Review</span>
              </div>
            ))}
            {pendingRequests.length === 0 && <div className="py-12 text-center text-slate-500">No sent requests.</div>}
          </div>
        )}

        {activeTab === "collaborations" && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {assigningCollab && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                <form onSubmit={handleAssignDoctors} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                  <h3 className="text-xl font-bold text-navy">Assign Doctors</h3>
                  <p className="mt-1 text-sm text-slate-600">Enter the names of the doctors working on {assigningCollab.drug_name}.</p>
                  <label className="mt-4 block">
                    <span className="form-label">Doctor Names</span>
                    <textarea required rows={3} className="form-field" placeholder="e.g. Dr. Smith, Dr. Patel" value={assignedDoctorsInput} onChange={e => setAssignedDoctorsInput(e.target.value)} />
                  </label>
                  <div className="mt-6 flex justify-end gap-3">
                    <button type="button" className="rounded-md border border-slate-300 px-4 py-2 font-bold text-navy hover:bg-slate-100" onClick={() => setAssigningCollab(null)}>Cancel</button>
                    <button type="submit" className="rounded-md bg-teal px-4 py-2 font-bold text-white hover:bg-teal/90">Save Doctors</button>
                  </div>
                </form>
              </div>
            )}

            {activeCollabs.map(r => (
              <div key={r.id} className="rounded-xl border border-teal/20 bg-teal/5 p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal/10 text-teal">
                    <Link2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-navy">{r.drug_name}</h4>
                    <p className="text-sm text-slate-600">Pharma: {r.pharma_company_name}</p>
                  </div>
                </div>
                {r.assigned_doctors && (
                  <p className="mt-3 text-sm text-slate-700 font-medium bg-white p-2 rounded border border-slate-200">
                    <span className="text-xs text-slate-500 block mb-1 uppercase tracking-wider">Assigned Doctors</span>
                    {r.assigned_doctors}
                  </p>
                )}
                <button className="mt-4 w-full rounded-md border border-teal text-teal px-4 py-2 text-sm font-bold hover:bg-teal hover:text-white transition-colors" onClick={() => {
                  setAssigningCollab(r);
                  setAssignedDoctorsInput(r.assigned_doctors || "");
                }}>
                  {r.assigned_doctors ? "Edit Assigned Doctors" : "Assign Doctors"}
                </button>
              </div>
            ))}
            {activeCollabs.length === 0 && <div className="col-span-full py-12 text-center text-slate-500">No active collaborations yet.</div>}
          </div>
        )}
      </main>
    </div>
    </div>
  );
}
