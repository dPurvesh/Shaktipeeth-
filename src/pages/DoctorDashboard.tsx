import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { Activity, Bell, FileText, FlaskConical, LayoutDashboard, Link as LinkIcon, LogOut, Settings, Users, Copy } from "lucide-react";
import { getOrGenerateDoctorCode, fetchStakeholderVerificationStatus } from "../lib/supabaseApi";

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
    
    async function fetchCodeAndStatus(email: string) {
      try {
        const status = await fetchStakeholderVerificationStatus(email);
        if (status?.toLowerCase() !== "approved") {
          navigate("/stakeholder-dashboard");
          return;
        }

        const code = await getOrGenerateDoctorCode(email);
        setDoctorCode(code);
      } catch (err) {
        console.error("Failed to fetch doctor info", err);
      }
    }
    void fetchCodeAndStatus(user.email);
  }, [user, navigate]);

  if (!user) return null;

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
          {doctorCode && (
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-teal/5 border border-teal/20 rounded-md shadow-sm transition-all hover:bg-teal/10">
              <span className="text-xs text-teal/80 font-bold uppercase">Doctor Code:</span>
              <span className="text-sm font-mono font-bold text-teal">{doctorCode}</span>
              <button 
                onClick={() => {
                  navigator.clipboard.writeText(doctorCode);
                  alert("Doctor Code copied to clipboard!");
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
            <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400">Investigator Portal</h2>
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
  </div>
);
}
