import { Check, Link as LinkIcon, X, UserMinus } from "lucide-react";
import { useEffect, useState } from "react";
import { fetchDoctorPatientConnections, updatePatientConnectionStatus } from "../../lib/supabaseApi";
import { useApp } from "../../context/AppContext";

export function PatientConnections() {
  const { user, showToast } = useApp();
  const [connections, setConnections] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadConnections() {
    if (!user) return;
    setLoading(true);
    try {
      const data = await fetchDoctorPatientConnections(user.email);
      setConnections(data);
    } catch (err) {}
    setLoading(false);
  }

  useEffect(() => {
    void loadConnections();
  }, [user]);

  async function handleStatus(id: string, status: "Approved" | "Rejected") {
    try {
      await updatePatientConnectionStatus(id, status);
      showToast(`Connection ${status.toLowerCase()}`, "success");
      void loadConnections();
    } catch (err) {
      showToast("Failed to update connection", "error");
    }
  }

  // Bug #6 fix: disconnect an approved connection by setting status to "Rejected"
  async function handleDisconnect(id: string, patientEmail: string) {
    if (!window.confirm(`Disconnect from ${patientEmail}? This will revoke their connection.`)) return;
    try {
      await updatePatientConnectionStatus(id, "Rejected");
      showToast("Patient disconnected", "success");
      void loadConnections();
    } catch (err) {
      showToast("Failed to disconnect patient", "error");
    }
  }

  // Bug #5 fix: derive a display name from email
  function displayName(email: string) {
    const local = email.split("@")[0];
    return local.replace(/[._-]/g, " ").replace(/\b\w/g, c => c.toUpperCase());
  }

  const pending = connections.filter(c => c.status === "Pending");
  const approved = connections.filter(c => c.status === "Approved");

  if (loading) return <div className="p-8 text-center">Loading connections...</div>;

  return (
    <div className="space-y-8">
      <section>
        <div className="flex items-center gap-3 border-b border-slate-200 pb-4 mb-4">
          <LinkIcon className="h-6 w-6 text-orange-500" />
          <h2 className="text-xl font-bold text-navy">Pending Requests ({pending.length})</h2>
        </div>

        {pending.length === 0 ? (
          <p className="text-slate-500 bg-white p-6 border border-slate-200 rounded-md text-center">No pending patient connection requests.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {pending.map(req => (
              <div key={req.id} className="contrast-panel bg-white p-4 border border-orange-200 rounded-md shadow-sm">
                {/* Bug #5 fix: show name derived from email + email as subtitle */}
                <p className="font-bold text-navy">{displayName(req.patientEmail)}</p>
                <p className="text-sm text-slate-500">{req.patientEmail}</p>
                <p className="text-xs text-slate-400 mt-1">Requested: {new Date(req.createdAt).toLocaleDateString()}</p>

                <div className="mt-4 flex gap-3">
                  <button onClick={() => void handleStatus(req.id, "Approved")} className="flex-1 flex justify-center items-center gap-2 bg-teal text-white py-2 rounded text-sm font-bold hover:bg-teal/90">
                    <Check className="h-4 w-4" /> Accept
                  </button>
                  <button onClick={() => void handleStatus(req.id, "Rejected")} className="flex-1 flex justify-center items-center gap-2 bg-white border border-slate-300 text-slate-700 py-2 rounded text-sm font-bold hover:bg-slate-50">
                    <X className="h-4 w-4" /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="flex items-center gap-3 border-b border-slate-200 pb-4 mb-4">
          <Check className="h-6 w-6 text-teal" />
          <h2 className="text-xl font-bold text-navy">Active Connections ({approved.length})</h2>
        </div>

        {approved.length === 0 ? (
          <p className="text-slate-500 bg-white p-6 border border-slate-200 rounded-md text-center">No active patient connections.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-3">
            {approved.map(req => {
              const isExpiringSoon = req.consentExpiresAt && new Date(req.consentExpiresAt).getTime() - new Date().getTime() < 7 * 24 * 60 * 60 * 1000;
              return (
                <div key={req.id} className="contrast-panel bg-white p-4 border border-slate-200 rounded-md shadow-sm flex flex-col gap-3">
                  <div>
                    {/* Bug #5 fix: show readable name */}
                    <p className="font-bold text-navy">{displayName(req.patientEmail)}</p>
                    <p className="text-xs text-slate-500 truncate">{req.patientEmail}</p>
                    <div className="mt-2 text-xs text-slate-600 space-y-1">
                      <p>Connected: {new Date(req.createdAt).toLocaleDateString()}</p>
                      <p className={isExpiringSoon ? "text-orange-600 font-bold" : "text-teal"}>
                        Consent Expires: {req.consentExpiresAt ? new Date(req.consentExpiresAt).toLocaleDateString() : 'N/A'}
                      </p>
                    </div>
                  </div>
                  {/* Bug #6 fix: disconnect button */}
                  <button
                    onClick={() => void handleDisconnect(req.id, req.patientEmail)}
                    className="mt-auto flex items-center justify-center gap-1.5 w-full rounded border border-red-200 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 transition"
                  >
                    <UserMinus className="h-3.5 w-3.5" /> Disconnect
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
