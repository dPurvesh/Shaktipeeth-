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
    { label: "Total Patients", value: stats.totalPatients, icon: Users, color: "text-[#52685A]", bg: "bg-[#52685A]/10" },
    { label: "Active Clinical Trials", value: stats.activeTrials, icon: FlaskConical, color: "text-[#242522]", bg: "bg-[#EEEAE0]" },
    { label: "Patients Enrolled", value: stats.patientsEnrolled, icon: Activity, color: "text-[#52685A]", bg: "bg-[#52685A]/10" },
    { label: "Pending Connection Requests", value: stats.pendingRequests, icon: Users, color: "text-[#B88648]", bg: "bg-[#B88648]/10" },
    { label: "Pending Consent Requests", value: stats.pendingConsents, icon: FileText, color: "text-[#B88648]", bg: "bg-[#B88648]/10" },
    { label: "Treatment Logs (This Month)", value: stats.treatmentLogs, icon: FileText, color: "text-[#52685A]", bg: "bg-[#52685A]/10" },
  ];

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((card, idx) => (
        <div key={idx} className="rounded-xl border border-[#DED8CB] bg-[#FCFAF6] p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-[#6F7068] uppercase tracking-wider">{card.label}</p>
              <p className="mt-2 text-3xl font-serif font-semibold text-[#242522]">{card.value}</p>
            </div>
            <div className={`flex h-12 w-12 items-center justify-center rounded-xl border border-[#DED8CB]/60 ${card.bg}`}>
              <card.icon className={`h-5 w-5 ${card.color}`} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
