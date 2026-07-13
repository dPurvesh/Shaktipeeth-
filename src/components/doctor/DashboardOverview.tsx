import { Activity, FileText, FlaskConical, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { fetchDoctorPatients, fetchDoctorPatientConnections, fetchDoctorConsentRequests, fetchActiveTreatments } from "../../lib/supabaseApi";
import { useApp } from "../../context/AppContext";

export function DashboardOverview() {
  const { user } = useApp();
  const [stats, setStats] = useState({
    totalPatients: 0,
    activeTrials: 0, // Mocked for now or calculated later
    patientsEnrolled: 0,
    pendingRequests: 0,
    pendingConsents: 0,
    treatmentLogs: 0,
  });

  useEffect(() => {
    let active = true;
    async function loadStats() {
      if (!user) return;
      try {
        const patients = await fetchDoctorPatients(user.email);
        const connections = await fetchDoctorPatientConnections(user.email);
        const consents = await fetchDoctorConsentRequests(user.email);
        const treatments = await fetchActiveTreatments(user.email);
        if (!active) return;

        setStats({
          totalPatients: patients.length,
          activeTrials: 0, // TODO: Fetch trials this doctor is PI of or involved in
          patientsEnrolled: treatments.length,
          pendingRequests: connections.filter((c: any) => c.status === "Pending").length,
          pendingConsents: consents.filter((c: any) => c.status === "pending").length,
          treatmentLogs: 0, // TODO: Count treatment logs
        });
      } catch (err) {
        console.error(err);
      }
    }
    void loadStats();
    return () => {
      active = false;
    };
  }, [user]);

  const cards = [
    { label: "Total Patients", value: stats.totalPatients, icon: Users, color: "text-blue-600", bg: "bg-blue-100" },
    { label: "Active Clinical Trials", value: stats.activeTrials, icon: FlaskConical, color: "text-purple-600", bg: "bg-purple-100" },
    { label: "Patients Enrolled", value: stats.patientsEnrolled, icon: Activity, color: "text-teal", bg: "bg-teal/10" },
    { label: "Pending Connection Requests", value: stats.pendingRequests, icon: Users, color: "text-orange-600", bg: "bg-orange-100" },
    { label: "Pending Consent Requests", value: stats.pendingConsents, icon: FileText, color: "text-yellow-600", bg: "bg-yellow-100" },
    { label: "Treatment Logs (Month)", value: stats.treatmentLogs, icon: FileText, color: "text-green-600", bg: "bg-green-100" },
  ];

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((card, idx) => (
        <div key={idx} className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">{card.label}</p>
              <p className="mt-2 text-3xl font-bold text-navy">{card.value}</p>
            </div>
            <div className={`flex h-12 w-12 items-center justify-center rounded-full ${card.bg}`}>
              <card.icon className={`h-6 w-6 ${card.color}`} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
