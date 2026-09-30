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
      <div className="flex items-center gap-3 border-b border-[#DED8CB] pb-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#52685A]/10 text-[#52685A]">
          <Activity className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-xl font-serif font-semibold text-[#242522]">Active Patient Treatments</h2>
          <p className="text-xs text-[#6F7068]">Document clinical observation visits and ongoing trial monitoring</p>
        </div>
      </div>

      {treatments.length === 0 ? (
        <div className="rounded-xl border border-[#DED8CB] bg-[#FCFAF6] p-12 text-center shadow-sm">
          <Activity className="mx-auto mb-3 h-10 w-10 text-[#6F7068]/40" />
          <p className="text-base font-medium text-[#242522]">No active treatments found</p>
          <p className="mt-1 text-sm text-[#6F7068]">When your trial enrollment requests are approved and activated, they will appear here.</p>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {treatments.map((treatment) => (
            <div key={treatment.id} className="flex flex-col rounded-xl border border-[#DED8CB] bg-[#FCFAF6] p-6 shadow-sm">
              <div className="flex-1">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-base font-semibold text-[#242522]">{treatment.trialTitle}</h3>
                  <span className="shrink-0 rounded-full border border-[#52685A]/20 bg-[#52685A]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#52685A]">
                    Enrolled
                  </span>
                </div>
                {/* Bug #7 fix: show patient name if available, email as secondary */}
                <p className="mt-2 text-sm text-[#6F7068]">
                  Patient: <span className="font-medium text-[#242522]">{treatment.patientName || treatment.patientEmail}</span>
                </p>
                {treatment.patientName && (
                  <p className="text-xs text-[#6F7068]/70">{treatment.patientEmail}</p>
                )}
              </div>
              <div className="mt-5 pt-4 border-t border-[#DED8CB]">
                <button
                  onClick={() => setSelectedTreatment(treatment)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#242522] px-4 py-2 text-sm font-medium text-[#F6F3EC] transition-colors hover:bg-[#343531]"
                >
                  <ClipboardPlus className="h-4 w-4" />
                  Submit Treatment Log
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedTreatment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#242522]/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-xl border border-[#DED8CB] bg-[#FCFAF6] p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4 border-b border-[#DED8CB] pb-3">
              <h2 className="text-lg font-serif font-semibold text-[#242522]">Submit Treatment Log</h2>
              <button onClick={resetForm} className="rounded-lg p-1 text-[#6F7068] hover:bg-[#EEEAE0] hover:text-[#242522] transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleLogSubmit(e)} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#242522] uppercase tracking-wider">Patient</label>
                {/* Bug #7 fix: show name + email */}
                <input
                  type="text"
                  disabled
                  value={`${selectedTreatment.patientName || ""}${selectedTreatment.patientName ? ` (${selectedTreatment.patientEmail})` : selectedTreatment.patientEmail}`}
                  className="w-full rounded-lg border border-[#DED8CB] bg-[#EEEAE0]/50 px-3 py-2 text-sm text-[#6F7068]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#242522] uppercase tracking-wider">Date of Visit</label>
                <input
                  type="date"
                  required
                  value={visitDate}
                  onChange={e => setVisitDate(e.target.value)}
                  className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3 py-2 text-sm text-[#242522] focus:border-[#52685A] focus:ring-1 focus:ring-[#52685A]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#242522] uppercase tracking-wider">Treatment Administered</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Chemotherapy Cycle 2"
                  value={treatmentGiven}
                  onChange={e => setTreatmentGiven(e.target.value)}
                  className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3 py-2 text-sm text-[#242522] placeholder:text-[#6F7068]/50 focus:border-[#52685A] focus:ring-1 focus:ring-[#52685A]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#242522] uppercase tracking-wider">Clinical Observations</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Patient responded well..."
                  value={observations}
                  onChange={e => setObservations(e.target.value)}
                  className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3 py-2 text-sm text-[#242522] placeholder:text-[#6F7068]/50 focus:border-[#52685A] focus:ring-1 focus:ring-[#52685A]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#242522] uppercase tracking-wider">Side Effect Severity</label>
                <select
                  value={severity}
                  onChange={e => setSeverity(e.target.value)}
                  className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3 py-2 text-sm text-[#242522] focus:border-[#52685A] focus:ring-1 focus:ring-[#52685A]"
                >
                  <option value="None">None</option>
                  <option value="Mild">Mild</option>
                  <option value="Moderate">Moderate</option>
                  <option value="Severe">Severe</option>
                </select>
              </div>
              {/* Bug #8 fix: actual results field */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#242522] uppercase tracking-wider">Observed Results / Outcomes</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Tumour marker reduced by 15%, patient tolerating well..."
                  value={results}
                  onChange={e => setResults(e.target.value)}
                  className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3 py-2 text-sm text-[#242522] placeholder:text-[#6F7068]/50 focus:border-[#52685A] focus:ring-1 focus:ring-[#52685A]"
                />
              </div>

              <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-[#DED8CB]">
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-4 py-2 text-sm font-medium text-[#6F7068] hover:bg-[#EEEAE0]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-lg bg-[#52685A] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#43554A] disabled:opacity-50"
                >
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
