import { Activity, Clock, Droplets, Edit, FileText, FlaskConical, Stethoscope, UserCheck, Users, X } from "lucide-react";
import { useEffect, useState } from "react";
import { fetchDoctorPatients, fetchPatientMedicalDocuments, fetchTrials, sendConsentRequest, updatePatientMedicalDetails } from "../../lib/supabaseApi";
import { calculateAge } from "../../utils/calculateAge";
import { getDocumentPreviewUrl } from "../../utils/documentPreview";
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
      <div className="contrast-panel flex flex-col rounded-md border border-slate-200 bg-white shadow-sm h-[calc(100vh-12rem)]">
        <div className="flex items-center gap-3 border-b border-slate-200 p-4">
          <Users className="h-5 w-5 text-teal" />
          <h2 className="text-lg font-bold text-navy">My Patients</h2>
        </div>
        <div className="flex-1 overflow-auto p-4 space-y-3">
          {patients.length === 0 ? (
            <p className="text-center text-slate-500 mt-4">No patients assigned yet.</p>
          ) : (
            patients.map((patient) => (
              <button
                key={patient.id}
                onClick={() => setSelectedPatient(patient)}
                className={`focus-ring w-full flex items-start gap-3 rounded-md border p-3 text-left transition-colors ${
                  selectedPatient?.id === patient.id
                    ? "border-teal bg-teal/5"
                    : "border-slate-200 bg-white hover:border-teal/50 hover:bg-mist"
                }`}
              >
                <div className="mt-1 rounded-full bg-teal/10 p-2 text-teal">
                  <UserCheck className="h-4 w-4" />
                </div>
                <div className="flex-1 overflow-hidden">
                  <p className="font-bold text-navy truncate">{patient.name}</p>
                  <p className="text-xs text-slate-600 truncate">{patient.email}</p>
                  <p className="mt-1 text-xs font-medium text-slate-700 truncate flex items-center gap-1">
                    <Activity className="h-3 w-3 text-teal" />
                    {patient.diagnosis || "No diagnosis listed"}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Patient Details */}
      <div className="contrast-panel flex flex-col rounded-md border border-slate-200 bg-white shadow-sm h-[calc(100vh-12rem)] overflow-auto">
        {!selectedPatient ? (
          <div className="flex h-full flex-col items-center justify-center text-slate-500">
            <Stethoscope className="h-12 w-12 text-slate-300 mb-4" />
            <p>Select a patient from the list to view their medical profile</p>
          </div>
        ) : (
          <div>
            <div className="border-b border-slate-200 bg-mist p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-navy">{selectedPatient.name}</h2>
                  <p className="text-slate-600 font-medium text-sm mt-1">{selectedPatient.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => setShowEditModal(true)} className="focus-ring rounded border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-navy hover:bg-slate-50 flex items-center gap-1.5 shadow-sm">
                    <Edit className="h-4 w-4 text-teal" /> Edit Details
                  </button>
                  <button onClick={() => setShowTrialModal(true)} className="focus-ring rounded bg-teal px-4 py-2 text-sm font-bold text-white hover:bg-navy shadow-sm">
                    Request Consent
                  </button>
                </div>
              </div>
              
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded bg-white p-3 border border-slate-200">
                  <p className="text-xs font-bold uppercase text-slate-500">Age / Gender</p>
                  <p className="font-bold text-navy">
                    {selectedPatient.dateOfBirth && !isNaN(Date.parse(selectedPatient.dateOfBirth))
                      ? `${calculateAge(selectedPatient.dateOfBirth)} Yrs`
                      : "Unknown"}{" "}
                    / {selectedPatient.gender || "Not specified"}
                  </p>
                </div>
                <div className="rounded bg-white p-3 border border-slate-200">
                  <p className="text-xs font-bold uppercase text-slate-500 flex items-center gap-1">
                    <Droplets className="h-3 w-3 text-rose-500" /> Blood Group
                  </p>
                  <p className="font-bold text-navy">
                    {selectedPatient.bloodGroup ? (
                      <span className="inline-block px-2 py-0.5 bg-rose-100 text-rose-800 rounded font-bold text-xs">{selectedPatient.bloodGroup}</span>
                    ) : (
                      "Not specified"
                    )}
                  </p>
                </div>
                <div className="rounded bg-white p-3 border border-slate-200">
                  <p className="text-xs font-bold uppercase text-slate-500">Stage</p>
                  <p className="font-bold text-navy">{selectedPatient.cancerStage || "Unknown"}</p>
                </div>
                <div className="rounded bg-white p-3 border border-slate-200">
                  <p className="text-xs font-bold uppercase text-slate-500">Registered</p>
                  <p className="font-bold text-navy">{selectedPatient.createdAt}</p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-8">
              <section>
                <h3 className="text-lg font-bold text-navy border-b border-slate-200 pb-2 mb-4">Medical Details</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <span className="block text-sm font-bold text-slate-500">Primary Diagnosis</span>
                    <p className="text-navy font-semibold">{selectedPatient.diagnosis}</p>
                  </div>
                  <div>
                    <span className="block text-sm font-bold text-slate-500">Date Diagnosed</span>
                    {/* Bug #13 fix: dateDiagnosed field may not exist; show dateOfBirth as reference or N/A */}
                    <p className="text-navy">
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
                <h3 className="text-lg font-bold text-navy border-b border-slate-200 pb-2 mb-4">Uploaded Documents</h3>
                {documents.length === 0 ? (
                  <p className="text-slate-500 text-sm">No medical documents uploaded yet.</p>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {documents.map(doc => (
                      <div
                        key={doc.id}
                        className="flex flex-col gap-3 rounded border border-slate-200 p-3 bg-slate-50"
                      >
                        <div className="flex items-center gap-3">
                          <FileText className="h-8 w-8 text-teal shrink-0" />
                          <div className="min-w-0">
                            <p className="font-bold text-navy text-sm truncate" title={doc.documentType}>{doc.documentType}</p>
                            <p className="text-xs text-slate-500">Uploaded {doc.uploadedAt}</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (doc.documentUrl && (doc.documentUrl.startsWith("http") || doc.documentUrl.startsWith("blob:"))) {
                                window.open(getDocumentPreviewUrl(doc.documentUrl, doc.documentType), "_blank", "noopener,noreferrer");
                              } else {
                                alert("Document URL not available. Please ask the patient to re-upload.");
                              }
                            }}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 rounded text-sm font-bold text-navy hover:border-teal hover:text-teal transition"
                          >
                            View
                          </button>
                          <a
                            href={doc.documentUrl}
                            download={doc.documentType}
                            target="_blank"
                            rel="noreferrer"
                            className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded text-sm font-bold text-white transition ${doc.documentUrl && doc.documentUrl.startsWith("http") ? "bg-teal hover:bg-navy" : "bg-slate-300 pointer-events-none"}`}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4">
          <div className="w-full max-w-md rounded-md bg-white p-6 shadow-xl relative animate-in fade-in zoom-in-95">
            <button onClick={() => setShowEditModal(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600">
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-xl font-bold text-navy mb-4">Edit Patient Details</h3>
            <form onSubmit={handleSavePatientDetails} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Blood Group</label>
                <select
                  value={editBloodGroup}
                  onChange={(e) => setEditBloodGroup(e.target.value)}
                  className="w-full rounded border border-slate-300 p-2 text-navy font-bold focus:border-teal focus:outline-none"
                >
                  <option value="">Select Blood Group</option>
                  {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((bg) => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Primary Diagnosis</label>
                <input
                  type="text"
                  value={editDiagnosis}
                  onChange={(e) => setEditDiagnosis(e.target.value)}
                  placeholder="e.g. Breast Cancer, Leukemia"
                  className="w-full rounded border border-slate-300 p-2 text-navy focus:border-teal focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Gender</label>
                <select
                  value={editGender}
                  onChange={(e) => setEditGender(e.target.value)}
                  className="w-full rounded border border-slate-300 p-2 text-navy focus:border-teal focus:outline-none"
                >
                  <option value="">Select Gender</option>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Non-binary">Non-binary</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Date of Birth</label>
                <input
                  type="date"
                  value={editDateOfBirth}
                  onChange={(e) => setEditDateOfBirth(e.target.value)}
                  className="w-full rounded border border-slate-300 p-2 text-navy focus:border-teal focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Cancer / Disease Stage</label>
                <input
                  type="text"
                  value={editCancerStage}
                  onChange={(e) => setEditCancerStage(e.target.value)}
                  placeholder="e.g. Stage II, Stage III, Early Stage"
                  className="w-full rounded border border-slate-300 p-2 text-navy focus:border-teal focus:outline-none"
                />
              </div>

              <div className="mt-6 flex justify-end gap-3 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded text-sm hover:bg-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-4 py-2 bg-teal text-white font-bold rounded text-sm hover:bg-navy transition-colors disabled:opacity-50"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4">
          <div className="w-full max-w-2xl rounded-md bg-white p-6 shadow-xl">
            <h3 className="text-xl font-bold text-navy mb-4">Request consent for {selectedPatient?.name}</h3>
            <div className="max-h-[60vh] overflow-auto space-y-3 pr-2">
              {trials.filter((t: any) => t.approvalStatus === "Approved" && (t.status === "Recruiting" || t.status === "Active")).map((trial: any) => (
                <div key={trial.id} className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 p-4 border border-slate-200 rounded-md">
                  <div>
                    <h4 className="font-bold text-navy">{trial.title}</h4>
                    <p className="text-sm text-slate-600">{trial.sponsor} • {trial.area}</p>
                  </div>
                  <button onClick={() => void handleSendConsent(trial)} className="bg-teal text-white px-4 py-2 rounded text-sm font-bold whitespace-nowrap hover:bg-navy">
                    Request Patient Consent
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-6 flex justify-end">
              <button onClick={() => setShowTrialModal(false)} className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded hover:bg-slate-200">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
