import { useEffect, useState } from "react";
import { ConfirmDialog } from "../ui/ActionDialog";
import { fetchApplicantSubmissions, updateApplicationStatus } from "../../lib/supabaseApi";
import { useApp } from "../../context/AppContext";
import type { TrialApplication } from "../../types";

export function DoctorApplications() {
  const { user, showToast } = useApp();
  const [applications, setApplications] = useState<TrialApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingWithdrawId, setPendingWithdrawId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    fetchApplicantSubmissions(user.email, user.role)
      .then(data => setApplications(data))
      .catch(() => showToast("Failed to fetch applications", "error"))
      .finally(() => setLoading(false));
  }, [user, showToast]);

  const confirmWithdraw = async () => {
    if (!pendingWithdrawId) return;
    const id = pendingWithdrawId;
    setPendingWithdrawId(null);
    try {
      await updateApplicationStatus(id, "Withdrawn");
      showToast("Application withdrawn.", "success");
      setApplications(current =>
        current.map(app => (app.id === id ? { ...app, status: "Withdrawn" } : app))
      );
    } catch {
      showToast("Failed to withdraw application", "error");
    }
  };

  // Bug #4 fix: helper to display sponsor name from email
  function formatSponsor(pharmaEmail: string | undefined) {
    if (!pharmaEmail) return "Unknown";
    // Try to extract a readable name from the email (before the @)
    const local = pharmaEmail.split("@")[0];
    return local.replace(/[._-]/g, " ").replace(/\b\w/g, c => c.toUpperCase());
  }

  if (loading) {
    return <div className="py-12 text-center text-slate-500">Loading applications...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#D7E3EC] bg-white p-6 shadow-sm">
        <h2 className="text-xl font-serif font-semibold text-[#0B2E59] mb-1">My Trial Applications</h2>
        <p className="text-xs text-[#5B7083] mb-6">Patient applications submitted to sponsor clinical trial pipelines</p>

        {applications.length === 0 ? (
          <div className="py-12 text-center text-[#5B7083]">
            <p>You have not submitted any patient applications yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {applications.map(app => (
              <article key={app.id} className="relative rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#008F8A]">{app.patientName}</p>
                    <h4 className="mt-1 font-serif font-semibold text-[#0B2E59] text-lg">{app.trialTitle}</h4>
                    {/* Bug #4 fix: show formatted sponsor name, show email as subtitle */}
                    <p className="mt-1 font-medium text-sm text-[#0B2E59]">
                      Sponsor: {formatSponsor(app.pharmaEmail)}
                      {app.pharmaEmail && (
                        <span className="ml-2 text-xs font-normal text-[#5B7083]">({app.pharmaEmail})</span>
                      )}
                    </p>
                    <p className="mt-1 text-xs text-[#5B7083]">Application Date: {new Date(app.createdAt).toLocaleDateString()}</p>

                    {app.rejectionReason && (
                      <div className="mt-3 bg-[#A64B44]/10 border-l-2 border-[#A64B44] p-3 rounded-r text-xs text-[#A64B44]">
                        <span className="font-semibold">Rejection Reason:</span> {app.rejectionReason}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-3 lg:w-48 lg:shrink-0 mt-2 lg:mt-0">
                    <div className="text-right">
                      <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold border ${
                        app.status === "Accepted" ? "bg-[#00A7A0]/10 text-[#008F8A] border-[#00A7A0]/30" :
                        (["Rejected", "Rejected by Admin", "Rejected by Pharma"].includes(app.status)) ? "bg-[#A64B44]/10 text-[#A64B44] border-[#A64B44]/20" :
                        app.status === "Withdrawn" ? "bg-[#EEF7F8] text-[#5B7083] border-[#D7E3EC]" :
                        "bg-[#E99B12]/10 text-[#A86408] border-[#E99B12]/30"
                      }`}>
                        {app.status}
                      </span>
                    </div>

                    {/* Bug #3 fix: show Withdraw for both "Pending" and "Submitted" statuses */}
                    {(["Pending", "Submitted", "Pending Admin Approval", "Pending Pharma Acceptance"].includes(app.status)) && (
                      <button
                        type="button"
                        onClick={() => setPendingWithdrawId(app.id)}
                        className="rounded-lg border border-[#D7E3EC] bg-white px-3 py-1.5 text-xs font-medium text-[#0B2E59] hover:bg-[#EEF7F8] transition-colors"
                      >
                        Withdraw Application
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
      <ConfirmDialog
        open={Boolean(pendingWithdrawId)}
        title="Withdraw application?"
        description="This will withdraw the patient's trial application from review."
        confirmLabel="Withdraw"
        destructive
        onConfirm={() => void confirmWithdraw()}
        onCancel={() => setPendingWithdrawId(null)}
      />
    </div>
  );
}
