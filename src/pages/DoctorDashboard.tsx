import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { Activity, Bell, FileText, FlaskConical, LayoutDashboard, Link as LinkIcon, LogOut, Settings, Users, Copy } from "lucide-react";
import { getOrGenerateDoctorCode } from "../lib/supabaseApi";

// Placeholder components - will be built next
import { DashboardOverview } from "../components/doctor/DashboardOverview";
import { MyPatients } from "../components/doctor/MyPatients";
import { TrialOpportunities } from "../components/doctor/TrialOpportunities";
import { ActiveTreatments } from "../components/doctor/ActiveTreatments";
import { PatientConnections } from "../components/doctor/PatientConnections";
import { Notifications } from "../components/doctor/Notifications";

type TabId = "overview" | "patients" | "opportunities" | "treatments" | "connections" | "notifications" | "settings";

const sidebarLinks: { id: TabId; label: string; icon: any }[] = [
  { id: "overview", label: "Dashboard", icon: LayoutDashboard },
  { id: "patients", label: "My Patients", icon: Users },
  { id: "opportunities", label: "Trial Opportunities", icon: FlaskConical },
  { id: "treatments", label: "Active Treatments", icon: Activity },
  { id: "connections", label: "Patient Connections", icon: LinkIcon },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "settings", label: "Profile Settings", icon: Settings },
];

export function DoctorDashboard() {
  const { user, logout } = useApp();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabId>("overview");

  const [doctorCode, setDoctorCode] = useState<string>("");

  useEffect(() => {
    if (!user || user.role !== "Investigator") {
      navigate("/stakeholder-portal");
      return;
    }
    
    async function fetchCode(email: string) {
      try {
        const code = await getOrGenerateDoctorCode(email);
        setDoctorCode(code);
      } catch (err) {
        console.error("Failed to fetch doctor code", err);
      }
    }
    void fetchCode(user.email);
  }, [user, navigate]);

  if (!user) return null;

  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-slate-50">
      {/* Sidebar */}
      <aside className="w-64 border-r border-slate-200 bg-white">
        <div className="flex h-16 items-center border-b border-slate-200 px-6">
          <h2 className="text-lg font-bold text-navy">Investigator Portal</h2>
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
            {doctorCode && (
              <div className="hidden sm:flex items-center gap-2 px-3 py-1 bg-white border border-slate-200 rounded-md shadow-sm">
                <span className="text-xs text-slate-500 font-bold uppercase">Doctor Code:</span>
                <span className="text-sm font-mono font-bold text-teal">{doctorCode}</span>
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(doctorCode);
                    alert("Doctor Code copied to clipboard!");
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
          {activeTab === "overview" && <DashboardOverview />}
          {activeTab === "patients" && <MyPatients />}
          {activeTab === "opportunities" && <TrialOpportunities />}
          {activeTab === "treatments" && <ActiveTreatments />}
          {activeTab === "connections" && <PatientConnections />}
          {activeTab === "notifications" && <Notifications />}
          {activeTab === "settings" && (
            <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-navy mb-4">Profile Settings</h2>
              <form className="space-y-4 max-w-2xl" onSubmit={(e) => { e.preventDefault(); alert("Profile updated successfully"); }}>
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
                  <label className="block text-sm font-bold text-slate-700">Hospital / Institution Name</label>
                  <input type="text" placeholder="e.g. AIIMS Delhi" className="mt-1 w-full rounded border border-slate-300 p-2 focus-ring" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 flex justify-between">
                    <span>Doctor Code</span>
                    <span className="text-xs text-teal font-normal">Share with patients</span>
                  </label>
                  <div className="relative mt-1">
                    <input type="text" value={doctorCode} readOnly className="w-full rounded border border-slate-200 bg-slate-50 p-2 font-mono font-bold text-teal" />
                    <button type="button" onClick={() => navigator.clipboard.writeText(doctorCode)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-navy">
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 flex justify-between">
                    <span>NMC Number</span>
                    <span className="text-xs text-orange-500 font-normal">Read-only (Verified)</span>
                  </label>
                  <input type="text" defaultValue="NMC-XXXX-XXXX" readOnly className="mt-1 w-full rounded border border-slate-200 bg-slate-50 p-2 text-slate-500" />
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
