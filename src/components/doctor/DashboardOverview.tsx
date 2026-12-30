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
    { label: "Total Patients", value: stats.totalPatients, icon: Users, color: "text-[#008F8A]", bg: "bg-[#00A7A0]/10" },
    { label: "Active Clinical Trials", value: stats.activeTrials, icon: FlaskConical, color: "text-[#0B2E59]", bg: "bg-[#EEF7F8]" },
    { label: "Patients Enrolled", value: stats.patientsEnrolled, icon: Activity, color: "text-[#008F8A]", bg: "bg-[#00A7A0]/10" },
    { label: "Pending Connection Requests", value: stats.pendingRequests, icon: Users, color: "text-[#A86408]", bg: "bg-[#E99B12]/10" },
    { label: "Pending Consent Requests", value: stats.pendingConsents, icon: FileText, color: "text-[#A86408]", bg: "bg-[#E99B12]/10" },
    { label: "Treatment Logs (This Month)", value: stats.treatmentLogs, icon: FileText, color: "text-[#008F8A]", bg: "bg-[#00A7A0]/10" },
  ];

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((card, idx) => (
        <div key={idx} className="rounded-xl border border-[#D7E3EC] bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-[#5B7083] uppercase tracking-wider">{card.label}</p>
              <p className="mt-2 text-3xl font-serif font-semibold text-[#0B2E59]">{card.value}</p>
            </div>
            <div className={`flex h-12 w-12 items-center justify-center rounded-xl border border-[#D7E3EC]/80 ${card.bg}`}>
              <card.icon className={`h-5 w-5 ${card.color}`} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
