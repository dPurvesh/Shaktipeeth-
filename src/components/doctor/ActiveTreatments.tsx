import { Activity, ClipboardPlus, History } from "lucide-react";
import { useEffect, useState } from "react";
import { fetchActiveTreatments } from "../../lib/supabaseApi";
import { useApp } from "../../context/AppContext";

export function ActiveTreatments() {
  const { user } = useApp();
  const [treatments, setTreatments] = useState<any[]>([]);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user) return;
      try {
        const data = await fetchActiveTreatments(user.email);
        if (active) setTreatments(data);
      } catch (err) {}
    }
    void load();
    return () => { active = false; };
  }, [user]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
        <Activity className="h-6 w-6 text-teal" />
        <h2 className="text-xl font-bold text-navy">Active Patient Treatments</h2>
      </div>

      {treatments.length === 0 ? (
        <div className="contrast-panel rounded-md border border-slate-200 bg-white p-12 text-center shadow-sm">
          <Activity className="mx-auto mb-4 h-12 w-12 text-slate-300" />
          <p className="text-lg font-medium text-navy">No active treatments found</p>
          <p className="mt-2 text-slate-500">When your trial enrollment requests are approved and activated, they will appear here.</p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {treatments.map((treatment) => (
            <div key={treatment.id} className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
               <h3 className="text-lg font-bold text-navy">{treatment.trialTitle}</h3>
               <p className="text-slate-600 mb-2">Patient: {treatment.patientEmail}</p>
               <span className="rounded-full bg-teal/10 px-3 py-1 text-xs font-bold text-teal">
                 Enrolled
               </span>
               <div className="mt-4 pt-4 border-t border-slate-200">
                 <button onClick={() => alert("Treatment log form would open here.")} className="focus-ring flex w-full items-center justify-center gap-2 rounded bg-navy px-4 py-2 font-bold text-white hover:bg-teal">
                   <ClipboardPlus className="h-4 w-4" />
                   Submit Treatment Log
                 </button>
               </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
