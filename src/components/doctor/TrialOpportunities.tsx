import { FlaskConical, Search, ArrowRight, UserPlus, X } from "lucide-react";
import { useEffect, useState } from "react";
import { fetchTrials, submitPIApplication, fetchDoctorPatients, applyPatientToTrial, uploadAnonymousDocument, fetchInvestigatorTrials } from "../../lib/supabaseApi";
import { useApp } from "../../context/AppContext";
import { CANCER_TYPES, OTHER_CANCER_LABEL, parseDiagnosisValue, formatDiagnosisForStorage } from "../../constants/cancerTypes";

export function TrialOpportunities() {
  const { user, showToast, trials: contextTrials } = useApp();
  const [trials, setTrials] = useState<any[]>(contextTrials);
  const [search, setSearch] = useState("");
  const [patients, setPatients] = useState<any[]>([]);
  
  const [enrollTrial, setEnrollTrial] = useState<any | null>(null);
  const [enrollForm, setEnrollForm] = useState({
    patientEmail: "",
    age: "",
    gender: "",
    cancerType: "",
    cancerStage: "",
    biomarkers: "",
    priorTreatments: "",
    performanceStatus: "",
    summary: "",
    patientPhone: "",
  });
  const [medicalDocFile, setMedicalDocFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleApplyAsPI(trialTitle: string) {
    if (!user) return;
    try {
      await submitPIApplication(user.email, user.name, trialTitle);
      showToast("PI Application submitted to admin", "success");
    } catch (err) {
      showToast("Failed to submit application", "error");
    }
  }

  useEffect(() => {
    async function loadTrials() {
      if (contextTrials.length === 0) {
        try {
          const data = await fetchTrials();
          const investigatorTrials = user?.email ? await fetchInvestigatorTrials(user.email).catch(() => []) : [];
          setTrials([...data, ...investigatorTrials.filter((candidate: any) => !data.some((trial) => trial.id === candidate.id))]);
        } catch (err) {}
      } else {
        const investigatorTrials = user?.email ? await fetchInvestigatorTrials(user.email).catch(() => []) : [];
        setTrials([...contextTrials, ...investigatorTrials.filter((candidate: any) => !contextTrials.some((trial) => trial.id === candidate.id))]);
      }
    }
    void loadTrials();
  }, [contextTrials, user?.email]);

  useEffect(() => {
    if (user?.email) {
      fetchDoctorPatients(user.email).then(setPatients).catch(console.error);
    }
  }, [user]);

  const handleEnrollSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !enrollTrial || !enrollForm.patientEmail) return;
    setIsSubmitting(true);
    try {
      const p = patients.find(p => p.email === enrollForm.patientEmail);
      let uploadedDocUrl = "";
      if (medicalDocFile) {
        uploadedDocUrl = await uploadAnonymousDocument(medicalDocFile);
      }

      await applyPatientToTrial({
        trialId: enrollTrial.id,
        trialTitle: enrollTrial.title,
        patientName: p ? p.name : "Unknown",
        patientEmail: enrollForm.patientEmail,
        patientPhone: enrollForm.patientPhone,
        doctorName: user.name,
        doctorContact: user.email,
        applicantType: user.role,
        applicantEmail: user.email,
        pharmaEmail: enrollTrial.proposerEmail || "",
        age: enrollForm.age,
        gender: enrollForm.gender,
        cancerType: enrollForm.cancerType,
        cancerStage: enrollForm.cancerStage,
        biomarkers: enrollForm.biomarkers,
        priorTreatments: enrollForm.priorTreatments,
        performanceStatus: enrollForm.performanceStatus,
        summary: enrollForm.summary,
        medicalHistoryDoc: uploadedDocUrl || undefined
      });
      showToast("Patient application submitted successfully to Admin.", "success");
      setEnrollTrial(null);
      setMedicalDocFile(null);
      setEnrollForm({ patientEmail: "", age: "", gender: "", cancerType: "", cancerStage: "", biomarkers: "", priorTreatments: "", performanceStatus: "", summary: "", patientPhone: "" });
    } catch (err) {
      showToast("Failed to submit patient application.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Bug #10 fix: auto-fill form fields from patient profile when patient is selected
  function handlePatientSelect(email: string) {
    const p = patients.find(p => p.email === email);
    if (p) {
      setEnrollForm(prev => ({
        ...prev,
        patientEmail: email,
        gender: p.gender && p.gender !== "Not specified" ? p.gender : prev.gender,
        cancerType: p.diagnosis && p.diagnosis !== "Not specified" ? p.diagnosis : prev.cancerType,
        cancerStage: p.cancerStage && p.cancerStage !== "Unknown" ? p.cancerStage : prev.cancerStage,
        patientPhone: p.contactNumber && p.contactNumber !== "Not specified" ? p.contactNumber : prev.patientPhone,
        age: p.dateOfBirth ? String(Math.floor((Date.now() - new Date(p.dateOfBirth).getTime()) / (365.25 * 24 * 3600 * 1000))) : prev.age,
      }));
    } else {
      setEnrollForm(prev => ({ ...prev, patientEmail: email }));
      setMedicalDocFile(null);
    }
  }

  const filtered = trials.filter((t) => 
    t.approvalStatus === "Approved" &&
    (t.status === "Recruiting" || t.status === "Active") &&
    (t.title.toLowerCase().includes(search.toLowerCase()) || 
     t.area.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4 border-b border-[#DED8CB] pb-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6F7068]" />
          <input
            type="text"
            placeholder="Search active clinical trials..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] pl-9 pr-4 py-2 text-sm text-[#242522] placeholder:text-[#6F7068]/50 focus:border-[#52685A] focus:ring-1 focus:ring-[#52685A]"
          />
        </div>
      </div>

      <div className="grid gap-4">
        {filtered.map((trial) => (
          <div key={trial.id} className="rounded-xl border border-[#DED8CB] bg-[#FCFAF6] p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 hover:border-[#52685A]/50 transition-colors">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <span className="rounded-full border border-[#52685A]/20 bg-[#52685A]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#52685A]">
                  {trial.phase}
                </span>
                <span className="rounded-full border border-[#B88648]/20 bg-[#B88648]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#B88648]">
                  {trial.status}
                </span>
              </div>
              <h3 className="text-lg font-serif font-semibold text-[#242522]">{trial.title}</h3>
              <p className="mt-1.5 text-xs text-[#6F7068] line-clamp-2 leading-relaxed">{trial.description}</p>
              
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-[#6F7068]">
                <p><span className="font-semibold text-[#242522]">Area:</span> {trial.area}</p>
                <p><span className="font-semibold text-[#242522]">Sponsor:</span> {trial.sponsor}</p>
                <p><span className="font-semibold text-[#242522]">PI:</span> {trial.principalInvestigator}</p>
              </div>
            </div>
            
            <div className="shrink-0 flex flex-col sm:flex-row md:flex-col gap-2">
              <button
                onClick={() => setEnrollTrial(trial)}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#52685A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#43554A] transition-colors"
              >
                Enroll Patient
                <UserPlus className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => void handleApplyAsPI(trial.title)}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-4 py-2 text-xs font-semibold text-[#242522] hover:bg-[#EEEAE0] transition-colors"
              >
                Apply as PI
              </button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="rounded-xl border border-[#DED8CB] bg-[#FCFAF6] p-12 text-center text-[#6F7068]">
            <FlaskConical className="h-10 w-10 mx-auto text-[#6F7068]/40 mb-3" />
            <p className="text-base font-medium text-[#242522]">No active trials match your search criteria</p>
            <p className="text-xs text-[#6F7068] mt-1">Try modifying therapeutic area or keywords</p>
          </div>
        )}
      </div>

      {enrollTrial && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#242522]/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl overflow-hidden rounded-xl border border-[#DED8CB] bg-[#FCFAF6] shadow-2xl animate-in fade-in zoom-in-95 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-[#DED8CB] px-6 py-4">
              <div>
                <h3 className="text-lg font-serif font-semibold text-[#242522]">Enroll Patient</h3>
                <p className="text-xs text-[#6F7068]">Trial: {enrollTrial.title}</p>
              </div>
              <button onClick={() => setEnrollTrial(null)} className="rounded-lg p-1.5 text-[#6F7068] hover:bg-[#EEEAE0] hover:text-[#242522] transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="overflow-y-auto p-6">
              <div className="mb-5 rounded-lg border border-[#52685A]/20 bg-[#52685A]/10 p-3.5 text-xs text-[#52685A] leading-relaxed">
                <strong>Data Privacy Notice:</strong> The Pharma sponsor will NOT see the patient's identity (Name, Email) during the review process. They will only see the medical summary below to make an eligibility decision.
              </div>

              <form id="enrollForm" onSubmit={handleEnrollSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#242522] uppercase tracking-wider mb-1">Select Patient</label>
                  <select
                    required
                    className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] p-2 text-sm text-[#242522] focus:border-[#52685A] focus:ring-1 focus:ring-[#52685A]"
                    value={enrollForm.patientEmail}
                    onChange={e => handlePatientSelect(e.target.value)}
                  >
                    <option value="">Select a registered patient...</option>
                    {patients.map(p => (
                      <option key={p.email} value={p.email}>{p.name} ({p.email})</option>
                    ))}
                  </select>
                  {enrollForm.patientEmail && <p className="mt-1 text-xs text-[#52685A] font-medium">✓ Profile data pre-filled where available</p>}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#242522] uppercase tracking-wider mb-1">Patient Contact Number</label>
                  <input
                    required
                    type="tel"
                    placeholder="e.g. +91 98765 43210"
                    className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] p-2 text-sm text-[#242522] focus:border-[#52685A] focus:ring-1 focus:ring-[#52685A]"
                    value={enrollForm.patientPhone}
                    onChange={e => setEnrollForm({...enrollForm, patientPhone: e.target.value})}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#242522] uppercase tracking-wider mb-1">Age</label>
                    {/* Bug #9 fix: number input with min/max validation */}
                    <input
                      required
                      type="number"
                      min="1"
                      max="120"
                      placeholder="e.g. 45"
                      className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] p-2 text-sm text-[#242522] focus:border-[#52685A] focus:ring-1 focus:ring-[#52685A]"
                      value={enrollForm.age}
                      onChange={e => setEnrollForm({...enrollForm, age: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#242522] uppercase tracking-wider mb-1">Gender</label>
                    {/* Bug #9 fix: dropdown instead of free text */}
                    <select
                      required
                      className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] p-2 text-sm text-[#242522] focus:border-[#52685A] focus:ring-1 focus:ring-[#52685A]"
                      value={enrollForm.gender}
                      onChange={e => setEnrollForm({...enrollForm, gender: e.target.value})}
                    >
                      <option value="">Select...</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#242522] uppercase tracking-wider mb-1">Cancer Type</label>
                    {(() => {
                      const parsed = parseDiagnosisValue(enrollForm.cancerType);
                      return (
                        <>
                          <select
                            required
                            value={parsed.selectedOption}
                            onChange={(e) => {
                              const val = e.target.value;
                              setEnrollForm({
                                ...enrollForm,
                                cancerType: formatDiagnosisForStorage(val, parsed.customText),
                              });
                            }}
                            className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] p-2 text-sm text-[#242522] focus:border-[#52685A] focus:ring-1 focus:ring-[#52685A]"
                          >
                            <option value="">Select Cancer Type</option>
                            {parsed.isLegacy && (
                              <option value={parsed.selectedOption}>
                                {parsed.selectedOption} (Legacy)
                              </option>
                            )}
                            {CANCER_TYPES.map((item) => (
                              <option key={item} value={item}>{item}</option>
                            ))}
                          </select>
                          {parsed.isOther && (
                            <input
                              type="text"
                              value={parsed.customText}
                              onChange={(e) => {
                                setEnrollForm({
                                  ...enrollForm,
                                  cancerType: formatDiagnosisForStorage(OTHER_CANCER_LABEL, e.target.value),
                                });
                              }}
                              placeholder="Please specify cancer type (optional)..."
                              className="mt-2 w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] p-2 text-sm text-[#242522] focus:border-[#52685A] focus:ring-1 focus:ring-[#52685A]"
                            />
                          )}
                        </>
                      );
                    })()}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#242522] uppercase tracking-wider mb-1">Cancer Stage</label>
                    {/* Bug #9 fix: dropdown for stage */}
                    <select
                      required
                      className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] p-2 text-sm text-[#242522] focus:border-[#52685A] focus:ring-1 focus:ring-[#52685A]"
                      value={enrollForm.cancerStage}
                      onChange={e => setEnrollForm({...enrollForm, cancerStage: e.target.value})}
                    >
                      <option value="">Select...</option>
                      <option value="Stage I">Stage I</option>
                      <option value="Stage II">Stage II</option>
                      <option value="Stage III">Stage III</option>
                      <option value="Stage IV">Stage IV</option>
                      <option value="Unknown">Unknown</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#242522] uppercase tracking-wider mb-1">Relevant Biomarkers</label>
                  <input
                    type="text"
                    placeholder="e.g. EGFR mutation, ALK negative"
                    className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] p-2 text-sm text-[#242522] focus:border-[#52685A] focus:ring-1 focus:ring-[#52685A]"
                    value={enrollForm.biomarkers}
                    onChange={e => setEnrollForm({...enrollForm, biomarkers: e.target.value})}
                  />
                </div>
                
                <div>
                  <label className="block text-xs font-semibold text-[#242522] uppercase tracking-wider mb-1">Prior Treatment Lines</label>
                  <input
                    type="text"
                    placeholder="e.g. 1st line Chemo, PD-1 inhibitor"
                    className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] p-2 text-sm text-[#242522] focus:border-[#52685A] focus:ring-1 focus:ring-[#52685A]"
                    value={enrollForm.priorTreatments}
                    onChange={e => setEnrollForm({...enrollForm, priorTreatments: e.target.value})}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#242522] uppercase tracking-wider mb-1">ECOG Performance Status</label>
                  {/* Bug #9 fix: dropdown for ECOG */}
                  <select
                    required
                    className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] p-2 text-sm text-[#242522] focus:border-[#52685A] focus:ring-1 focus:ring-[#52685A]"
                    value={enrollForm.performanceStatus}
                    onChange={e => setEnrollForm({...enrollForm, performanceStatus: e.target.value})}
                  >
                    <option value="">Select...</option>
                    <option value="0">0 — Fully active, no restrictions</option>
                    <option value="1">1 — Light work only, ambulatory</option>
                    <option value="2">2 — Self-care, no work, up &gt;50% of time</option>
                    <option value="3">3 — Limited self-care, confined &gt;50% of time</option>
                    <option value="4">4 — Completely disabled</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#242522] uppercase tracking-wider mb-1">Clinical Summary / Rationale</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Briefly explain why this patient is a good candidate..."
                    className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] p-2 text-sm text-[#242522] focus:border-[#52685A] focus:ring-1 focus:ring-[#52685A]"
                    value={enrollForm.summary}
                    onChange={e => setEnrollForm({...enrollForm, summary: e.target.value})}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#242522] uppercase tracking-wider mb-1">Medical History Document (Optional)</label>
                  <input
                    type="file"
                    className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] p-2 text-xs text-[#242522] file:mr-3 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-[#EEEAE0] file:text-[#242522] hover:file:bg-[#DED8CB]"
                    onChange={e => setMedicalDocFile(e.target.files?.[0] || null)}
                  />
                  <p className="mt-1 text-[11px] text-[#6F7068]">Upload lab reports, scans, or other relevant history.</p>
                </div>
              </form>
            </div>
            
            <div className="border-t border-[#DED8CB] bg-[#EEEAE0]/40 px-6 py-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEnrollTrial(null)}
                className="rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-4 py-2 text-xs font-semibold text-[#6F7068] hover:bg-[#EEEAE0]"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="enrollForm"
                disabled={isSubmitting}
                className="rounded-lg bg-[#52685A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#43554A] transition-colors disabled:opacity-50"
              >
                {isSubmitting ? "Submitting..." : "Submit Application"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
