import { useEffect, useState } from "react";
import { fetchApplicantSubmissions, updateApplicationStatus } from "../../lib/supabaseApi";
import { useApp } from "../../context/AppContext";
import type { TrialApplication } from "../../types";

export function DoctorApplications() {
  const { user, showToast } = useApp();
  const [applications, setApplications] = useState<TrialApplication[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    fetchApplicantSubmissions(user.email, user.role)
      .then(data => setApplications(data))
      .catch(() => showToast("Failed to fetch applications", "error"))
      .finally(() => setLoading(false));
  }, [user, showToast]);

  const handleWithdraw = async (id: string) => {
    if (!window.confirm("Are you sure you want to withdraw this application?")) return;
    try {
      await updateApplicationStatus(id, "Withdrawn");
      showToast("Application withdrawn.", "success");
      setApplications(current =>
        current.map(app => (app.id === id ? { ...app, status: "Withdrawn" } : app))
      );
    } catch (err) {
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
      <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold text-navy mb-4">My Trial Applications</h2>

        {applications.length === 0 ? (
          <div className="py-8 text-center text-slate-500">
            <p>You have not submitted any patient applications yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {applications.map(app => (
              <article key={app.id} className="relative rounded-md border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-bold uppercase tracking-wide text-teal">{app.patientName}</p>
                    <h4 className="font-bold text-navy text-lg">{app.trialTitle}</h4>
                    {/* Bug #4 fix: show formatted sponsor name, show email as subtitle */}
                    <p className="font-semibold text-slate-600">
                      Sponsor: {formatSponsor(app.pharmaEmail)}
                      {app.pharmaEmail && (
                        <span className="ml-2 text-xs font-normal text-slate-400">({app.pharmaEmail})</span>
                      )}
                    </p>
                    <p className="text-sm text-slate-500">Date: {new Date(app.createdAt).toLocaleDateString()}</p>

                    {app.rejectionReason && (
                      <div className="mt-3 bg-red-50 border-l-2 border-red-400 p-2.5 rounded-r text-sm text-red-700">
                        <span className="font-bold">Rejection Reason:</span> {app.rejectionReason}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-3 lg:w-48 lg:shrink-0 mt-4 lg:mt-0">
                    {/* Bug #3 fix: show Withdraw for both "Pending" and "Submitted" statuses */}
                    {(["Pending", "Submitted", "Pending Admin Approval", "Pending Pharma Acceptance"].includes(app.status)) && (
                      <button
                        onClick={() => handleWithdraw(app.id)}
                        className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
                      >
                        Withdraw
                      </button>
                    )}
                    <div className="mt-2 text-right">
                      <span className={`inline-block rounded-full px-3 py-1 text-sm font-bold ${
                        app.status === "Accepted" ? "bg-emerald-100 text-emerald-800" :
                        (["Rejected", "Rejected by Admin", "Rejected by Pharma"].includes(app.status)) ? "bg-red-100 text-red-800" :
                        app.status === "Withdrawn" ? "bg-slate-100 text-slate-600" :
                        "bg-amber-100 text-amber-800"
                      }`}>
                        {app.status}
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
