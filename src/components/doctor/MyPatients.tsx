import { Activity, Clock, Droplets, Edit, FileText, FlaskConical, Stethoscope, UserCheck, Users, X } from "lucide-react";
import { useEffect, useState } from "react";
import { fetchDoctorPatients, fetchPatientMedicalDocuments, fetchTrials, sendConsentRequest, updatePatientMedicalDetails } from "../../lib/supabaseApi";
import { calculateAge } from "../../utils/calculateAge";
import { getDocumentPreviewUrl } from "../../utils/documentPreview";
import { CANCER_TYPES, OTHER_CANCER_LABEL, parseDiagnosisValue, formatDiagnosisForStorage } from "../../constants/cancerTypes";
import { useApp } from "../../context/AppContext";

export function MyPatients() {
  const { user, showToast } = useApp();
  const [patients, setPatients] = useState<any[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<any | null>(null);
  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showTrialModal, setShowTrialModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [trials, setTrials] = useState<any[]>([]);
  
  // Edit form state
  const [editBloodGroup, setEditBloodGroup] = useState("");
  const [editDiagnosis, setEditDiagnosis] = useState("");
  const [editGender, setEditGender] = useState("");
  const [editDateOfBirth, setEditDateOfBirth] = useState("");
  const [editCancerStage, setEditCancerStage] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    fetchTrials().then(setTrials).catch(() => {});
  }, []);

  useEffect(() => {
    if (selectedPatient) {
      setEditBloodGroup(selectedPatient.bloodGroup || "");
      setEditDiagnosis(selectedPatient.diagnosis === "Not specified" ? "" : selectedPatient.diagnosis || "");
      setEditGender(selectedPatient.gender === "Not specified" ? "" : selectedPatient.gender || "");
      setEditDateOfBirth(selectedPatient.dateOfBirth || "");
      setEditCancerStage(selectedPatient.cancerStage === "Unknown" ? "" : selectedPatient.cancerStage || "");
    }
  }, [selectedPatient]);

  async function handleSendConsent(trial: any) {
    if (!user || !selectedPatient) return;
    try {
      await sendConsentRequest(selectedPatient.email, user.email, trial.id, trial.sponsor);
      showToast("Patient consent request sent. Submit the full enrollment from Trial Opportunities after consent is confirmed.", "success");
      setShowTrialModal(false);
    } catch (err) {
      showToast("Failed to send consent request", "error");
    }
  }

  async function handleSavePatientDetails(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPatient) return;
    setSavingEdit(true);
    try {
      await updatePatientMedicalDetails(selectedPatient.email, {
        bloodGroup: editBloodGroup,
        diagnosis: editDiagnosis,
        gender: editGender,
        dateOfBirth: editDateOfBirth,
        cancerStage: editCancerStage
      });
      
      const updated = {
        ...selectedPatient,
        // Bug #14 fix: explicitly update ALL edited fields so summary card re-renders
        bloodGroup: editBloodGroup || selectedPatient.bloodGroup,
        diagnosis: editDiagnosis || "Not specified",
        gender: editGender || "Not specified",
        dateOfBirth: editDateOfBirth || selectedPatient.dateOfBirth,
        cancerStage: editCancerStage || "Unknown"
      };
      
      setSelectedPatient(updated);
      setPatients(prev => prev.map(p => p.email === selectedPatient.email ? updated : p));
      showToast("Patient details updated successfully", "success");
      setShowEditModal(false);
    } catch (err) {
      showToast("Failed to update patient details", "error");
    } finally {
      setSavingEdit(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function loadPatients() {
      if (!user?.email) return;
      setLoading(true);
      try {
        const data = await fetchDoctorPatients(user.email);
        if (active) setPatients(data);
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadPatients();
    return () => { active = false; };
  }, [user]);

  useEffect(() => {
    let active = true;
    async function loadDocs() {
      if (!selectedPatient) return;
      try {
        const docs = await fetchPatientMedicalDocuments(selectedPatient.email);
        if (active) setDocuments(docs);
      } catch (err) {}
    }
    void loadDocs();
    return () => { active = false; };
  }, [selectedPatient]);

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Loading patients...</div>;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_2fr]">
      {/* Patient List */}
      <div className="flex flex-col rounded-xl border border-[#D7E3EC] bg-white shadow-sm h-[calc(100vh-12rem)]">
        <div className="flex items-center gap-3 border-b border-[#D7E3EC] p-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#00A7A0]/10 text-[#008F8A]">
            <Users className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-serif font-semibold text-[#0B2E59]">My Patients</h2>
            <p className="text-[11px] text-[#5B7083]">Active linked clinical records</p>
          </div>
        </div>
        <div className="flex-1 overflow-auto p-3 space-y-2.5">
          {patients.length === 0 ? (
            <p className="text-center text-[#5B7083] mt-6 text-sm">No patients assigned yet.</p>
          ) : (
            patients.map((patient) => (
              <button
                key={patient.id}
                onClick={() => setSelectedPatient(patient)}
                className={`w-full flex items-start gap-3 rounded-lg border p-3 text-left transition-all ${
                  selectedPatient?.id === patient.id
                    ? "border-[#008F8A] bg-[#00A7A0]/5 shadow-sm"
                    : "border-[#D7E3EC] bg-[#F8FBFD] hover:border-[#00A7A0]/30 hover:bg-[#EEF7F8]/50"
                }`}
              >
                <div className="mt-0.5 rounded-full bg-[#00A7A0]/10 p-1.5 text-[#008F8A]">
                  <UserCheck className="h-3.5 w-3.5" />
                </div>
                <div className="flex-1 overflow-hidden">
                  <p className="font-semibold text-sm text-[#0B2E59] truncate">{patient.name}</p>
                  <p className="text-xs text-[#5B7083] truncate">{patient.email}</p>
                  <p className="mt-1 text-xs text-[#5B7083] truncate flex items-center gap-1">
                    <Activity className="h-3 w-3 text-[#008F8A]" />
                    {patient.diagnosis || "No diagnosis listed"}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Patient Details */}
      <div className="flex flex-col rounded-xl border border-[#D7E3EC] bg-white shadow-sm h-[calc(100vh-12rem)] overflow-auto">
        {!selectedPatient ? (
          <div className="flex h-full flex-col items-center justify-center text-[#5B7083] p-8 text-center">
            <Stethoscope className="h-10 w-10 text-[#5B7083]/40 mb-3" />
            <p className="text-base font-medium text-[#0B2E59]">Select a Patient</p>
            <p className="text-xs text-[#5B7083] mt-1">Choose a record from the list to view medical profile and trial eligibility</p>
          </div>
        ) : (
          <div>
            <div className="border-b border-[#D7E3EC] bg-[#EEF7F8]/40 p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-serif font-semibold text-[#0B2E59]">{selectedPatient.name}</h2>
                  <p className="text-[#5B7083] text-xs mt-0.5">{selectedPatient.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowEditModal(true)}
                    className="rounded-lg border border-[#D7E3EC] bg-[#F8FBFD] px-3 py-1.5 text-xs font-semibold text-[#0B2E59] hover:bg-[#EEF7F8] flex items-center gap-1.5 transition-colors"
                  >
                    <Edit className="h-3.5 w-3.5 text-[#008F8A]" /> Edit Details
                  </button>
                  <button
                    onClick={() => setShowTrialModal(true)}
                    className="rounded-lg bg-[#00A7A0] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#008F8A] transition-colors"
                  >
                    Request Consent
                  </button>
                </div>
              </div>
              
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-lg bg-[#F8FBFD] p-3 border border-[#D7E3EC]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B7083]">Age / Gender</p>
                  <p className="mt-1 font-semibold text-sm text-[#0B2E59]">
                    {selectedPatient.dateOfBirth && !isNaN(Date.parse(selectedPatient.dateOfBirth))
                      ? `${calculateAge(selectedPatient.dateOfBirth)} Yrs`
                      : "Unknown"}{" "}
                    / {selectedPatient.gender || "Not specified"}
                  </p>
                </div>
                <div className="rounded-lg bg-[#F8FBFD] p-3 border border-[#D7E3EC]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B7083] flex items-center gap-1">
                    <Droplets className="h-3 w-3 text-[#A64B44]" /> Blood Group
                  </p>
                  <p className="mt-1 font-semibold text-sm text-[#0B2E59]">
                    {selectedPatient.bloodGroup ? (
                      <span className="inline-block px-2 py-0.5 bg-[#A64B44]/10 text-[#A64B44] border border-[#A64B44]/20 rounded font-semibold text-xs">{selectedPatient.bloodGroup}</span>
                    ) : (
                      "Not specified"
                    )}
                  </p>
                </div>
                <div className="rounded-lg bg-[#F8FBFD] p-3 border border-[#D7E3EC]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B7083]">Stage</p>
                  <p className="mt-1 font-semibold text-sm text-[#0B2E59]">{selectedPatient.cancerStage || "Unknown"}</p>
                </div>
                <div className="rounded-lg bg-[#F8FBFD] p-3 border border-[#D7E3EC]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B7083]">Registered</p>
                  <p className="mt-1 font-semibold text-xs text-[#0B2E59]">{selectedPatient.createdAt}</p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-6">
              <section>
                <h3 className="text-base font-serif font-semibold text-[#0B2E59] border-b border-[#D7E3EC] pb-2 mb-4">Medical Details</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-lg border border-[#D7E3EC] bg-[#F8FBFD] p-4">
                    <span className="block text-xs font-semibold uppercase tracking-wider text-[#5B7083]">Primary Diagnosis</span>
                    <p className="mt-1 text-sm font-semibold text-[#0B2E59]">{selectedPatient.diagnosis}</p>
                  </div>
                  <div className="rounded-lg border border-[#D7E3EC] bg-[#F8FBFD] p-4">
                    <span className="block text-xs font-semibold uppercase tracking-wider text-[#5B7083]">Date Diagnosed / DOB</span>
                    {/* Bug #13 fix: dateDiagnosed field may not exist; show dateOfBirth as reference or N/A */}
                    <p className="mt-1 text-sm text-[#0B2E59]">
                      {selectedPatient.dateDiagnosed
                        ? new Date(selectedPatient.dateDiagnosed).toLocaleDateString()
                        : selectedPatient.dateOfBirth
                        ? `DOB: ${new Date(selectedPatient.dateOfBirth).toLocaleDateString()}`
                        : "Not provided"}
                    </p>
                  </div>
                </div>
              </section>

              <section>
                <h3 className="text-base font-serif font-semibold text-[#0B2E59] border-b border-[#D7E3EC] pb-2 mb-4">Uploaded Documents</h3>
                {documents.length === 0 ? (
                  <p className="text-[#5B7083] text-xs">No medical documents uploaded yet.</p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {documents.map(doc => (
                      <div
                        key={doc.id}
                        className="flex flex-col gap-3 rounded-lg border border-[#D7E3EC] p-4 bg-[#F8FBFD]"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#00A7A0]/10 text-[#008F8A] shrink-0">
                            <FileText className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-xs text-[#0B2E59] truncate" title={doc.documentType}>{doc.documentType}</p>
                            <p className="text-[11px] text-[#5B7083]">Uploaded {doc.uploadedAt}</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (doc.documentUrl && (doc.documentUrl.startsWith("http") || doc.documentUrl.startsWith("blob:") || doc.documentUrl.startsWith("data:"))) {
                                window.open(getDocumentPreviewUrl(doc.documentUrl, doc.documentType), "_blank", "noopener,noreferrer");
                              } else {
                                showToast("Document URL not available. Please ask the patient to re-upload.", "error");
                              }
                            }}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white border border-[#D7E3EC] rounded-lg text-xs font-semibold text-[#0B2E59] hover:bg-[#EEF7F8] transition-colors"
                          >
                            View
                          </button>
                          <a
                            href={doc.documentUrl}
                            download={doc.documentType}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition-colors ${doc.documentUrl && (doc.documentUrl.startsWith("http") || doc.documentUrl.startsWith("blob:") || doc.documentUrl.startsWith("data:")) ? "bg-[#00A7A0] hover:bg-[#008F8A]" : "bg-[#D7E3EC] pointer-events-none"}`}
                          >
                            Download
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </div>

      {/* Edit Patient Details Modal */}
      {showEditModal && selectedPatient && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2E59]/50 p-4 backdrop-blur-sm"
          onKeyDown={(e) => { if (e.key === "Escape") setShowEditModal(false); }}
        >
          <div role="dialog" aria-modal="true" aria-labelledby="edit-patient-title" className="w-full max-w-md rounded-xl border border-[#D7E3EC] bg-white p-6 shadow-xl relative animate-in fade-in zoom-in-95">
            <button type="button" aria-label="Close modal" onClick={() => setShowEditModal(false)} className="absolute top-4 right-4 text-[#5B7083] hover:text-[#0B2E59] transition-colors">
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <h3 id="edit-patient-title" className="text-lg font-serif font-semibold text-[#0B2E59] mb-4">Edit Patient Details</h3>
            <form onSubmit={handleSavePatientDetails} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#0B2E59] uppercase tracking-wider mb-1">Blood Group</label>
                <select
                  value={editBloodGroup}
                  onChange={(e) => setEditBloodGroup(e.target.value)}
                  className="w-full rounded-lg border border-[#D7E3EC] bg-[#F8FBFD] p-2 text-sm text-[#0B2E59] focus:border-[#00A7A0] focus:ring-1 focus:ring-[#00A7A0]"
                >
                  <option value="">Select Blood Group</option>
                  {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((bg) => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B2E59] uppercase tracking-wider mb-1">Primary Diagnosis</label>
                {(() => {
                  const parsed = parseDiagnosisValue(editDiagnosis);
                  return (
                    <>
                      <select
                        value={parsed.selectedOption}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEditDiagnosis(formatDiagnosisForStorage(val, parsed.customText));
                        }}
                        className="w-full rounded-lg border border-[#D7E3EC] bg-[#F8FBFD] p-2 text-sm text-[#0B2E59] focus:border-[#00A7A0] focus:ring-1 focus:ring-[#00A7A0]"
                      >
                        <option value="">Select Diagnosis</option>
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
                            setEditDiagnosis(formatDiagnosisForStorage(OTHER_CANCER_LABEL, e.target.value));
                          }}
                          placeholder="Please specify cancer type..."
                          className="mt-2 w-full rounded-lg border border-[#D7E3EC] bg-[#F8FBFD] p-2 text-sm text-[#0B2E59] focus:border-[#00A7A0] focus:ring-1 focus:ring-[#00A7A0]"
                        />
                      )}
                    </>
                  );
                })()}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B2E59] uppercase tracking-wider mb-1">Gender</label>
                <select
                  value={editGender}
                  onChange={(e) => setEditGender(e.target.value)}
                  className="w-full rounded-lg border border-[#D7E3EC] bg-[#F8FBFD] p-2 text-sm text-[#0B2E59] focus:border-[#00A7A0] focus:ring-1 focus:ring-[#00A7A0]"
                >
                  <option value="">Select Gender</option>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Non-binary">Non-binary</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B2E59] uppercase tracking-wider mb-1">Date of Birth</label>
                <input
                  type="date"
                  value={editDateOfBirth}
                  onChange={(e) => setEditDateOfBirth(e.target.value)}
                  className="w-full rounded-lg border border-[#D7E3EC] bg-[#F8FBFD] p-2 text-sm text-[#0B2E59] focus:border-[#00A7A0] focus:ring-1 focus:ring-[#00A7A0]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B2E59] uppercase tracking-wider mb-1">Cancer / Disease Stage</label>
                <input
                  type="text"
                  value={editCancerStage}
                  onChange={(e) => setEditCancerStage(e.target.value)}
                  placeholder="e.g. Stage II, Stage III, Early Stage"
                  className="w-full rounded-lg border border-[#D7E3EC] bg-[#F8FBFD] p-2 text-sm text-[#0B2E59] focus:border-[#00A7A0] focus:ring-1 focus:ring-[#00A7A0]"
                />
              </div>

              <div className="mt-6 flex justify-end gap-3 pt-3 border-t border-[#D7E3EC]">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="rounded-lg border border-[#D7E3EC] bg-[#F8FBFD] px-4 py-2 text-xs font-semibold text-[#5B7083] hover:bg-[#EEF7F8]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-lg bg-[#00A7A0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#008F8A] transition-colors disabled:opacity-50"
                >
                  {savingEdit ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Trial Consent Modal */}
      {showTrialModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2E59]/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-xl border border-[#D7E3EC] bg-white p-6 shadow-xl">
            <h3 className="text-lg font-serif font-semibold text-[#0B2E59] mb-1">Request consent for {selectedPatient?.name}</h3>
            <p className="text-xs text-[#5B7083] mb-4">Patient will receive a notification in their portal to authorize trial screening</p>
            <div className="max-h-[60vh] overflow-auto space-y-3 pr-2">
              {trials.filter((t: any) => t.approvalStatus === "Approved" && (t.status === "Recruiting" || t.status === "Active")).map((trial: any) => (
                <div key={trial.id} className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 p-4 border border-[#D7E3EC] bg-[#F8FBFD] rounded-xl">
                  <div>
                    <h4 className="font-semibold text-sm text-[#0B2E59]">{trial.title}</h4>
                    <p className="text-xs text-[#5B7083] mt-0.5">{trial.sponsor} • {trial.area}</p>
                  </div>
                  <button
                    onClick={() => void handleSendConsent(trial)}
                    className="bg-[#00A7A0] text-white px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap hover:bg-[#008F8A] transition-colors"
                  >
                    Request Patient Consent
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setShowTrialModal(false)}
                className="rounded-lg border border-[#D7E3EC] bg-[#F8FBFD] px-4 py-2 text-xs font-semibold text-[#5B7083] hover:bg-[#EEF7F8]"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
