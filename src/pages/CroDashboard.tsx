import { FlaskConical, Link2, Send, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { fetchStakeholderVerificationStatus, fetchPharmaDrugs, fetchCroPharmaCollaborations, requestCollaboration } from "../lib/supabaseApi";

type TabId = "opportunities" | "collaborations" | "pending";

export function CroDashboard() {
  const { user, showToast } = useApp();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabId>("opportunities");
  
  const [drugs, setDrugs] = useState<any[]>([]);
  const [collaborations, setCollaborations] = useState<any[]>([]);
  
  const [requestingDrug, setRequestingDrug] = useState<any>(null);
  const [message, setMessage] = useState("");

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
      });
      showToast("Collaboration request sent!", "success");
      setRequestingDrug(null);
      setMessage("");
      const updated = await fetchCroPharmaCollaborations(user.email, "CRO");
      setCollaborations(updated);
    } catch (error) {
      showToast("Failed to send request.", "error");
    }
  };

  const pendingRequests = collaborations.filter(c => c.status === "Pending");
  const activeCollabs = collaborations.filter(c => c.status === "Accepted");
  
  // Filter out drugs we already have a pending or accepted request for
  const availableDrugs = drugs.filter(d => !collaborations.some(c => c.drug_id === d.id));

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar */}
      <aside className="w-64 border-r border-slate-200 bg-white">
        <div className="flex h-16 items-center border-b border-slate-200 px-6">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">CRO Portal</span>
        </div>
        <nav className="p-4 space-y-2">
          <button onClick={() => setActiveTab("opportunities")} className={`flex w-full items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${activeTab === "opportunities" ? "bg-teal/10 text-teal" : "text-slate-600 hover:bg-slate-100"}`}>
            <FlaskConical className="h-5 w-5" /> Drug Opportunities
          </button>
          <button onClick={() => setActiveTab("collaborations")} className={`flex w-full items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${activeTab === "collaborations" ? "bg-teal/10 text-teal" : "text-slate-600 hover:bg-slate-100"}`}>
            <Link2 className="h-5 w-5" /> Active Collaborations
          </button>
          <button onClick={() => setActiveTab("pending")} className={`flex w-full items-center justify-between rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${activeTab === "pending" ? "bg-teal/10 text-teal" : "text-slate-600 hover:bg-slate-100"}`}>
            <div className="flex items-center gap-3"><Send className="h-5 w-5" /> Pending Requests</div>
            {pendingRequests.length > 0 && <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs text-slate-700">{pendingRequests.length}</span>}
          </button>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-navy">
            {activeTab === "opportunities" && "Browse Pharma Drug Pipeline"}
            {activeTab === "collaborations" && "Active Pharma Collaborations"}
            {activeTab === "pending" && "Sent Requests"}
          </h1>
        </div>

        {activeTab === "opportunities" && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {requestingDrug && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                <form onSubmit={handleRequest} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                  <h3 className="text-xl font-bold text-navy">Request Collaboration</h3>
                  <p className="mt-1 text-sm text-slate-600">You are requesting to collaborate with {requestingDrug.company_name} on {requestingDrug.drug_name}.</p>
                  <label className="mt-4 block">
                    <span className="form-label">Message to Pharma</span>
                    <textarea required rows={4} className="form-field" placeholder="Briefly describe your CRO's capabilities for this trial..." value={message} onChange={e => setMessage(e.target.value)} />
                  </label>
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
              </div>
            ))}
            {activeCollabs.length === 0 && <div className="col-span-full py-12 text-center text-slate-500">No active collaborations yet.</div>}
          </div>
        )}
      </main>
    </div>
  );
}
