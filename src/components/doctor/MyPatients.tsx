import { Activity, Clock, Droplets, FileText, FlaskConical, Stethoscope, UserCheck, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { fetchDoctorPatients, fetchPatientMedicalDocuments, fetchTrials, sendConsentRequest } from "../../lib/supabaseApi";
import { calculateAge } from "../../utils/calculateAge";
import { useApp } from "../../context/AppContext";

export function MyPatients() {
  const { user, showToast } = useApp();
  const [patients, setPatients] = useState<any[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<any | null>(null);
  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showTrialModal, setShowTrialModal] = useState(false);
  const [trials, setTrials] = useState<any[]>([]);

  useEffect(() => {
    fetchTrials().then(setTrials).catch(() => {});
  }, []);

  async function handleSendConsent(trial: any) {
    if (!user || !selectedPatient) return;
    try {
      await sendConsentRequest(selectedPatient.email, user.email, trial.id, trial.sponsor);
      showToast("Consent request sent to patient", "success");
      setShowTrialModal(false);
    } catch (err) {
      showToast("Failed to send consent request", "error");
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
                  <p className="text-xs text-slate-600 truncate">ID: {patient.id.split("-")[0]}</p>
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
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-navy">{selectedPatient.name}</h2>
                  <p className="text-slate-600 font-medium mt-1">ID: {selectedPatient.id}</p>
                </div>
                <button onClick={() => setShowTrialModal(true)} className="focus-ring rounded bg-teal px-4 py-2 font-bold text-white hover:bg-navy">
                  Apply for Trial
                </button>
              </div>
              
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded bg-white p-3 border border-slate-200">
                  <p className="text-xs font-bold uppercase text-slate-500">Age / Gender</p>
                  <p className="font-bold text-navy">{selectedPatient.dateOfBirth ? calculateAge(selectedPatient.dateOfBirth) : "Unknown"} / {selectedPatient.gender}</p>
                </div>
                <div className="rounded bg-white p-3 border border-slate-200">
                  <p className="text-xs font-bold uppercase text-slate-500 flex items-center gap-1">
                    <Droplets className="h-3 w-3" /> Blood
                  </p>
                  <p className="font-bold text-navy">{selectedPatient.bloodGroup || "Unknown"}</p>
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
                <h3 className="text-lg font-bold text-navy border-b border-slate-200 pb-2 mb-4">Cancer Details</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <span className="block text-sm font-bold text-slate-500">Primary Diagnosis</span>
                    <p className="text-navy">{selectedPatient.diagnosis}</p>
                  </div>
                  <div>
                    <span className="block text-sm font-bold text-slate-500">Date Diagnosed</span>
                    <p className="text-navy">{selectedPatient.dateDiagnosed || "Not provided"}</p>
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
                      <div key={doc.id} className="flex items-center gap-3 rounded border border-slate-200 p-3 hover:bg-slate-50 transition cursor-pointer">
                        <FileText className="h-8 w-8 text-teal" />
                        <div>
                          <p className="font-bold text-navy">{doc.documentType}</p>
                          <p className="text-xs text-slate-500">Uploaded {doc.uploadedAt}</p>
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
      {showTrialModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4">
          <div className="w-full max-w-2xl rounded-md bg-white p-6 shadow-xl">
            <h3 className="text-xl font-bold text-navy mb-4">Select Trial for {selectedPatient?.name}</h3>
            <div className="max-h-[60vh] overflow-auto space-y-3 pr-2">
              {trials.filter((t: any) => t.status === "Recruiting").map((trial: any) => (
                <div key={trial.id} className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 p-4 border border-slate-200 rounded-md">
                  <div>
                    <h4 className="font-bold text-navy">{trial.title}</h4>
                    <p className="text-sm text-slate-600">{trial.sponsor} • {trial.area}</p>
                  </div>
                  <button onClick={() => void handleSendConsent(trial)} className="bg-teal text-white px-4 py-2 rounded text-sm font-bold whitespace-nowrap hover:bg-navy">
                    Send Consent Request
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
