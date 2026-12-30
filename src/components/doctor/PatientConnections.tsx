import { Check, Link as LinkIcon, X, UserMinus } from "lucide-react";
import { useEffect, useState } from "react";
import { ConfirmDialog } from "../ui/ActionDialog";
import { fetchDoctorPatientConnections, updatePatientConnectionStatus } from "../../lib/supabaseApi";
import { useApp } from "../../context/AppContext";

export function PatientConnections() {
  const { user, showToast } = useApp();
  const [connections, setConnections] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingDisconnect, setPendingDisconnect] = useState<{ id: string; email: string } | null>(null);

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

  // Disconnect an approved connection by setting status to "Disconnected" (matches 0012 state machine)
  async function confirmDisconnect() {
    if (!pendingDisconnect) return;
    const { id } = pendingDisconnect;
    setPendingDisconnect(null);
    try {
      await updatePatientConnectionStatus(id, "Disconnected");
      showToast("Patient disconnected", "success");
      void loadConnections();
    } catch {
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
        <div className="flex items-center gap-3 border-b border-[#D7E3EC] pb-4 mb-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E99B12]/10 text-[#A86408]">
            <LinkIcon className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-serif font-semibold text-[#0B2E59]">Pending Requests ({pending.length})</h2>
            <p className="text-xs text-[#5B7083]">Patients who entered your doctor code to connect records</p>
          </div>
        </div>

        {pending.length === 0 ? (
          <div className="rounded-xl border border-[#D7E3EC] bg-white p-8 text-center">
            <p className="text-sm text-[#5B7083]">No pending patient connection requests.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {pending.map(req => (
              <div key={req.id} className="rounded-xl border border-[#E99B12]/30 bg-white p-5 shadow-sm">
                {/* Bug #5 fix: show name derived from email + email as subtitle */}
                <p className="font-serif font-semibold text-[#0B2E59]">{displayName(req.patientEmail)}</p>
                <p className="text-xs text-[#5B7083] mt-0.5">{req.patientEmail}</p>
                <p className="text-[11px] text-[#5B7083]/60 mt-1">Requested: {new Date(req.createdAt).toLocaleDateString()}</p>

                <div className="mt-4 flex gap-2.5">
                  <button
                    onClick={() => void handleStatus(req.id, "Approved")}
                    className="flex-1 inline-flex justify-center items-center gap-1.5 bg-[#00A7A0] text-white py-2 rounded-lg text-xs font-semibold hover:bg-[#008F8A] transition-colors"
                  >
                    <Check className="h-3.5 w-3.5" /> Accept
                  </button>
                  <button
                    onClick={() => void handleStatus(req.id, "Rejected")}
                    className="flex-1 inline-flex justify-center items-center gap-1.5 bg-[#F8FBFD] border border-[#D7E3EC] text-[#5B7083] py-2 rounded-lg text-xs font-semibold hover:bg-[#EEF7F8] transition-colors"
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
        <div className="flex items-center gap-3 border-b border-[#D7E3EC] pb-4 mb-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#00A7A0]/10 text-[#008F8A]">
            <Check className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-serif font-semibold text-[#0B2E59]">Active Connections ({approved.length})</h2>
            <p className="text-xs text-[#5B7083]">Authorized patient records linked to your clinical portal</p>
          </div>
        </div>

        {approved.length === 0 ? (
          <div className="rounded-xl border border-[#D7E3EC] bg-white p-8 text-center">
            <p className="text-sm text-[#5B7083]">No active patient connections.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {approved.map(req => {
              const isExpiringSoon = req.consentExpiresAt && new Date(req.consentExpiresAt).getTime() - new Date().getTime() < 7 * 24 * 60 * 60 * 1000;
              return (
                <div key={req.id} className="rounded-xl border border-[#D7E3EC] bg-white p-5 shadow-sm flex flex-col justify-between gap-3">
                  <div>
                    {/* Bug #5 fix: show readable name */}
                    <p className="font-serif font-semibold text-[#0B2E59]">{displayName(req.patientEmail)}</p>
                    <p className="text-xs text-[#5B7083] truncate mt-0.5">{req.patientEmail}</p>
                    <div className="mt-3 text-xs text-[#5B7083] space-y-1">
                      <p>Connected: {new Date(req.createdAt).toLocaleDateString()}</p>
                      <p className={isExpiringSoon ? "text-[#A86408] font-semibold" : "text-[#008F8A]"}>
                        Consent Expires: {req.consentExpiresAt ? new Date(req.consentExpiresAt).toLocaleDateString() : 'N/A'}
                      </p>
                    </div>
                  </div>
                  {/* Bug #6 fix: disconnect button */}
                  <button
                    type="button"
                    onClick={() => setPendingDisconnect({ id: req.id, email: req.patientEmail })}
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
      <ConfirmDialog
        open={Boolean(pendingDisconnect)}
        title="Disconnect patient?"
        description={`Disconnect from ${pendingDisconnect?.email ?? "this patient"}? This will revoke their active connection.`}
        confirmLabel="Disconnect"
        destructive
        onConfirm={() => void confirmDisconnect()}
        onCancel={() => setPendingDisconnect(null)}
      />
    </div>
  );
}
