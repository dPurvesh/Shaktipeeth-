import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { Activity, Bell, CalendarDays, Copy, FileText, FlaskConical, LayoutDashboard, Link as LinkIcon, LogOut, Menu, Microscope, Settings, Users, X } from "lucide-react";
import {
  getOrGenerateDoctorCode,
  fetchStakeholderVerificationStatus,
  fetchMyDoctorProfile,
  fetchUnreadNotificationsCount,
} from "../lib/supabaseApi";

// Placeholder components - will be built next
import { DashboardOverview } from "../components/doctor/DashboardOverview";
import { MyPatients } from "../components/doctor/MyPatients";
import { TrialOpportunities } from "../components/doctor/TrialOpportunities";
import { ActiveTreatments } from "../components/doctor/ActiveTreatments";
import { PatientConnections } from "../components/doctor/PatientConnections";
import { Notifications } from "../components/doctor/Notifications";
import { DoctorApplications } from "../components/doctor/DoctorApplications";
import { DoctorResearchOpportunities } from "../components/doctor/DoctorResearchOpportunities";
import { DoctorWorkshops } from "../components/doctor/DoctorWorkshops";
import { DashboardNotificationBar } from "../components/workshops/DashboardNotificationBar";

type TabId = "overview" | "patients" | "opportunities" | "research" | "workshops" | "applications" | "treatments" | "connections" | "notifications" | "settings";

const sidebarLinks: { id: TabId; label: string; icon: any }[] = [
  { id: "overview", label: "Dashboard", icon: LayoutDashboard },
  { id: "patients", label: "My Patients", icon: Users },
  { id: "opportunities", label: "Trial Opportunities", icon: FlaskConical },
  { id: "research", label: "Research Collaborations", icon: Microscope },
  { id: "workshops", label: "Workshops", icon: CalendarDays },
  { id: "applications", label: "My Applications", icon: FileText },
  { id: "treatments", label: "Active Treatments", icon: Activity },
  { id: "connections", label: "Patient Connections", icon: LinkIcon },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "settings", label: "Profile Settings", icon: Settings },
];

export function DoctorDashboard() {
  const { user, authLoading, logout, showToast } = useApp();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [doctorCode, setDoctorCode] = useState<string>("");
  const [doctorProfile, setDoctorProfile] = useState<{
    doctorName: string;
    hospitalName: string;
    phone: string;
    city: string;
    state: string;
    specialization: string;
    nmrNumber: string;
  } | null>(null);
  const [highlightedCollabId, setHighlightedCollabId] = useState<string | null>(null);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!sidebarOpen) return;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [sidebarOpen]);

  useEffect(() => {
    if (!user?.email) {
      setUnreadNotifCount(0);
      return;
    }
    let active = true;
    void fetchUnreadNotificationsCount(user.email).then((count) => {
      if (active) setUnreadNotifCount(count);
    });
    return () => {
      active = false;
    };
  }, [user?.email, activeTab]);

  useEffect(() => {
    if (authLoading) return;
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

        const [code, profile] = await Promise.all([
          getOrGenerateDoctorCode(email),
          fetchMyDoctorProfile(email).catch(() => null),
        ]);
        setDoctorCode(code);
        setDoctorProfile(profile);
      } catch (err) {
        console.error("Failed to fetch doctor info", err);
      }
    }
    void fetchCodeAndStatus(user.email);
  }, [user, authLoading, navigate]);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F9FC] text-sm font-semibold text-[#0B2E59]">
        Loading Doctor Dashboard...
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="flex flex-col min-h-screen bg-[#F5F9FC]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between border-b border-[#D7E3EC] bg-white px-4 sm:px-6 shadow-xs">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open doctor navigation menu"
            className="focus-ring grid h-9 w-9 place-items-center rounded-lg border border-[#D7E3EC] bg-[#F8FBFD] text-[#0B2E59] hover:bg-[#EEF7F8] lg:hidden"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="flex items-center gap-3 cursor-pointer group" onClick={() => navigate("/")}>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEF7F8] text-[#008F8A] transition-colors group-hover:bg-[#00A7A0] group-hover:text-[#FFFFFF]">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 2L2 7l10 5 10-5-10-5z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M2 17l10 5 10-5" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M2 12l10 5 10-5" />
            </svg>
          </div>
          <div className="hidden sm:block">
            <span className="block font-serif text-base font-medium text-[#0B2E59] leading-tight">Shaktipeeth</span>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#008F8A]">Investigator Workspace</span>
          </div>
        </div>
        </div>

        <div className="flex items-center gap-4">
          {doctorCode && (
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-[#F8FBFD] border border-[#D7E3EC] rounded-lg">
              <span className="text-[11px] text-[#5B7083] font-medium uppercase tracking-wider">Investigator Code:</span>
              <span className="text-xs font-mono font-medium text-[#008F8A]">{doctorCode}</span>
              <button
                type="button"
                aria-label="Copy investigator code"
                onClick={() => {
                  navigator.clipboard.writeText(doctorCode);
                  showToast("Investigator code copied to clipboard.", "success");
                }}
                className="text-[#5B7083] hover:text-[#0B2E59] transition-colors ml-0.5"
                title="Copy Code"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          <div className="text-right hidden sm:block">
            <p className="text-xs font-medium text-[#0B2E59]">{user.name}</p>
            <p className="text-[11px] text-[#5B7083]">{user.email}</p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF7F8] text-xs font-medium text-[#0B2E59] border border-[#D7E3EC]">
            {user.name.charAt(0)}
          </div>
        </div>
      </header>

      {/* Mobile slide-out drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-[#0B2E59]/40 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Doctor navigation menu"
            className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-modal"
          >
            <div className="flex items-center justify-between border-b border-[#D7E3EC] px-4 py-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#008F8A]">Investigator Workspace</p>
                <p className="truncate text-sm font-bold text-[#0B2E59]">{user.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close doctor navigation menu"
                className="focus-ring grid h-8 w-8 place-items-center rounded-lg border border-[#D7E3EC] text-[#5B7083] hover:text-[#0B2E59]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
              {sidebarLinks.map((link) => (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(link.id);
                    setSidebarOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2.5 rounded-lg px-3 py-2.5 text-xs font-medium transition-colors ${
                    activeTab === link.id
                      ? "bg-[#F8FBFD] border border-[#D7E3EC] text-[#0B2E59] shadow-xs"
                      : "text-[#5B7083] hover:bg-[#F8FBFD] hover:text-[#0B2E59]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <link.icon className={`h-4 w-4 stroke-[1.75] ${activeTab === link.id ? "text-[#008F8A]" : "text-[#5B7083]"}`} />
                    {link.label}
                  </span>
                  {link.id === "notifications" && unreadNotifCount > 0 && (
                    <span className="rounded-full bg-[#00A7A0] px-2 py-0.5 text-[10px] font-bold text-white">
                      {unreadNotifCount}
                    </span>
                  )}
                </button>
              ))}
            </nav>
            <div className="border-t border-[#D7E3EC]/80 p-4">
              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  void logout();
                  navigate("/stakeholder-portal");
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#5B7083] transition-colors hover:bg-[#A64B44]/10 hover:text-[#A64B44]"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-64 border-r border-[#D7E3EC] bg-white hidden lg:flex lg:flex-col shrink-0 relative z-10">
          <div className="flex items-center px-5 py-5 border-b border-[#D7E3EC]/80">
            <div className="h-8 w-8 rounded-lg bg-[#EEF7F8] flex items-center justify-center mr-2.5 text-[#008F8A]">
              <Activity className="h-4 w-4 stroke-[1.75]" />
            </div>
            <div>
              <h2 className="text-xs font-semibold text-[#0B2E59] leading-tight">Clinical Investigator</h2>
              <p className="text-[10px] text-[#5B7083]">Oncology Registry</p>
            </div>
          </div>
          <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
            {sidebarLinks.map((link) => (
              <button
                key={link.id}
                onClick={() => setActiveTab(link.id)}
                className={`flex w-full items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  activeTab === link.id
                    ? "bg-[#F8FBFD] border border-[#D7E3EC] text-[#0B2E59] shadow-xs"
                    : "text-[#5B7083] hover:bg-[#F8FBFD] hover:text-[#0B2E59]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <link.icon className={`h-4 w-4 stroke-[1.75] ${activeTab === link.id ? "text-[#008F8A]" : "text-[#5B7083]"}`} />
                  {link.label}
                </span>
                {link.id === "notifications" && unreadNotifCount > 0 && (
                  <span className="rounded-full bg-[#00A7A0] px-2 py-0.5 text-[10px] font-bold text-white">
                    {unreadNotifCount}
                  </span>
                )}
              </button>
            ))}
          </nav>
          <div className="border-t border-[#D7E3EC]/80 p-4">
            <button
              onClick={() => {
                void logout();
                navigate("/stakeholder-portal");
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#5B7083] transition-colors hover:bg-[#A64B44]/10 hover:text-[#A64B44]"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-8 bg-[#F5F9FC] relative">
          <header className="mb-6 flex items-center justify-between border-b border-[#D7E3EC]/80 pb-4">
            <h1 className="font-serif text-2xl font-medium text-[#0B2E59] tracking-tight flex items-center gap-2.5">
              {sidebarLinks.find((l) => l.id === activeTab)?.icon && (
                <span className="text-[#008F8A] bg-[#EEF7F8] p-1.5 rounded-lg">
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
            {activeTab === "overview" && (
              <DashboardNotificationBar
                email={user.email}
                onOpenNotifications={() => setActiveTab("notifications")}
                onOpenWorkshops={() => setActiveTab("workshops")}
                onUnreadCountChange={setUnreadNotifCount}
              />
            )}
            {activeTab === "overview" && <DashboardOverview />}
            {activeTab === "patients" && <MyPatients />}
            {activeTab === "opportunities" && <TrialOpportunities />}
            {activeTab === "research" && <DoctorResearchOpportunities highlightedCollabId={highlightedCollabId} />}
            {activeTab === "workshops" && <DoctorWorkshops />}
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
              <div className="rounded-2xl border border-[#D7E3EC] bg-white p-6 shadow-sm">
                <h2 className="font-serif text-lg font-medium text-[#0B2E59] mb-4">Investigator Profile Settings</h2>
                <form className="space-y-4 max-w-xl" onSubmit={(e) => { e.preventDefault(); showToast("Investigator profile fields are managed by Consortium verification. Contact admin to update verified details.", "info"); }}>
                  <div>
                    <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">Full Professional Name</label>
                    <input type="text" value={doctorProfile?.doctorName || user.name} readOnly className="w-full rounded-xl border border-[#D7E3EC] bg-[#EEF7F8]/50 px-3.5 py-2.5 text-xs text-[#5B7083]" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">Direct Contact Number</label>
                      <input type="text" value={doctorProfile?.phone || "Not provided"} readOnly className="w-full rounded-xl border border-[#D7E3EC] bg-[#EEF7F8]/50 px-3.5 py-2.5 text-xs text-[#5B7083]" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">City</label>
                      <input type="text" value={doctorProfile?.city ? `${doctorProfile.city}${doctorProfile.state ? `, ${doctorProfile.state}` : ""}` : "Not provided"} readOnly className="w-full rounded-xl border border-[#D7E3EC] bg-[#EEF7F8]/50 px-3.5 py-2.5 text-xs text-[#5B7083]" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">Hospital / Academic Medical Center</label>
                    <input type="text" value={doctorProfile?.hospitalName || "Not provided"} readOnly className="w-full rounded-xl border border-[#D7E3EC] bg-[#EEF7F8]/50 px-3.5 py-2.5 text-xs text-[#5B7083]" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0B2E59] mb-1.5 flex justify-between">
                      <span>Investigator Code</span>
                      <span className="text-[11px] text-[#008F8A] font-normal">Share with patients for direct referral link</span>
                    </label>
                    <div className="relative">
                      <input type="text" value={doctorCode} readOnly className="w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs font-mono font-medium text-[#008F8A]" />
                      <button
                        type="button"
                        aria-label="Copy investigator code"
                        onClick={() => {
                          navigator.clipboard.writeText(doctorCode);
                          showToast("Investigator code copied to clipboard.", "success");
                        }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#5B7083] hover:text-[#0B2E59]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0B2E59] mb-1.5 flex justify-between">
                      <span>NMC Registration Number</span>
                      <span className="text-[11px] text-[#A86408] font-normal">Verified Credential</span>
                    </label>
                    <input type="text" value={doctorProfile?.nmrNumber || "Pending record lookup"} readOnly className="w-full rounded-xl border border-[#D7E3EC] bg-[#EEF7F8]/50 px-3.5 py-2.5 text-xs text-[#5B7083]" />
                  </div>
                  <div className="pt-2">
                    <button type="submit" className="rounded-xl bg-[#0B2E59] px-5 py-2.5 text-xs font-medium text-[#FFFFFF] hover:bg-[#173B5D] transition-colors">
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
