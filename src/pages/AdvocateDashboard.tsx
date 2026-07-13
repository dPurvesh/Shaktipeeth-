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

  useEffect(() => {
    if (!user || user.role !== "Patient Advocate") {
      navigate("/stakeholder-portal");
      return;
    }

    async function fetchCode(email: string) {
      try {
        const code = await getOrGenerateAdvocateCode(email);
        setAdvocateCode(code);
      } catch (err) {
        console.error("Failed to fetch advocate code", err);
      }
    }
    void fetchCode(user.email);
  }, [user, navigate]);

  useEffect(() => {
    if (!user || (activeTab !== "connections" && activeTab !== "patients")) return;
    setLoadingConnections(true);
    fetchAdvocatePatientConnections(user.email)
      .then(setConnections)
      .catch(console.error)
      .finally(() => setLoadingConnections(false));
  }, [user, activeTab]);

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

  if (!user) return null;

  const pendingConns = connections.filter((c) => c.status === "Pending");
  const approvedConns = connections.filter((c) => c.status === "Approved");

  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-slate-50">
      {/* Sidebar */}
      <aside className="w-64 border-r border-slate-200 bg-white">
        <div className="flex h-16 items-center border-b border-slate-200 px-6">
          <h2 className="text-lg font-bold text-navy">Advocate Portal</h2>
        </div>
        <nav className="space-y-1 p-4">
          {sidebarLinks.map((link) => (
            <button
              key={link.id}
              onClick={() => setActiveTab(link.id)}
              className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                activeTab === link.id
                  ? "bg-teal/10 text-teal"
                  : "text-slate-600 hover:bg-slate-50 hover:text-navy"
              }`}
            >
              <link.icon className="h-5 w-5" />
              {link.label}
            </button>
          ))}
        </nav>
        <div className="absolute bottom-0 w-64 border-t border-slate-200 p-4">
          <button
            onClick={() => {
              void logout();
              navigate("/stakeholder-portal");
            }}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-red-50 hover:text-red-600"
          >
            <LogOut className="h-5 w-5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-auto p-8">
        <header className="mb-8 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-navy">
            {sidebarLinks.find((l) => l.id === activeTab)?.label}
          </h1>
          <div className="flex items-center gap-4">
            {advocateCode && (
              <div className="hidden sm:flex items-center gap-2 px-3 py-1 bg-white border border-slate-200 rounded-md shadow-sm">
                <span className="text-xs text-slate-500 font-bold uppercase">Advocate Code:</span>
                <span className="text-sm font-mono font-bold text-teal">{advocateCode}</span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(advocateCode);
                    showToast("Advocate Code copied to clipboard!", "success");
                  }}
                  className="text-slate-400 hover:text-navy focus-ring rounded"
                  title="Copy Code"
                >
                  <Copy className="h-4 w-4" />
                </button>
              </div>
            )}
            <div className="text-right">
              <p className="text-sm font-bold text-navy">{user.name}</p>
              <p className="text-xs text-slate-500">{user.email}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal text-lg font-bold text-white">
              {user.name.charAt(0)}
            </div>
          </div>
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

          {/* MY PATIENTS (approved connections, read-only) */}
          {activeTab === "patients" && (
            <div className="space-y-4">
              {loadingConnections ? (
                <p className="text-slate-500">Loading patients...</p>
              ) : approvedConns.length === 0 ? (
                <div className="contrast-panel rounded-md border border-slate-200 bg-white p-12 text-center shadow-sm">
                  <Users className="mx-auto h-12 w-12 text-slate-300 mb-4" />
                  <p className="text-slate-500">No approved patients yet. Share your Advocate Code with patients to get started.</p>
                </div>
              ) : (
                approvedConns.map((conn) => (
                  <div key={conn.id} className="contrast-panel rounded-md border border-slate-200 bg-white p-5 shadow-sm flex items-center justify-between gap-4">
                    <div>
                      <p className="font-bold text-navy">{conn.patientEmail}</p>
                      <p className="text-sm text-slate-500">Connected on {new Date(conn.createdAt).toLocaleDateString("en-IN")}</p>
                      {conn.consentExpiresAt && (
                        <p className="text-xs text-slate-400">Consent valid until: {new Date(conn.consentExpiresAt).toLocaleDateString("en-IN")}</p>
                      )}
                    </div>
                    <span className="rounded-full bg-teal/10 px-3 py-1 text-xs font-bold text-teal">Active</span>
                  </div>
                ))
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
  );
}
