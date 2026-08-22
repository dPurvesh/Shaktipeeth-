import { Activity, ClipboardPlus, X } from "lucide-react";
import { useEffect, useState } from "react";
import { fetchActiveTreatments, submitTreatmentLog } from "../../lib/supabaseApi";
import { useApp } from "../../context/AppContext";

export function ActiveTreatments() {
  const { user, showToast } = useApp();
  const [treatments, setTreatments] = useState<any[]>([]);
  const [selectedTreatment, setSelectedTreatment] = useState<any | null>(null);

  // Form State
  const [visitDate, setVisitDate] = useState("");
  const [treatmentGiven, setTreatmentGiven] = useState("");
  const [observations, setObservations] = useState("");
  const [severity, setSeverity] = useState("None");
  // Bug #8 fix: add a results field to the form
  const [results, setResults] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  function resetForm() {
    setVisitDate("");
    setTreatmentGiven("");
    setObservations("");
    setSeverity("None");
    setResults("");
    setSelectedTreatment(null);
  }

  async function handleLogSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !selectedTreatment) return;
    setIsSubmitting(true);
    try {
      await submitTreatmentLog({
        patient_email: selectedTreatment.patientEmail,
        doctor_email: user.email,
        trial_id: selectedTreatment.trialId || "Unknown",
        visit_date: visitDate,
        treatment_administered: treatmentGiven,
        clinical_observation: observations,
        severity_level: severity,
        // Bug #8 fix: use doctor-entered results, not hardcoded string
        results: results || "Pending evaluation"
      });
      showToast("Treatment log submitted successfully!", "success");
      resetForm();
    } catch (err) {
      showToast("Failed to submit treatment log", "error");
    } finally {
      setIsSubmitting(false);
    }
  }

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
            <div key={treatment.id} className="contrast-panel flex flex-col rounded-md border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex-1">
                <h3 className="text-lg font-bold text-navy">{treatment.trialTitle}</h3>
                {/* Bug #7 fix: show patient name if available, email as secondary */}
                <p className="text-slate-600 mb-1">
                  Patient: <span className="font-semibold">{treatment.patientName || treatment.patientEmail}</span>
                </p>
                {treatment.patientName && (
                  <p className="text-xs text-slate-400 mb-2">{treatment.patientEmail}</p>
                )}
                <span className="rounded-full bg-teal/10 px-3 py-1 text-xs font-bold text-teal">
                  Enrolled
                </span>
              </div>
              <div className="mt-4 pt-4 border-t border-slate-200">
                <button onClick={() => setSelectedTreatment(treatment)} className="focus-ring flex w-full items-center justify-center gap-2 rounded bg-navy px-4 py-2 font-bold text-white hover:bg-teal">
                  <ClipboardPlus className="h-4 w-4" />
                  Submit Treatment Log
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedTreatment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4 border-b border-slate-200 pb-3">
              <h2 className="text-xl font-bold text-navy">Submit Treatment Log</h2>
              <button onClick={resetForm} className="rounded-full p-1 hover:bg-slate-100 text-slate-500 hover:text-red-500 transition-colors">
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={(e) => void handleLogSubmit(e)} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-bold text-slate-700">Patient</label>
                {/* Bug #7 fix: show name + email */}
                <input type="text" disabled value={`${selectedTreatment.patientName || ""}${selectedTreatment.patientName ? ` (${selectedTreatment.patientEmail})` : selectedTreatment.patientEmail}`} className="w-full rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-slate-500" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-bold text-slate-700">Date of Visit</label>
                <input type="date" required value={visitDate} onChange={e => setVisitDate(e.target.value)} className="focus-ring w-full rounded-md border border-slate-300 px-3 py-2" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-bold text-slate-700">Treatment Administered</label>
                <input type="text" required placeholder="e.g. Chemotherapy Cycle 2" value={treatmentGiven} onChange={e => setTreatmentGiven(e.target.value)} className="focus-ring w-full rounded-md border border-slate-300 px-3 py-2" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-bold text-slate-700">Clinical Observations</label>
                <textarea required rows={3} placeholder="Patient responded well..." value={observations} onChange={e => setObservations(e.target.value)} className="focus-ring w-full rounded-md border border-slate-300 px-3 py-2"></textarea>
              </div>
              <div>
                <label className="mb-1 block text-sm font-bold text-slate-700">Side Effect Severity</label>
                <select value={severity} onChange={e => setSeverity(e.target.value)} className="focus-ring w-full rounded-md border border-slate-300 px-3 py-2">
                  <option value="None">None</option>
                  <option value="Mild">Mild</option>
                  <option value="Moderate">Moderate</option>
                  <option value="Severe">Severe</option>
                </select>
              </div>
              {/* Bug #8 fix: actual results field */}
              <div>
                <label className="mb-1 block text-sm font-bold text-slate-700">Observed Results / Outcomes</label>
                <textarea rows={2} placeholder="e.g. Tumour marker reduced by 15%, patient tolerating well..." value={results} onChange={e => setResults(e.target.value)} className="focus-ring w-full rounded-md border border-slate-300 px-3 py-2"></textarea>
              </div>

              <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button type="button" onClick={resetForm} className="rounded px-4 py-2 font-bold text-slate-600 hover:bg-slate-100">Cancel</button>
                <button type="submit" disabled={isSubmitting} className="focus-ring rounded bg-teal px-6 py-2 font-bold text-white hover:bg-teal/90 disabled:opacity-50">
                  {isSubmitting ? "Submitting..." : "Save Log"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
