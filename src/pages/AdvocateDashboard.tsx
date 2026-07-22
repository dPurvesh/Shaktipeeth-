import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import {
  Activity,
  Bell,
  CheckCircle2,
  Copy,
  LayoutDashboard,
  Link as LinkIcon,
  LogOut,
  Settings,
  Users,
  X,
  ClipboardList,
} from "lucide-react";
import {
  getOrGenerateAdvocateCode,
  fetchAdvocatePatientConnections,
  updateAdvocateConnectionStatus,
  fetchStakeholderVerificationStatus,
  fetchPatientDoctorConnectionsForPatient,
  inviteDoctorByCode,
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
  const [patientDoctors, setPatientDoctors] = useState<any[]>([]);
  const [doctorCodeInput, setDoctorCodeInput] = useState("");
  const [connectingDoctor, setConnectingDoctor] = useState(false);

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
    if (!user || (activeTab !== "connections" && activeTab !== "patients")) return;
    setLoadingConnections(true);
    fetchAdvocatePatientConnections(user.email)
      .then(setConnections)
      .catch(console.error)
      .finally(() => setLoadingConnections(false));
  }, [user, activeTab]);

  useEffect(() => {
    if (!selectedPatient) return;
    fetchPatientDoctorConnectionsForPatient(selectedPatient.patientEmail)
      .then(setPatientDoctors)
      .catch(console.error);
  }, [selectedPatient]);

  async function handleConnectionStatus(id: string, status: "Approved" | "Rejected") {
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

  const handleConnectDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctorCodeInput.trim() || !selectedPatient) return;
    setConnectingDoctor(true);
    try {
      await inviteDoctorByCode(selectedPatient.patientEmail, doctorCodeInput);
      showToast("Successfully connected patient to doctor!", "success");
      setDoctorCodeInput("");
      const updated = await fetchPatientDoctorConnectionsForPatient(selectedPatient.patientEmail);
      setPatientDoctors(updated);
    } catch (e: any) {
      showToast(e.message || "Failed to connect doctor.", "error");
    } finally {
      setConnectingDoctor(false);
    }
  };

  if (!user) return null;

  const pendingConns = connections.filter((c) => c.status === "Pending");
  const approvedConns = connections.filter((c) => c.status === "Approved");

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 shadow-sm">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate("/")}>
          {/* Logo representation */}
          <div className="flex h-8 w-8 items-center justify-center rounded bg-teal text-white shadow-sm">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 2L2 7l10 5 10-5-10-5z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M2 17l10 5 10-5" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M2 12l10 5 10-5" />
            </svg>
          </div>
          <div className="hidden sm:block">
            <span className="block text-lg font-bold leading-none text-navy">Shaktipeeth</span>
            <span className="block text-[10px] font-bold uppercase tracking-wider text-teal">Clinical Trial Consortium India</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {advocateCode && (
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-teal/5 border border-teal/20 rounded-md shadow-sm transition-all hover:bg-teal/10">
              <span className="text-xs text-teal/80 font-bold uppercase">Advocate Code:</span>
              <span className="text-sm font-mono font-bold text-teal">{advocateCode}</span>
              <button 
                onClick={() => {
                  navigator.clipboard.writeText(advocateCode);
                  showToast("Advocate Code copied to clipboard!", "success");
                }}
                className="text-teal/60 hover:text-teal focus-ring rounded transition-colors"
                title="Copy Code"
              >
                <Copy className="h-4 w-4" />
              </button>
            </div>
          )}
          <div className="text-right hidden sm:block">
            <p className="text-sm font-bold text-navy">{user.name}</p>
            <p className="text-xs text-slate-500 font-medium">{user.email}</p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-teal to-navy text-lg font-bold text-white shadow-md ring-2 ring-white">
            {user.name.charAt(0)}
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-64 border-r border-slate-200 bg-white hidden lg:flex lg:flex-col shrink-0">
          <div className="flex items-center px-6 py-6 border-b border-slate-50">
            <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400">Advocate Portal</h2>
          </div>
          <nav className="flex-1 space-y-1.5 px-4 py-4 overflow-y-auto">
            {sidebarLinks.map((link) => (
              <button
                key={link.id}
                onClick={() => setActiveTab(link.id)}
                className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-bold transition-all ${
                  activeTab === link.id
                    ? "bg-teal/10 text-teal shadow-sm"
                    : "text-slate-500 hover:bg-slate-50 hover:text-navy"
                }`}
              >
                <link.icon className={`h-5 w-5 ${activeTab === link.id ? "text-teal" : "text-slate-400"}`} />
                {link.label}
              </button>
            ))}
          </nav>
          <div className="border-t border-slate-100 p-4">
            <button
              onClick={() => {
                void logout();
                navigate("/stakeholder-portal");
              }}
              className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-bold text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600"
            >
              <LogOut className="h-5 w-5" />
              Sign Out
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-50/50">
          <header className="mb-8 flex items-center justify-between">
            <h1 className="text-3xl font-bold text-navy tracking-tight">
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
                    <p className={`mt-2 font-bold text-navy ${typeof item.value === "number" ? "text-3xl" : "text-xl font-mono text-teal"}`}>
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>
              <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-bold text-navy mb-2">Welcome, {user.name}</h2>
                <p className="text-slate-600">
                  As a verified Patient Advocate, you help patients navigate clinical trial enrollment. Share your{" "}
                  <span className="font-mono font-bold text-teal">{advocateCode}</span>{" "}
                  code with patients so they can connect with you through their Patient Portal.
                </p>
                <div className="mt-4 flex gap-3">
                  <button onClick={() => setActiveTab("connections")} className="focus-ring rounded bg-teal px-4 py-2 font-bold text-white hover:bg-navy text-sm">
                    View Connections
                  </button>
                  <button onClick={() => setActiveTab("patients")} className="focus-ring rounded border border-slate-300 px-4 py-2 font-bold text-navy hover:bg-slate-50 text-sm">
                    My Patients
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* MY PATIENTS (approved connections with Mediator functionality) */}
          {activeTab === "patients" && (
            <div className="space-y-4">
              {selectedPatient ? (
                <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
                  <button onClick={() => setSelectedPatient(null)} className="flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-navy">
                    &larr; Back to Patients List
                  </button>
                  <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="flex items-start justify-between">
                      <div>
                        <h2 className="text-2xl font-bold text-navy">{selectedPatient.patientName}</h2>
                        <p className="text-slate-600">{selectedPatient.patientEmail}</p>
                      </div>
                      <span className="rounded-full bg-teal/10 px-3 py-1 text-sm font-bold text-teal">Active</span>
                    </div>
                    <div className="mt-6 grid grid-cols-2 gap-y-4 text-sm text-slate-700">
                      <p><strong className="text-navy">Diagnosis:</strong> {selectedPatient.diagnosis}</p>
                      <p><strong className="text-navy">Age:</strong> {selectedPatient.age}</p>
                      <p><strong className="text-navy">Location:</strong> {selectedPatient.city}, {selectedPatient.state}</p>
                      <p><strong className="text-navy">Contact:</strong> {selectedPatient.contact}</p>
                    </div>
                  </div>

                  <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
                    <h3 className="text-lg font-bold text-navy mb-4">Patient's Care Team</h3>
                    
                    {patientDoctors.length > 0 ? (
                      <div className="space-y-3 mb-6">
                        {patientDoctors.map(doc => (
                          <div key={doc.id} className="rounded border border-slate-100 bg-slate-50 p-4 flex justify-between items-center">
                            <div>
                              <p className="font-bold text-navy">{doc.doctorName}</p>
                              <p className="text-sm text-slate-600">{doc.organization}</p>
                            </div>
                            <span className="rounded-full bg-teal/10 px-2 py-0.5 text-xs font-bold text-teal">{doc.status}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500 mb-6">This patient is not connected to any doctors yet.</p>
                    )}

                    <form onSubmit={handleConnectDoctor} className="mt-4 border-t border-slate-100 pt-6">
                      <h4 className="font-bold text-navy mb-2">Connect to a Doctor</h4>
                      <p className="text-sm text-slate-600 mb-4">Enter a Doctor Code to immediately connect this patient to a verified doctor.</p>
                      <div className="flex gap-3">
                        <input 
                          type="text" 
                          placeholder="e.g. DOC-XXXXXX"
                          value={doctorCodeInput}
                          onChange={(e) => setDoctorCodeInput(e.target.value)}
                          className="form-field flex-1 max-w-sm uppercase"
                        />
                        <button type="submit" disabled={connectingDoctor || !doctorCodeInput.trim()} className="focus-ring rounded-md bg-teal px-5 py-2 font-bold text-white hover:bg-navy disabled:opacity-50">
                          {connectingDoctor ? "Connecting..." : "Connect Doctor"}
                        </button>
                      </div>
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
                      <p className="text-slate-500">No approved patients yet. Share your Advocate Code with patients to get started.</p>
                    </div>
                  ) : (
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                      {approvedConns.map((conn) => (
                        <div key={conn.id} onClick={() => setSelectedPatient(conn)} className="contrast-panel cursor-pointer hover:-translate-y-1 hover:shadow-md transition-all rounded-md border border-slate-200 bg-white p-5 shadow-sm">
                          <h3 className="font-bold text-navy text-lg">{conn.patientName}</h3>
                          <p className="text-sm text-slate-500 mb-4">{conn.patientEmail}</p>
                          <p className="text-sm text-slate-700"><strong>Diagnosis:</strong> {conn.diagnosis}</p>
                          <p className="text-sm text-slate-700"><strong>Location:</strong> {conn.city}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* PATIENT CONNECTIONS (pending + approved + rejected) */}
          {activeTab === "connections" && (
            <div className="space-y-6">
              {/* Pending */}
              <div>
                <h2 className="text-lg font-bold text-navy mb-3">Pending Requests ({pendingConns.length})</h2>
                {pendingConns.length === 0 ? (
                  <p className="text-slate-500 text-sm">No pending connection requests.</p>
                ) : (
                  <div className="space-y-3">
                    {pendingConns.map((conn) => (
                      <div key={conn.id} className="contrast-panel rounded-md border border-amber-200 bg-amber-50 p-5 shadow-sm flex items-center justify-between gap-4">
                        <div>
                          <p className="font-bold text-navy">{conn.patientEmail}</p>
                          <p className="text-sm text-slate-500">Requested {new Date(conn.createdAt).toLocaleDateString("en-IN")}</p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleConnectionStatus(conn.id, "Rejected")}
                            className="focus-ring flex items-center gap-1.5 rounded border border-red-200 px-3 py-2 text-sm font-bold text-red-700 hover:bg-red-50"
                          >
                            <X className="h-4 w-4" />
                            Reject
                          </button>
                          <button
                            onClick={() => handleConnectionStatus(conn.id, "Approved")}
                            className="focus-ring flex items-center gap-1.5 rounded bg-teal px-3 py-2 text-sm font-bold text-white hover:bg-navy"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            Approve
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* All connections */}
              <div>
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
                        <div>
                          <p className="font-bold text-navy">{conn.patientEmail}</p>
                          <p className="text-xs text-slate-500">{new Date(conn.createdAt).toLocaleDateString("en-IN")}</p>
                        </div>
                        <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                          conn.status === "Approved" ? "bg-teal/10 text-teal" :
                          conn.status === "Rejected" ? "bg-red-100 text-red-700" :
                          "bg-amber-100 text-amber-700"
                        }`}>{conn.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* PROFILE SETTINGS */}
          {activeTab === "settings" && (
            <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-navy mb-4">Profile Settings</h2>
              <form className="space-y-4 max-w-2xl" onSubmit={(e) => { e.preventDefault(); showToast("Profile updated successfully", "success"); }}>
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
                <div className="pt-4">
                  <button type="submit" className="focus-ring rounded bg-teal px-6 py-2 font-bold text-white hover:bg-navy">
                    Save Changes
                  </button>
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
