import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import {
  CheckCircle2,
  Copy,
  LayoutDashboard,
  Link as LinkIcon,
  LogOut,
  Settings,
  Users,
  X,
  Send,
  HeartHandshake,
  ChevronRight,
} from "lucide-react";
import {
  getOrGenerateAdvocateCode,
  fetchAdvocatePatientConnections,
  updateAdvocateConnectionStatus,
  fetchStakeholderVerificationStatus,
  sendDoctorRecommendation,
} from "../lib/supabaseApi";

type TabId = "overview" | "patients" | "connections" | "settings";

const sidebarLinks: { id: TabId; label: string; icon: any }[] = [
  { id: "overview", label: "Dashboard", icon: LayoutDashboard },
  { id: "patients", label: "My Patients", icon: Users },
  { id: "connections", label: "Patient Connections", icon: LinkIcon },
  { id: "settings", label: "Profile Settings", icon: Settings },
];

export function AdvocateDashboard() {
  const { user, logout, showToast } = useApp();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [advocateCode, setAdvocateCode] = useState<string>("");
  const [connections, setConnections] = useState<any[]>([]);
  const [loadingConnections, setLoadingConnections] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<any>(null);

  // Recommend doctor form state
  const [doctorCodeInput, setDoctorCodeInput] = useState("");
  const [recommendMessage, setRecommendMessage] = useState("");
  const [sendingRec, setSendingRec] = useState(false);

  useEffect(() => {
    if (!user || user.role !== "Patient Advocate") {
      navigate("/stakeholder-portal");
      return;
    }
    async function fetchCodeAndStatus(email: string) {
      try {
        const status = await fetchStakeholderVerificationStatus(email);
        if (status?.toLowerCase() !== "approved") {
          navigate("/stakeholder-dashboard");
          return;
        }
        const code = await getOrGenerateAdvocateCode(email);
        setAdvocateCode(code);
      } catch (err) {
        console.error("Failed to fetch advocate info", err);
      }
    }
    void fetchCodeAndStatus(user.email);
  }, [user, navigate]);

  useEffect(() => {
    if (!user) return;
    setLoadingConnections(true);
    fetchAdvocatePatientConnections(user.email)
      .then(setConnections)
      .catch(console.error)
      .finally(() => setLoadingConnections(false));
  }, [user, activeTab]);

  async function handleConnectionStatus(id: string, status: "Accepted" | "Rejected" | "Disconnected") {
    try {
      await updateAdvocateConnectionStatus(id, status);
      showToast(`Connection ${status.toLowerCase()}.`, "success");
      if (user) {
        const updated = await fetchAdvocatePatientConnections(user.email);
        setConnections(updated);
      }
    } catch (e) {
      showToast("Failed to update connection status.", "error");
    }
  }

  const handleRecommendDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctorCodeInput.trim() || !selectedPatient || !user) return;
    setSendingRec(true);
    try {
      await sendDoctorRecommendation({
        advocateEmail: user.email,
        patientEmail: selectedPatient.patientEmail,
        doctorCode: doctorCodeInput,
        message: recommendMessage,
      });
      showToast("Doctor recommendation sent to patient!", "success");
      setDoctorCodeInput("");
      setRecommendMessage("");
    } catch (e: any) {
      showToast(e.message || "Failed to send recommendation.", "error");
    } finally {
      setSendingRec(false);
    }
  };

  if (!user) return null;

  const pendingConns = connections.filter((c) => c.status === "Pending");
  const approvedConns = connections.filter((c) => c.status === "Accepted" || c.status === "Approved");
  const disconnectedConns = connections.filter((c) => c.status === "Disconnected");

  return (
    <div className="flex flex-col min-h-screen bg-[#F6F3EC]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between border-b border-[#DED8CB] bg-[#FCFAF6] px-4 sm:px-6 shadow-xs">
        <div className="flex items-center gap-3 cursor-pointer group" onClick={() => navigate("/")}>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEEAE0] text-[#52685A] transition-colors group-hover:bg-[#52685A] group-hover:text-[#FCFAF6]">
            <HeartHandshake className="h-5 w-5 stroke-[1.75]" />
          </div>
          <div className="hidden sm:block">
            <span className="block font-serif text-base font-medium text-[#242522] leading-tight">Shaktipeeth</span>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#52685A]">Patient Advocacy Portal</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {advocateCode && (
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-[#FAF8F5] border border-[#DED8CB] rounded-lg">
              <span className="text-[11px] text-[#6F7068] font-medium uppercase tracking-wider">Advocate Code:</span>
              <span className="text-xs font-mono font-medium text-[#52685A]">{advocateCode}</span>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(advocateCode);
                  showToast("Advocate Code copied!", "success");
                }}
                className="text-[#6F7068] hover:text-[#242522] transition-colors ml-0.5"
                title="Copy Code"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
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
              <HeartHandshake className="h-4 w-4 stroke-[1.75]" />
            </div>
            <div>
              <h2 className="text-xs font-semibold text-[#242522] leading-tight">Patient Advocate</h2>
              <p className="text-[10px] text-[#6F7068]">Navigation Matrix</p>
            </div>
          </div>
          <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
            {sidebarLinks.map((link) => (
              <button
                key={link.id}
                onClick={() => { setActiveTab(link.id); setSelectedPatient(null); }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  activeTab === link.id
                    ? "bg-[#FAF8F5] border border-[#DED8CB] text-[#242522] shadow-xs"
                    : "text-[#6F7068] hover:bg-[#FAF8F5] hover:text-[#242522]"
                }`}
              >
                <link.icon className={`h-4 w-4 stroke-[1.75] ${activeTab === link.id ? "text-[#52685A]" : "text-[#6F7068]"}`} />
                {link.label}
                {link.id === "connections" && pendingConns.length > 0 && (
                  <span className="ml-auto rounded-full bg-[#B88648]/15 px-2 py-0.5 text-[10px] font-medium text-[#B88648]">
                    {pendingConns.length}
                  </span>
                )}
              </button>
            ))}
          </nav>
          <div className="border-t border-[#DED8CB]/60 p-4">
            <button
              onClick={() => { void logout(); navigate("/stakeholder-portal"); }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#6F7068] transition-colors hover:bg-[#A64B44]/10 hover:text-[#A64B44]"
            >
              <LogOut className="h-4 w-4" /> Sign Out
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-8 bg-[#F6F3EC]">
          <header className="mb-6 flex items-center justify-between border-b border-[#DED8CB]/60 pb-4">
            <h1 className="font-serif text-2xl font-medium text-[#242522] tracking-tight flex items-center gap-2.5">
              <span className="text-[#52685A] bg-[#EEEAE0] p-1.5 rounded-lg">
                {(() => { const Icon = sidebarLinks.find(l => l.id === activeTab)?.icon; return Icon ? <Icon className="h-4 w-4 stroke-[1.75]" /> : null; })()}
              </span>
              {sidebarLinks.find((l) => l.id === activeTab)?.label}
            </h1>
          </header>

          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">

            {/* OVERVIEW */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    { label: "My Patients", value: approvedConns.length },
                    { label: "Pending Requests", value: pendingConns.length },
                    { label: "Advocate Code", value: advocateCode || "Generating..." },
                  ].map((item) => (
                    <div key={item.label} className="contrast-panel rounded-md border border-slate-200 bg-white p-5 shadow-sm">
                      <p className="text-sm font-bold uppercase tracking-wide text-slate-500">{item.label}</p>
                      <p className={`mt-2 font-bold text-navy ${typeof item.value === "number" ? "text-3xl" : "text-xl font-mono text-teal"}`}>{item.value}</p>
                    </div>
                  ))}
                </div>
                <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="text-lg font-bold text-navy mb-2">Welcome, {user.name}</h2>
                  <p className="text-slate-600">As a verified Patient Advocate, you help patients find suitable doctors. Share your{" "}
                    <span className="font-mono font-bold text-teal">{advocateCode}</span>{" "}
                    code with patients so they can connect with you through their Patient Portal.</p>
                  <div className="mt-4 rounded-lg bg-teal/10 border border-teal/20 p-4 text-sm text-slate-700">
                    <strong className="text-navy">Connection Privacy:</strong> When patients connect with you, their name, cancer diagnosis, stage, and location are visible so you can provide personalized advocacy and recommend suitable oncologists. Detailed medical documents remain private.
                  </div>
                  <div className="mt-4 flex gap-3">
                    <button onClick={() => setActiveTab("connections")} className="focus-ring rounded bg-teal px-4 py-2 font-bold text-white hover:bg-navy text-sm">View Connection Requests</button>
                    <button onClick={() => setActiveTab("patients")} className="focus-ring rounded border border-slate-300 px-4 py-2 font-bold text-navy hover:bg-slate-50 text-sm">My Patients</button>
                  </div>
                </div>
              </div>
            )}

            {/* MY PATIENTS */}
            {activeTab === "patients" && (
              <div className="space-y-4">
                {selectedPatient ? (
                  <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
                    <button onClick={() => { setSelectedPatient(null); setDoctorCodeInput(""); setRecommendMessage(""); }} className="flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-navy">
                      ← Back to Patients List
                    </button>

                    {/* Privacy-safe patient card */}
                    <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
                      <div className="flex items-start justify-between mb-5">
                        <div>
                          <h2 className="text-xl font-bold text-navy">Patient Profile: {selectedPatient.patientName || "Anonymous Patient"}</h2>
                          <p className="text-sm text-slate-500 mt-1">Connected {new Date(selectedPatient.createdAt).toLocaleDateString("en-IN")}</p>
                          {selectedPatient.patientContact && selectedPatient.patientContact !== "Restricted" && (
                            <p className="text-sm text-teal font-medium mt-1">Contact: {selectedPatient.patientContact}</p>
                          )}
                        </div>
                        <span className="rounded-full bg-teal/10 px-3 py-1 text-sm font-bold text-teal">{selectedPatient.status}</span>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
                          <p className="text-xs font-bold uppercase text-slate-500 mb-1">Cancer Type</p>
                          <p className="text-lg font-bold text-navy">{selectedPatient.diagnosis}</p>
                        </div>
                        <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
                          <p className="text-xs font-bold uppercase text-slate-500 mb-1">Stage</p>
                          <p className="text-lg font-bold text-navy">{selectedPatient.cancerStage}</p>
                        </div>
                        {selectedPatient.city && (
                          <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
                            <p className="text-xs font-bold uppercase text-slate-500 mb-1">City</p>
                            <p className="text-lg font-bold text-navy">{selectedPatient.city}</p>
                          </div>
                        )}
                      </div>
                      <div className="mt-4 rounded-lg bg-blue-50 border border-blue-100 p-3 text-xs text-blue-700">
                        <strong>Privacy Protected:</strong> Patient's email and medical documents are strictly restricted and not visible.
                      </div>
                    </div>

                    {/* Recommend a Doctor */}
                    <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
                      <div className="flex items-center gap-3 mb-1">
                        <Send className="h-5 w-5 text-teal" />
                        <h3 className="text-lg font-bold text-navy">Recommend a Doctor</h3>
                      </div>
                      <p className="text-sm text-slate-600 mb-5">Enter a doctor's code to send a recommendation to this patient. They will see the doctor's name and code in their portal and can choose to connect directly.</p>
                      <form onSubmit={handleRecommendDoctor} className="space-y-4">
                        <div>
                          <label className="block text-sm font-bold text-slate-700 mb-1">Doctor Code</label>
                          <input type="text" placeholder="e.g. DOC-XXXXXX" value={doctorCodeInput} onChange={(e) => setDoctorCodeInput(e.target.value)} className="form-field font-mono uppercase max-w-sm" required />
                        </div>
                        <div>
                          <label className="block text-sm font-bold text-slate-700 mb-1">Message to Patient <span className="font-normal text-slate-400">(optional)</span></label>
                          <textarea rows={2} placeholder="e.g. This oncologist specialises in Stage III breast cancer and is based in Mumbai..." value={recommendMessage} onChange={(e) => setRecommendMessage(e.target.value)} className="form-field" />
                        </div>
                        <button type="submit" disabled={sendingRec || !doctorCodeInput.trim()} className="focus-ring flex items-center gap-2 rounded-md bg-teal px-5 py-2 font-bold text-white hover:bg-navy disabled:opacity-50">
                          <Send className="h-4 w-4" />
                          {sendingRec ? "Sending..." : "Send Recommendation"}
                        </button>
                      </form>
                    </div>
                  </div>
                ) : (
                  <>
                    {loadingConnections ? (
                      <p className="text-slate-500">Loading patients...</p>
                    ) : approvedConns.length === 0 ? (
                      <div className="contrast-panel rounded-md border border-slate-200 bg-white p-12 text-center shadow-sm">
                        <Users className="mx-auto h-12 w-12 text-slate-300 mb-4" />
                        <p className="text-slate-500">No accepted patients yet.</p>
                        <p className="mt-1 text-sm text-slate-400">Share your Advocate Code <span className="font-mono font-bold text-teal">{advocateCode}</span> with patients to get started.</p>
                      </div>
                    ) : (
                      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {approvedConns.map((conn: any) => (
                          <button key={conn.id} onClick={() => setSelectedPatient(conn)} className="contrast-panel w-full text-left rounded-md border border-slate-200 bg-white p-5 shadow-sm hover:border-teal hover:shadow-md transition-all group">
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="font-bold text-navy text-lg group-hover:text-teal transition-colors">{conn.patientName || "Anonymous Patient"}</p>
                                <div className="mt-2 space-y-1">
                                  <div className="flex justify-between text-sm"><span className="text-slate-500">Cancer Type</span><span className="font-bold text-navy">{conn.diagnosis}</span></div>
                                  <div className="flex justify-between text-sm"><span className="text-slate-500">Stage</span><span className="font-bold text-navy">{conn.cancerStage}</span></div>
                                </div>
                              </div>
                              <ChevronRight className="h-5 w-5 text-slate-300 group-hover:text-teal transition-colors" />
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* CONNECTIONS */}
            {activeTab === "connections" && (
              <div className="space-y-8">
                <section>
                  <h2 className="text-lg font-bold text-navy mb-3 flex items-center gap-2">
                    Pending Requests
                    {pendingConns.length > 0 && <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-bold text-orange-700">{pendingConns.length}</span>}
                  </h2>
                  {pendingConns.length === 0 ? (
                    <p className="text-slate-500 text-sm bg-white border border-slate-200 rounded-md p-6 text-center">No pending connection requests.</p>
                  ) : (
                    <div className="space-y-3">
                      {pendingConns.map((conn: any) => (
                        <div key={conn.id} className="contrast-panel rounded-md border border-slate-200 bg-white p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex items-start gap-4">
                            <div className="h-11 w-11 rounded-full bg-teal/10 flex items-center justify-center shrink-0">
                              <Users className="h-5 w-5 text-teal" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className="font-bold text-navy text-base">{conn.patientName}</h3>
                                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">Pending Request</span>
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-slate-600">
                                <span className="font-semibold text-navy">{conn.diagnosis}</span>
                                <span>·</span>
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-slate-100 text-slate-700">
                                  {conn.cancerStage}
                                </span>
                                {conn.city && (
                                  <>
                                    <span>·</span>
                                    <span>{conn.city}</span>
                                  </>
                                )}
                              </div>
                              <p className="text-xs text-slate-400 mt-1">Requested on {new Date(conn.createdAt).toLocaleDateString("en-IN")}</p>
                            </div>
                          </div>
                          <div className="flex gap-2 self-end sm:self-center">
                            <button onClick={() => void handleConnectionStatus(conn.id, "Accepted")} className="focus-ring rounded-md bg-teal px-4 py-2 text-sm font-bold text-white hover:bg-navy transition">
                              Accept
                            </button>
                            <button onClick={() => void handleConnectionStatus(conn.id, "Rejected")} className="focus-ring rounded-md border border-slate-300 px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50 transition">
                              Reject
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section>
                  <h2 className="text-lg font-bold text-navy mb-3">All Connections ({connections.length})</h2>
                  {connections.length === 0 ? (
                    <div className="contrast-panel rounded-md border border-slate-200 bg-white p-12 text-center shadow-sm">
                      <LinkIcon className="mx-auto h-12 w-12 text-slate-300 mb-4" />
                      <p className="text-slate-500">No connections yet. Share your <span className="font-mono font-bold text-teal">{advocateCode}</span> with patients.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {connections.map((conn) => (
                        <div key={conn.id} className="contrast-panel rounded-md border border-slate-200 bg-white p-4 shadow-sm flex items-center justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-9 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
                              <Users className="h-4 w-4 text-slate-400" />
                            </div>
                            <div>
                              <p className="font-bold text-navy text-sm">{conn.patientName}</p>
                              <p className="text-xs text-slate-600 mt-0.5">
                                <span className="font-medium text-slate-800">{conn.diagnosis}</span> · {conn.cancerStage}{conn.city ? ` · ${conn.city}` : ""} · {new Date(conn.createdAt).toLocaleDateString("en-IN")}
                              </p>
                            </div>
                          </div>
                          <span className={`rounded-full px-3 py-1 text-xs font-bold ${(conn.status === "Accepted" || conn.status === "Approved") ? "bg-teal/10 text-teal" : conn.status === "Rejected" ? "bg-red-100 text-red-700" : conn.status === "Disconnected" ? "bg-slate-200 text-slate-600" : "bg-amber-100 text-amber-700"}`}>{conn.status}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* SETTINGS */}
            {activeTab === "settings" && (
              <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm max-w-2xl">
                <h2 className="text-lg font-bold text-navy mb-4">Profile Settings</h2>
                <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); showToast("Profile updated successfully", "success"); }}>
                  <div>
                    <label className="block text-sm font-bold text-slate-700">Full Name</label>
                    <input type="text" defaultValue={user.name} className="mt-1 w-full rounded border border-slate-300 p-2 focus-ring" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-slate-700">Contact Number</label>
                      <input type="text" placeholder="+91 XXXXX XXXXX" className="mt-1 w-full rounded border border-slate-300 p-2 focus-ring" />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-700">City</label>
                      <input type="text" placeholder="City" className="mt-1 w-full rounded border border-slate-300 p-2 focus-ring" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700">Organization / Affiliation</label>
                    <input type="text" placeholder="e.g. Patient Advocacy Network India" className="mt-1 w-full rounded border border-slate-300 p-2 focus-ring" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 flex justify-between">
                      <span>Advocate Code</span>
                      <span className="text-xs text-teal font-normal">Share with patients</span>
                    </label>
                    <div className="relative mt-1">
                      <input type="text" value={advocateCode} readOnly className="w-full rounded border border-slate-200 bg-slate-50 p-2 font-mono font-bold text-teal" />
                      <button type="button" onClick={() => { navigator.clipboard.writeText(advocateCode); showToast("Code copied!", "success"); }} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-navy">
                        <Copy className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="pt-2">
                    <button type="submit" className="focus-ring rounded bg-teal px-6 py-2 font-bold text-white hover:bg-navy">Save Changes</button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
