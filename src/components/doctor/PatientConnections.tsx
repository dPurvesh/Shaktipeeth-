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
        <div className="flex items-center gap-3 border-b border-[#DED8CB] pb-4 mb-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#B88648]/10 text-[#B88648]">
            <LinkIcon className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-serif font-semibold text-[#242522]">Pending Requests ({pending.length})</h2>
            <p className="text-xs text-[#6F7068]">Patients who entered your doctor code to connect records</p>
          </div>
        </div>

        {pending.length === 0 ? (
          <div className="rounded-xl border border-[#DED8CB] bg-[#FCFAF6] p-8 text-center">
            <p className="text-sm text-[#6F7068]">No pending patient connection requests.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {pending.map(req => (
              <div key={req.id} className="rounded-xl border border-[#B88648]/30 bg-[#FCFAF6] p-5 shadow-sm">
                {/* Bug #5 fix: show name derived from email + email as subtitle */}
                <p className="font-serif font-semibold text-[#242522]">{displayName(req.patientEmail)}</p>
                <p className="text-xs text-[#6F7068] mt-0.5">{req.patientEmail}</p>
                <p className="text-[11px] text-[#6F7068]/60 mt-1">Requested: {new Date(req.createdAt).toLocaleDateString()}</p>

                <div className="mt-4 flex gap-2.5">
                  <button
                    onClick={() => void handleStatus(req.id, "Approved")}
                    className="flex-1 inline-flex justify-center items-center gap-1.5 bg-[#52685A] text-white py-2 rounded-lg text-xs font-semibold hover:bg-[#43554A] transition-colors"
                  >
                    <Check className="h-3.5 w-3.5" /> Accept
                  </button>
                  <button
                    onClick={() => void handleStatus(req.id, "Rejected")}
                    className="flex-1 inline-flex justify-center items-center gap-1.5 bg-[#FAF8F5] border border-[#DED8CB] text-[#6F7068] py-2 rounded-lg text-xs font-semibold hover:bg-[#EEEAE0] transition-colors"
                  >
                    <X className="h-3.5 w-3.5" /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="flex items-center gap-3 border-b border-[#DED8CB] pb-4 mb-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#52685A]/10 text-[#52685A]">
            <Check className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-serif font-semibold text-[#242522]">Active Connections ({approved.length})</h2>
            <p className="text-xs text-[#6F7068]">Authorized patient records linked to your clinical portal</p>
          </div>
        </div>

        {approved.length === 0 ? (
          <div className="rounded-xl border border-[#DED8CB] bg-[#FCFAF6] p-8 text-center">
            <p className="text-sm text-[#6F7068]">No active patient connections.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {approved.map(req => {
              const isExpiringSoon = req.consentExpiresAt && new Date(req.consentExpiresAt).getTime() - new Date().getTime() < 7 * 24 * 60 * 60 * 1000;
              return (
                <div key={req.id} className="rounded-xl border border-[#DED8CB] bg-[#FCFAF6] p-5 shadow-sm flex flex-col justify-between gap-3">
                  <div>
                    {/* Bug #5 fix: show readable name */}
                    <p className="font-serif font-semibold text-[#242522]">{displayName(req.patientEmail)}</p>
                    <p className="text-xs text-[#6F7068] truncate mt-0.5">{req.patientEmail}</p>
                    <div className="mt-3 text-xs text-[#6F7068] space-y-1">
                      <p>Connected: {new Date(req.createdAt).toLocaleDateString()}</p>
                      <p className={isExpiringSoon ? "text-[#B88648] font-semibold" : "text-[#52685A]"}>
                        Consent Expires: {req.consentExpiresAt ? new Date(req.consentExpiresAt).toLocaleDateString() : 'N/A'}
                      </p>
                    </div>
                  </div>
                  {/* Bug #6 fix: disconnect button */}
                  <button
                    onClick={() => void handleDisconnect(req.id, req.patientEmail)}
                    className="mt-3 flex items-center justify-center gap-1.5 w-full rounded-lg border border-[#A64B44]/30 bg-[#A64B44]/5 py-1.5 text-xs font-semibold text-[#A64B44] hover:bg-[#A64B44]/10 transition-colors"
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
