import { Activity, FileText, FlaskConical, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { fetchDoctorPatients, fetchDoctorPatientConnections, fetchDoctorConsentRequests, fetchActiveTreatments, fetchTrials } from "../../lib/supabaseApi";
import { useApp } from "../../context/AppContext";
import { supabase } from "../../lib/supabase";

export function DashboardOverview() {
  const { user } = useApp();
  const [stats, setStats] = useState({
    totalPatients: 0,
    activeTrials: 0,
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
        const [patients, connections, consents, treatments, allTrials] = await Promise.all([
          fetchDoctorPatients(user.email),
          fetchDoctorPatientConnections(user.email),
          fetchDoctorConsentRequests(user.email),
          fetchActiveTreatments(user.email),
          fetchTrials(),
        ]);

        // Fetch actual treatment log count for this doctor this month
        let treatmentLogsCount = 0;
        if (supabase) {
          const startOfMonth = new Date();
          startOfMonth.setDate(1);
          startOfMonth.setHours(0, 0, 0, 0);
          const { count } = await supabase
            .from("treatment_logs")
            .select("id", { count: "exact", head: true })
            .ilike("doctor_email", user.email)
            .gte("created_at", startOfMonth.toISOString());
          treatmentLogsCount = count ?? 0;
        }

        if (!active) return;

        setStats({
          totalPatients: patients.length,
          // Bug #2 fix: only count trials that are actually "Recruiting", not all trials as fallback
          activeTrials: allTrials.filter((t: any) => t.status === "Recruiting").length,
          patientsEnrolled: treatments.length,
          pendingRequests: connections.filter((c: any) => c.status === "Pending").length,
          pendingConsents: consents.filter((c: any) => c.status === "pending").length,
          // Bug #1 fix: use real DB count, not treatments.length * 2
          treatmentLogs: treatmentLogsCount,
        });
      } catch (err) {
        console.error(err);
      }
    }
    void loadStats();
    return () => { active = false; };
  }, [user]);

  const cards = [
    { label: "Total Patients", value: stats.totalPatients, icon: Users, color: "text-blue-600", bg: "bg-blue-100" },
    { label: "Active Clinical Trials", value: stats.activeTrials, icon: FlaskConical, color: "text-purple-600", bg: "bg-purple-100" },
    { label: "Patients Enrolled", value: stats.patientsEnrolled, icon: Activity, color: "text-teal", bg: "bg-teal/10" },
    { label: "Pending Connection Requests", value: stats.pendingRequests, icon: Users, color: "text-orange-600", bg: "bg-orange-100" },
    { label: "Pending Consent Requests", value: stats.pendingConsents, icon: FileText, color: "text-yellow-600", bg: "bg-yellow-100" },
    { label: "Treatment Logs (This Month)", value: stats.treatmentLogs, icon: FileText, color: "text-green-600", bg: "bg-green-100" },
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
