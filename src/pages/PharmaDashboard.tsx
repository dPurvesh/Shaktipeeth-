import { FlaskConical, Link2, Plus, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { fetchStakeholderVerificationStatus, fetchPharmaDrugs, createPharmaDrug, fetchCroPharmaCollaborations, updateCollaborationStatus } from "../lib/supabaseApi";

type TabId = "drugs" | "collaborations" | "requests";

export function PharmaDashboard() {
  const { user, showToast } = useApp();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabId>("drugs");
  
  const [drugs, setDrugs] = useState<any[]>([]);
  const [collaborations, setCollaborations] = useState<any[]>([]);
  
  const [showAddForm, setShowAddForm] = useState(false);
  const [drugForm, setDrugForm] = useState({ drugName: "", therapeuticArea: "", phase: "Pre-clinical", description: "" });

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
        phase: drugForm.phase,
        description: drugForm.description,
      });
      showToast("Drug added successfully!", "success");
      setShowAddForm(false);
      setDrugForm({ drugName: "", therapeuticArea: "", phase: "Pre-clinical", description: "" });
      const updated = await fetchPharmaDrugs(user.email);
      setDrugs(updated);
    } catch (error) {
      showToast("Failed to add drug.", "error");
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
    } catch {
      showToast("Failed to update status", "error");
    }
  };

  const pendingRequests = collaborations.filter(c => c.status === "Pending" && c.initiated_by === "CRO");
  const activeCollabs = collaborations.filter(c => c.status === "Accepted");

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar */}
      <aside className="w-64 border-r border-slate-200 bg-white">
        <div className="flex h-16 items-center border-b border-slate-200 px-6">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Pharma Portal</span>
        </div>
        <nav className="p-4 space-y-2">
          <button onClick={() => setActiveTab("drugs")} className={`flex w-full items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${activeTab === "drugs" ? "bg-teal/10 text-teal" : "text-slate-600 hover:bg-slate-100"}`}>
            <FlaskConical className="h-5 w-5" /> My Drugs
          </button>
          <button onClick={() => setActiveTab("collaborations")} className={`flex w-full items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${activeTab === "collaborations" ? "bg-teal/10 text-teal" : "text-slate-600 hover:bg-slate-100"}`}>
            <Link2 className="h-5 w-5" /> Active Collaborations
          </button>
          <button onClick={() => setActiveTab("requests")} className={`flex w-full items-center justify-between rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${activeTab === "requests" ? "bg-teal/10 text-teal" : "text-slate-600 hover:bg-slate-100"}`}>
            <div className="flex items-center gap-3"><Users className="h-5 w-5" /> Requests</div>
            {pendingRequests.length > 0 && <span className="rounded-full bg-teal px-2 py-0.5 text-xs text-white">{pendingRequests.length}</span>}
          </button>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8">
        <div className="mb-8 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-navy">
            {activeTab === "drugs" && "Drug Portfolio"}
            {activeTab === "collaborations" && "Active CRO Collaborations"}
            {activeTab === "requests" && "Inbound CRO Requests"}
          </h1>
          {activeTab === "drugs" && (
            <button className="flex items-center rounded-md bg-teal px-4 py-2 font-bold text-white hover:bg-teal/90" onClick={() => setShowAddForm(!showAddForm)}>
              <Plus className="mr-2 h-4 w-4" /> Add Drug
            </button>
          )}
        </div>

        {activeTab === "drugs" && (
          <div className="space-y-6">
            {showAddForm && (
              <form onSubmit={handleAddDrug} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="mb-4 text-lg font-bold text-navy">Add New Drug in Pipeline</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="block"><span className="form-label">Drug Name</span>
                    <input required className="form-field" value={drugForm.drugName} onChange={e => setDrugForm({...drugForm, drugName: e.target.value})} />
                  </label>
                  <label className="block"><span className="form-label">Therapeutic Area</span>
                    <input required className="form-field" placeholder="e.g. Oncology" value={drugForm.therapeuticArea} onChange={e => setDrugForm({...drugForm, therapeuticArea: e.target.value})} />
                  </label>
                  <label className="block"><span className="form-label">Trial Phase</span>
                    <select className="form-field" value={drugForm.phase} onChange={e => setDrugForm({...drugForm, phase: e.target.value})}>
                      <option>Pre-clinical</option><option>Phase I</option><option>Phase II</option><option>Phase III</option>
                    </select>
                  </label>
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
                      <p className="text-sm text-slate-500">{d.therapeutic_area}</p>
                    </div>
                    <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">{d.phase}</span>
                  </div>
                  <p className="mt-3 text-sm text-slate-600 line-clamp-3">{d.description}</p>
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
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal/10 text-teal">
                    <Link2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-navy">{r.drug_name}</h4>
                    <p className="text-sm text-slate-600">Partner: {r.cro_email}</p>
                  </div>
                </div>
              </div>
            ))}
            {activeCollabs.length === 0 && <div className="col-span-full py-12 text-center text-slate-500">No active collaborations yet.</div>}
          </div>
        )}
      </main>
    </div>
  );
}
