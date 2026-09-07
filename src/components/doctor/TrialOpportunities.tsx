import { FlaskConical, Search, ArrowRight, UserPlus, X } from "lucide-react";
import { useEffect, useState } from "react";
import { fetchTrials, submitPIApplication, fetchDoctorPatients, applyPatientToTrial, uploadAnonymousDocument, fetchInvestigatorTrials } from "../../lib/supabaseApi";
import { useApp } from "../../context/AppContext";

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
      <div className="flex items-center gap-4 border-b border-slate-200 pb-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search active clinical trials..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="focus-ring w-full rounded-md border border-slate-300 pl-10 pr-4 py-2"
          />
        </div>
      </div>

      <div className="grid gap-6">
        {filtered.map((trial) => (
          <div key={trial.id} className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 hover:border-teal/50 transition">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <span className="rounded-full bg-teal/10 px-3 py-1 text-xs font-bold text-teal">
                  {trial.phase}
                </span>
                <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-800">
                  {trial.status}
                </span>
              </div>
              <h3 className="text-xl font-bold text-navy">{trial.title}</h3>
              <p className="mt-2 text-slate-600 line-clamp-2">{trial.description}</p>
              
              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500">
                <p><strong>Area:</strong> {trial.area}</p>
                <p><strong>Sponsor:</strong> {trial.sponsor}</p>
                <p><strong>PI:</strong> {trial.principalInvestigator}</p>
              </div>
            </div>
            
            <div className="shrink-0 flex flex-col gap-2">
              <button onClick={() => setEnrollTrial(trial)} className="focus-ring flex items-center justify-center gap-2 rounded bg-teal px-5 py-3 font-bold text-white hover:bg-emerald-600">
                Enroll Patient
                <UserPlus className="h-4 w-4" />
              </button>
              <button onClick={() => void handleApplyAsPI(trial.title)} className="focus-ring flex items-center justify-center gap-2 rounded border border-slate-300 bg-white px-5 py-2 font-bold text-navy hover:bg-slate-50">
                Apply as PI
              </button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="p-12 text-center text-slate-500 bg-white border border-slate-200 rounded-md">
            <FlaskConical className="h-12 w-12 mx-auto text-slate-300 mb-4" />
            <p>No active trials match your search criteria.</p>
          </div>
        )}
      </div>

      {enrollTrial && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl overflow-hidden rounded-xl bg-white shadow-2xl animate-in fade-in zoom-in-95 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h3 className="text-xl font-bold text-navy">Enroll Patient</h3>
                <p className="text-sm text-slate-500">Trial: {enrollTrial.title}</p>
              </div>
              <button onClick={() => setEnrollTrial(null)} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-navy">
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="overflow-y-auto p-6">
              <div className="mb-6 rounded-lg bg-teal/10 p-4 text-sm text-teal">
                <strong>Data Privacy Notice:</strong> The Pharma sponsor will NOT see the patient's identity (Name, Email) during the review process. They will only see the medical summary below to make an eligibility decision.
              </div>

              <form id="enrollForm" onSubmit={handleEnrollSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700">Select Patient</label>
                  <select required className="mt-1 w-full rounded border border-slate-300 p-2 focus-ring" value={enrollForm.patientEmail} onChange={e => handlePatientSelect(e.target.value)}>
                    <option value="">Select a registered patient...</option>
                    {patients.map(p => (
                      <option key={p.email} value={p.email}>{p.name} ({p.email})</option>
                    ))}
                  </select>
                  {enrollForm.patientEmail && <p className="mt-1 text-xs text-teal font-bold">✓ Profile data pre-filled where available</p>}
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700">Patient Contact Number</label>
                  <input required type="tel" placeholder="e.g. +1 234 567 8900" className="mt-1 w-full rounded border border-slate-300 p-2 focus-ring" value={enrollForm.patientPhone} onChange={e => setEnrollForm({...enrollForm, patientPhone: e.target.value})} />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700">Age</label>
                    {/* Bug #9 fix: number input with min/max validation */}
                    <input required type="number" min="1" max="120" placeholder="e.g. 45" className="mt-1 w-full rounded border border-slate-300 p-2 focus-ring" value={enrollForm.age} onChange={e => setEnrollForm({...enrollForm, age: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700">Gender</label>
                    {/* Bug #9 fix: dropdown instead of free text */}
                    <select required className="mt-1 w-full rounded border border-slate-300 p-2 focus-ring" value={enrollForm.gender} onChange={e => setEnrollForm({...enrollForm, gender: e.target.value})}>
                      <option value="">Select...</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700">Cancer Type</label>
                    <input required type="text" placeholder="e.g. Non-Small Cell Lung Cancer" className="mt-1 w-full rounded border border-slate-300 p-2 focus-ring" value={enrollForm.cancerType} onChange={e => setEnrollForm({...enrollForm, cancerType: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700">Cancer Stage</label>
                    {/* Bug #9 fix: dropdown for stage */}
                    <select required className="mt-1 w-full rounded border border-slate-300 p-2 focus-ring" value={enrollForm.cancerStage} onChange={e => setEnrollForm({...enrollForm, cancerStage: e.target.value})}>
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
                  <label className="block text-sm font-bold text-slate-700">Relevant Biomarkers</label>
                  <input type="text" placeholder="e.g. EGFR mutation, ALK negative" className="mt-1 w-full rounded border border-slate-300 p-2 focus-ring" value={enrollForm.biomarkers} onChange={e => setEnrollForm({...enrollForm, biomarkers: e.target.value})} />
                </div>
                
                <div>
                  <label className="block text-sm font-bold text-slate-700">Prior Treatment Lines</label>
                  <input type="text" placeholder="e.g. 1st line Chemo, PD-1 inhibitor" className="mt-1 w-full rounded border border-slate-300 p-2 focus-ring" value={enrollForm.priorTreatments} onChange={e => setEnrollForm({...enrollForm, priorTreatments: e.target.value})} />
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700">ECOG Performance Status</label>
                  {/* Bug #9 fix: dropdown for ECOG */}
                  <select required className="mt-1 w-full rounded border border-slate-300 p-2 focus-ring" value={enrollForm.performanceStatus} onChange={e => setEnrollForm({...enrollForm, performanceStatus: e.target.value})}>
                    <option value="">Select...</option>
                    <option value="0">0 — Fully active, no restrictions</option>
                    <option value="1">1 — Light work only, ambulatory</option>
                    <option value="2">2 — Self-care, no work, up &gt;50% of time</option>
                    <option value="3">3 — Limited self-care, confined &gt;50% of time</option>
                    <option value="4">4 — Completely disabled</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700">Clinical Summary / Rationale</label>
                  <textarea required rows={3} placeholder="Briefly explain why this patient is a good candidate..." className="mt-1 w-full rounded border border-slate-300 p-2 focus-ring" value={enrollForm.summary} onChange={e => setEnrollForm({...enrollForm, summary: e.target.value})} />
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700">Medical History Document (Optional)</label>
                  <input type="file" className="mt-1 w-full rounded border border-slate-300 p-2 focus-ring text-sm" onChange={e => setMedicalDocFile(e.target.files?.[0] || null)} />
                  <p className="mt-1 text-xs text-slate-500">Upload lab reports, scans, or other relevant history.</p>
                </div>
              </form>
            </div>
            
            <div className="border-t border-slate-100 bg-slate-50 px-6 py-4 flex justify-end gap-3">
              <button type="button" onClick={() => setEnrollTrial(null)} className="rounded-md border border-slate-300 px-4 py-2 font-bold text-navy hover:bg-slate-100">
                Cancel
              </button>
              <button type="submit" form="enrollForm" disabled={isSubmitting} className="rounded-md bg-teal px-6 py-2 font-bold text-white hover:bg-teal/90 disabled:opacity-50">
                {isSubmitting ? "Submitting..." : "Submit Application"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
