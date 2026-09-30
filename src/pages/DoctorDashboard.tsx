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
import { DoctorApplications } from "../components/doctor/DoctorApplications";
import { DoctorResearchOpportunities } from "../components/doctor/DoctorResearchOpportunities";

type TabId = "overview" | "patients" | "opportunities" | "research" | "applications" | "treatments" | "connections" | "notifications" | "settings";

const sidebarLinks: { id: TabId; label: string; icon: any }[] = [
  { id: "overview", label: "Dashboard", icon: LayoutDashboard },
  { id: "patients", label: "My Patients", icon: Users },
  { id: "opportunities", label: "Trial Opportunities", icon: FlaskConical },
  { id: "research", label: "Research Collaborations", icon: FlaskConical },
  { id: "applications", label: "My Applications", icon: FileText },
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
  const [highlightedCollabId, setHighlightedCollabId] = useState<string | null>(null);

  useEffect(() => {
    if (!user || user.role !== "Doctor") {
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
    <div className="flex flex-col min-h-screen bg-[#F6F3EC]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between border-b border-[#DED8CB] bg-[#FCFAF6] px-4 sm:px-6 shadow-xs">
        <div className="flex items-center gap-3 cursor-pointer group" onClick={() => navigate("/")}>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEEAE0] text-[#52685A] transition-colors group-hover:bg-[#52685A] group-hover:text-[#FCFAF6]">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 2L2 7l10 5 10-5-10-5z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M2 17l10 5 10-5" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M2 12l10 5 10-5" />
            </svg>
          </div>
          <div className="hidden sm:block">
            <span className="block font-serif text-base font-medium text-[#242522] leading-tight">Shaktipeeth</span>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#52685A]">Investigator Workspace</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {doctorCode && (
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-[#FAF8F5] border border-[#DED8CB] rounded-lg">
              <span className="text-[11px] text-[#6F7068] font-medium uppercase tracking-wider">Investigator Code:</span>
              <span className="text-xs font-mono font-medium text-[#52685A]">{doctorCode}</span>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(doctorCode);
                  alert("Investigator Code copied to clipboard!");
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
              <Activity className="h-4 w-4 stroke-[1.75]" />
            </div>
            <div>
              <h2 className="text-xs font-semibold text-[#242522] leading-tight">Clinical Investigator</h2>
              <p className="text-[10px] text-[#6F7068]">Oncology Registry</p>
            </div>
          </div>
          <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
            {sidebarLinks.map((link) => (
              <button
                key={link.id}
                onClick={() => setActiveTab(link.id)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  activeTab === link.id
                    ? "bg-[#FAF8F5] border border-[#DED8CB] text-[#242522] shadow-xs"
                    : "text-[#6F7068] hover:bg-[#FAF8F5] hover:text-[#242522]"
                }`}
              >
                <link.icon className={`h-4 w-4 stroke-[1.75] ${activeTab === link.id ? "text-[#52685A]" : "text-[#6F7068]"}`} />
                {link.label}
              </button>
            ))}
          </nav>
          <div className="border-t border-[#DED8CB]/60 p-4">
            <button
              onClick={() => {
                void logout();
                navigate("/stakeholder-portal");
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#6F7068] transition-colors hover:bg-[#A64B44]/10 hover:text-[#A64B44]"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-8 bg-[#F6F3EC] relative">
          <header className="mb-6 flex items-center justify-between border-b border-[#DED8CB]/60 pb-4">
            <h1 className="font-serif text-2xl font-medium text-[#242522] tracking-tight flex items-center gap-2.5">
              {sidebarLinks.find((l) => l.id === activeTab)?.icon && (
                <span className="text-[#52685A] bg-[#EEEAE0] p-1.5 rounded-lg">
                  {(() => {
                    const Icon = sidebarLinks.find((l) => l.id === activeTab)?.icon;
                    return Icon ? <Icon className="h-4 w-4 stroke-[1.75]" /> : null;
                  })()}
                </span>
              )}
              {sidebarLinks.find((l) => l.id === activeTab)?.label}
            </h1>
          </header>

          <div className="transition-opacity duration-300">
            {activeTab === "overview" && <DashboardOverview />}
            {activeTab === "patients" && <MyPatients />}
            {activeTab === "opportunities" && <TrialOpportunities />}
            {activeTab === "research" && <DoctorResearchOpportunities highlightedCollabId={highlightedCollabId} />}
            {activeTab === "applications" && <DoctorApplications />}
            {activeTab === "treatments" && <ActiveTreatments />}
            {activeTab === "connections" && <PatientConnections />}
            {activeTab === "notifications" && (
              <Notifications
                onNavigateOpportunity={(collabId: string) => {
                  setHighlightedCollabId(collabId);
                  setActiveTab("research");
                }}
              />
            )}
            {activeTab === "settings" && (
              <div className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-6 shadow-sm">
                <h2 className="font-serif text-lg font-medium text-[#242522] mb-4">Investigator Profile Settings</h2>
                <form className="space-y-4 max-w-xl" onSubmit={(e) => { e.preventDefault(); alert("Profile updated successfully"); }}>
                  <div>
                    <label className="block text-xs font-medium text-[#242522] mb-1.5">Full Professional Name</label>
                    <input type="text" defaultValue={user.name} className="w-full rounded-xl border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#242522] mb-1.5">Direct Contact Number</label>
                      <input type="text" placeholder="+91 XXXXX XXXXX" className="w-full rounded-xl border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#242522] mb-1.5">City</label>
                      <input type="text" placeholder="City" className="w-full rounded-xl border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#242522] mb-1.5">Hospital / Academic Medical Center</label>
                    <input type="text" placeholder="e.g. Tata Memorial Hospital, AIIMS New Delhi" className="w-full rounded-xl border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#242522] mb-1.5 flex justify-between">
                      <span>Investigator Code</span>
                      <span className="text-[11px] text-[#52685A] font-normal">Share with patients for direct referral link</span>
                    </label>
                    <div className="relative">
                      <input type="text" value={doctorCode} readOnly className="w-full rounded-xl border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs font-mono font-medium text-[#52685A]" />
                      <button type="button" onClick={() => navigator.clipboard.writeText(doctorCode)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#6F7068] hover:text-[#242522]">
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#242522] mb-1.5 flex justify-between">
                      <span>NMC Registration Number</span>
                      <span className="text-[11px] text-[#B88648] font-normal">Verified Credential</span>
                    </label>
                    <input type="text" defaultValue="NMC-VERIFIED" readOnly className="w-full rounded-xl border border-[#DED8CB] bg-[#EEEAE0]/50 px-3.5 py-2.5 text-xs text-[#6F7068]" />
                  </div>
                  <div className="pt-2">
                    <button type="submit" className="rounded-xl bg-[#242522] px-5 py-2.5 text-xs font-medium text-[#FCFAF6] hover:bg-[#333530] transition-colors">
                      Save Profile Changes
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
