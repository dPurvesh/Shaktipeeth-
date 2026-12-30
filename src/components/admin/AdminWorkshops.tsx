import {
  BellRing,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  Lock,
  MapPin,
  Plus,
  Send,
  ShieldAlert,
  Trash2,
  Users,
  Video,
  X,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  exportAttendeesCsv,
  formatAudienceLabel,
  formatWorkshopDateTime,
} from "../../constants/workshops";
import { useApp } from "../../context/AppContext";
import {
  adminDecideAttendeeListAccess,
  adminReviewWorkshop,
  adminSendWorkshopReminder,
  deleteWorkshop,
  fetchAllWorkshopsForAdmin,
  fetchWorkshopAttendees,
  type WorkshopAttendee,
  type WorkshopRecord,
} from "../../lib/supabaseApi";
import { ConfirmDialog, PromptDialog } from "../ui/ActionDialog";
import { WorkshopProposalForm } from "../workshops/WorkshopProposalForm";

interface AdminWorkshopsProps {
  onCountsChange?: (pendingCount: number) => void;
}

export function AdminWorkshops({ onCountsChange }: AdminWorkshopsProps) {
  const { showToast } = useApp();
  const [workshops, setWorkshops] = useState<WorkshopRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<WorkshopRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WorkshopRecord | null>(null);
  const [reminderTarget, setReminderTarget] = useState<WorkshopRecord | null>(null);
  const [reminderMessage, setReminderMessage] = useState("");
  const [includeMeetingLink, setIncludeMeetingLink] = useState(false);
  const [sendingReminder, setSendingReminder] = useState(false);
  const [expandedAttendees, setExpandedAttendees] = useState<Record<string, WorkshopAttendee[]>>({});
  const [loadingAttendeesId, setLoadingAttendeesId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadWorkshops = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await fetchAllWorkshopsForAdmin();
      setWorkshops(rows);
      const pendingProposals = rows.filter((w) => w.status === "pending").length;
      const pendingListRequests = rows.filter((w) => w.attendee_list_access === "requested").length;
      onCountsChange?.(pendingProposals + pendingListRequests);
    } catch (err) {
      console.error(err);
      showToast("Could not load workshops.", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast, onCountsChange]);

  useEffect(() => {
    void loadWorkshops();
  }, [loadWorkshops]);

  const handleReview = async (
    workshop: WorkshopRecord,
    decision: "approve" | "reject" | "complete",
    reason?: string,
  ) => {
    setBusyId(workshop.id);
    try {
      const notified = await adminReviewWorkshop(workshop.id, decision, reason);
      if (decision === "approve") {
        showToast(
          `Approved & published! Notified ${notified} eligible member${notified === 1 ? "" : "s"}.`,
          "success",
        );
      } else if (decision === "reject") {
        showToast("Proposal marked as needing revision and host notified.", "info");
      } else {
        showToast("Workshop marked as completed.", "success");
      }
      await loadWorkshops();
    } catch (err: any) {
      showToast(err?.message || "Action failed.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleListDecision = async (workshop: WorkshopRecord, grant: boolean) => {
    setBusyId(workshop.id);
    try {
      await adminDecideAttendeeListAccess(workshop.id, grant);
      showToast(
        grant
          ? "Attendee list access granted to host doctor."
          : "Attendee list request declined.",
        grant ? "success" : "info",
      );
      await loadWorkshops();
    } catch (err: any) {
      showToast(err?.message || "Could not update list access.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const toggleAttendees = async (workshop: WorkshopRecord) => {
    if (expandedAttendees[workshop.id]) {
      setExpandedAttendees((prev) => {
        const next = { ...prev };
        delete next[workshop.id];
        return next;
      });
      return;
    }
    setLoadingAttendeesId(workshop.id);
    try {
      const list = await fetchWorkshopAttendees(workshop.id);
      setExpandedAttendees((prev) => ({ ...prev, [workshop.id]: list }));
    } catch (err: any) {
      showToast(err?.message || "Could not load attendees.", "error");
    } finally {
      setLoadingAttendeesId(null);
    }
  };

  const pendingProposals = workshops.filter((w) => w.status === "pending");
  const listRequests = workshops.filter((w) => w.attendee_list_access === "requested");
  const liveWorkshops = workshops.filter((w) => w.status === "published");
  const archivedWorkshops = workshops.filter((w) => w.status === "completed" || w.status === "rejected");

  const renderAttendeeTable = (w: WorkshopRecord) => {
    const list = expandedAttendees[w.id];
    if (!list) return null;
    return (
      <div className="mt-4 border-t border-[#D7E3EC] pt-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#0B2E59]">
            Registered Attendees ({list.length})
          </p>
          {list.length > 0 && (
            <button
              type="button"
              onClick={() => exportAttendeesCsv(w.title, list)}
              className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-[#D7E3EC] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B2E59] hover:bg-[#EEF4F8]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </button>
          )}
        </div>
        {list.length === 0 ? (
          <p className="rounded-xl bg-[#F5F9FC] p-4 text-xs text-[#5B7083]">
            No registrations yet for this workshop.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[#D7E3EC]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5F9FC] text-[11px] uppercase tracking-wider text-[#5B7083]">
                <tr>
                  <th className="px-4 py-2.5">Name</th>
                  <th className="px-4 py-2.5">Email</th>
                  <th className="px-4 py-2.5">Role</th>
                  <th className="px-4 py-2.5">Organization</th>
                  <th className="px-4 py-2.5">Registered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF4F8]">
                {list.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2.5 font-semibold text-[#0B2E59]">{p.name}</td>
                    <td className="px-4 py-2.5 text-[#42576A]">{p.email}</td>
                    <td className="px-4 py-2.5">
                      <span className="rounded-full bg-[#E4F8F6] px-2 py-0.5 text-[10px] font-bold text-[#006B6E]">
                        {p.participant_role || "Member"}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-[#42576A]">{p.organization || "—"}</td>
                    <td className="px-4 py-2.5 text-[#5B7083]">
                      {p.created_at ? new Date(p.created_at).toLocaleDateString("en-IN") : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="container-page space-y-8 py-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D7E3EC] bg-white p-6 shadow-sm">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#008F8A]">Workshop Management</p>
          <h2 className="mt-1 text-2xl font-bold text-[#0B2E59]">Workshops &amp; Educational Sessions</h2>
          <p className="mt-1 text-sm text-[#5B7083]">
            Approve hospital workshop proposals, auto-notify eligible members (Doctors, Patients, Advocates), track participant counts, and manage attendee list access.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          className="focus-ring inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#00A7A0] px-4 py-2.5 text-xs font-bold text-white shadow-subtle transition-colors hover:bg-[#008F8A]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{showCreateForm ? "Close Form" : "Create Workshop"}</span>
        </button>
      </div>

      {showCreateForm && (
        <div className="rounded-2xl border border-[#D7E3EC] bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-base font-bold text-[#0B2E59]">Publish a Consortium Workshop</h3>
          <WorkshopProposalForm
            defaultHospital="Shaktipeeth Consortium"
            defaultSpeaker="Shaktipeeth Clinical Research Team"
            asAdmin
            onSuccess={(created) => {
              const count = created.notifiedCount ?? 0;
              showToast(
                `Workshop published to News & Events! Notified ${count} eligible member${count === 1 ? "" : "s"}.`,
                "success",
              );
              setShowCreateForm(false);
              void loadWorkshops();
            }}
            onError={(msg) => showToast(msg, "error")}
            onCancel={() => setShowCreateForm(false)}
          />
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-[#D7E3EC] bg-white p-8 text-center text-sm text-[#5B7083]">
          Loading workshops...
        </div>
      ) : (
        <>
          {/* Attendee list access requests */}
          {listRequests.length > 0 && (
            <section className="space-y-3">
              <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-amber-800">
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                Attendee List Access Requests ({listRequests.length})
              </h3>
              <div className="space-y-3">
                {listRequests.map((w) => (
                  <div
                    key={`req-${w.id}`}
                    className="flex flex-col gap-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-5 lg:flex-row lg:items-center lg:justify-between"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-[#0B2E59]">{w.title}</p>
                      <p className="text-xs text-[#42576A]">
                        Requested by <strong>{w.host_speaker || w.proposed_by_email}</strong>
                        {w.hospital_name ? ` (${w.hospital_name})` : ""} · {w.registered_count ?? 0} registered
                      </p>
                      {w.attendee_list_request_note && (
                        <p className="text-xs italic text-amber-900">"{w.attendee_list_request_note}"</p>
                      )}
                    </div>
                    <div className="flex shrink-0 gap-2.5">
                      <button
                        type="button"
                        disabled={busyId === w.id}
                        onClick={() => void handleListDecision(w, true)}
                        className="focus-ring inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Grant List Access
                      </button>
                      <button
                        type="button"
                        disabled={busyId === w.id}
                        onClick={() => void handleListDecision(w, false)}
                        className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-60"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Pending proposals */}
          <section className="space-y-4">
            <h3 className="flex items-center gap-2 text-base font-bold text-[#0B2E59]">
              <Clock className="h-4 w-4 text-amber-600" aria-hidden="true" />
              Pending Hospital Proposals ({pendingProposals.length})
            </h3>
            {pendingProposals.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#D7E3EC] bg-white p-6 text-sm text-[#5B7083]">
                No workshop proposals waiting for review.
              </p>
            ) : (
              pendingProposals.map((w) => (
                <article key={w.id} className="rounded-2xl border border-amber-200 bg-white p-6 shadow-sm">
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                          Pending Review
                        </span>
                        <span className="rounded-full bg-[#E4F8F6] px-2.5 py-0.5 text-[11px] font-bold text-[#006B6E]">
                          Audience: {formatAudienceLabel(w.allowed_roles)}
                        </span>
                        <span className="rounded-full bg-[#EEF4F8] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B2E59]">
                          {w.mode}
                        </span>
                      </div>
                      <h4 className="text-lg font-bold text-[#0B2E59]">{w.title}</h4>
                      <p className="text-xs font-medium text-[#5B7083]">{w.tagline}</p>
                      <p className="text-sm leading-relaxed text-[#42576A]">{w.description}</p>

                      <div className="grid gap-x-6 gap-y-1.5 pt-2 text-xs text-[#42576A] sm:grid-cols-2">
                        <p><strong>Hospital:</strong> {w.hospital_name || "—"}</p>
                        <p><strong>Conducted by:</strong> {w.host_speaker || "—"}</p>
                        <p><strong>Submitted by:</strong> {w.proposed_by_email || "—"}</p>
                        <p><strong>Date &amp; Time:</strong> {formatWorkshopDateTime(w.event_date)} ({w.duration_minutes} mins)</p>
                        <p><strong>Seat Limit:</strong> {w.max_participants ?? "Unlimited"}</p>
                        {w.venue && <p><strong>Venue:</strong> {w.venue}</p>}
                      </div>

                      {w.meeting_link && (
                        <p className="flex items-center gap-1.5 pt-1 text-xs text-[#008F8A]">
                          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Private link:</span>
                          <a href={w.meeting_link} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                            {w.meeting_link}
                          </a>
                        </p>
                      )}
                      {w.host_notes && (
                        <p className="rounded-xl bg-[#F5F9FC] px-3.5 py-2 text-xs text-[#42576A]">
                          <strong>Host note for Admin:</strong> {w.host_notes}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-row gap-2.5 lg:w-48 lg:flex-col">
                      <button
                        type="button"
                        disabled={busyId === w.id}
                        onClick={() => void handleReview(w, "approve")}
                        className="focus-ring inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#00A7A0] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#008F8A] disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Approve &amp; Notify
                      </button>
                      <button
                        type="button"
                        disabled={busyId === w.id}
                        onClick={() => setRejectTarget(w)}
                        className="focus-ring inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-60"
                      >
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        Reject
                      </button>
                    </div>
                  </div>
                </article>
              ))
            )}
          </section>

          {/* Live & upcoming workshops */}
          <section className="space-y-4">
            <h3 className="flex items-center gap-2 text-base font-bold text-[#0B2E59]">
              <CalendarDays className="h-4 w-4 text-[#00A7A0]" aria-hidden="true" />
              Live &amp; Upcoming Workshops ({liveWorkshops.length})
            </h3>
            {liveWorkshops.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#D7E3EC] bg-white p-6 text-sm text-[#5B7083]">
                No workshops are currently published.
              </p>
            ) : (
              liveWorkshops.map((w) => (
                <article key={w.id} className="rounded-2xl border border-[#D7E3EC] bg-white p-6 shadow-sm">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                          Published
                        </span>
                        <span className="rounded-full bg-[#E4F8F6] px-2.5 py-0.5 text-[11px] font-bold text-[#006B6E]">
                          {formatAudienceLabel(w.allowed_roles)}
                        </span>
                        <span className="rounded-full bg-[#EEF4F8] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B2E59]">
                          {w.mode}
                        </span>
                        {w.attendee_list_access === "granted" && (
                          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                            List shared with host
                          </span>
                        )}
                      </div>

                      <h4 className="text-lg font-bold text-[#0B2E59]">{w.title}</h4>
                      <p className="text-xs text-[#5B7083]">{w.tagline}</p>

                      <div className="flex flex-wrap gap-x-5 gap-y-1.5 pt-1 text-xs text-[#42576A]">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays className="h-3.5 w-3.5 text-[#008F8A]" aria-hidden="true" />
                          {formatWorkshopDateTime(w.event_date)} ({w.duration_minutes} mins)
                        </span>
                        {w.hospital_name && (
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-[#008F8A]" aria-hidden="true" />
                            {w.hospital_name}
                          </span>
                        )}
                        {w.host_speaker && (
                          <span className="inline-flex items-center gap-1.5">
                            <Users className="h-3.5 w-3.5 text-[#008F8A]" aria-hidden="true" />
                            {w.host_speaker}
                          </span>
                        )}
                        {w.meeting_link && (
                          <a
                            href={w.meeting_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 font-semibold text-[#008F8A] hover:underline"
                          >
                            <Video className="h-3.5 w-3.5" aria-hidden="true" />
                            Private meeting link
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col gap-2 lg:w-56">
                      <div className="rounded-xl border border-[#D7E3EC] bg-[#F5F9FC] px-4 py-2.5 text-center">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#5B7083]">Registered</p>
                        <p className="text-xl font-extrabold text-[#0B2E59] tabular-nums">
                          {w.registered_count ?? 0}
                          {w.max_participants ? (
                            <span className="text-xs font-semibold text-[#5B7083]"> / {w.max_participants}</span>
                          ) : null}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void toggleAttendees(w)}
                        disabled={loadingAttendeesId === w.id}
                        className="focus-ring inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0B2E59] px-3 py-2 text-xs font-bold text-white hover:bg-[#173B5D]"
                      >
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{expandedAttendees[w.id] ? "Hide Attendees" : "View Attendees"}</span>
                      </button>
                      <button
                        type="button"
                        disabled={(w.registered_count ?? 0) === 0}
                        onClick={() => {
                          setReminderTarget(w);
                          setReminderMessage("Please join 5 minutes early. Reach out if you need any assistance.");
                          setIncludeMeetingLink(Boolean(w.meeting_link));
                        }}
                        className="focus-ring inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                      >
                        <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Send Reminder</span>
                      </button>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={busyId === w.id}
                          onClick={() => void handleReview(w, "complete")}
                          className="focus-ring flex-1 rounded-lg border border-[#D7E3EC] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#42576A] hover:bg-[#EEF4F8]"
                        >
                          Mark Done
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(w)}
                          className="focus-ring inline-flex items-center justify-center rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-100"
                          aria-label="Delete workshop"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                  {renderAttendeeTable(w)}
                </article>
              ))
            )}
          </section>

          {/* Past & Rejected archive */}
          {archivedWorkshops.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#5B7083]">
                Completed &amp; Rejected Archive ({archivedWorkshops.length})
              </h3>
              <div className="space-y-3">
                {archivedWorkshops.map((w) => (
                  <article key={w.id} className="rounded-xl border border-[#D7E3EC] bg-white p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              w.status === "completed"
                                ? "bg-slate-200 text-slate-700"
                                : "bg-red-100 text-red-700"
                            }`}
                          >
                            {w.status === "completed" ? "Completed" : "Rejected"}
                          </span>
                          <span className="text-xs text-[#5B7083]">{formatWorkshopDateTime(w.event_date)}</span>
                        </div>
                        <p className="mt-1 text-sm font-bold text-[#0B2E59]">{w.title}</p>
                        {w.rejection_reason && (
                          <p className="mt-1 text-xs text-red-700">Reason: {w.rejection_reason}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {w.status === "completed" && (
                          <button
                            type="button"
                            onClick={() => void toggleAttendees(w)}
                            className="focus-ring rounded-lg border border-[#D7E3EC] bg-[#F5F9FC] px-3 py-1.5 text-xs font-semibold text-[#0B2E59] hover:bg-[#EEF4F8]"
                          >
                            {expandedAttendees[w.id] ? "Hide List" : `Attendees (${w.registered_count ?? 0})`}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(w)}
                          className="focus-ring rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-700 hover:bg-red-100"
                          aria-label="Delete archived workshop"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    {renderAttendeeTable(w)}
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {reminderTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2E59]/50 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reminder-modal-title"
            className="w-full max-w-md rounded-2xl border border-[#D7E3EC] bg-white p-6 shadow-modal"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="reminder-modal-title" className="text-base font-bold text-[#0B2E59]">
                  Send Workshop Reminder
                </h3>
                <p className="mt-0.5 text-xs text-[#5B7083]">
                  Sends an in-app notification to all <strong>{reminderTarget.registered_count ?? 0}</strong> enrolled participant{(reminderTarget.registered_count ?? 0) === 1 ? "" : "s"} for <strong>{reminderTarget.title}</strong>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReminderTarget(null)}
                aria-label="Close reminder dialog"
                className="rounded-lg p-1 text-[#5B7083] hover:bg-[#EEF7F8]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <label className="block">
                <span className="form-label">Reminder Note (Optional)</span>
                <textarea
                  rows={3}
                  value={reminderMessage}
                  onChange={(e) => setReminderMessage(e.target.value)}
                  className="form-field resize-y"
                  placeholder="Share prep notes, agenda highlights, or joining instructions..."
                />
              </label>

              {reminderTarget.meeting_link && (
                <label className="flex items-start gap-2.5 rounded-xl border border-[#BDE9E4] bg-[#E4F8F6]/60 p-3 text-xs text-[#006B6E]">
                  <input
                    type="checkbox"
                    checked={includeMeetingLink}
                    onChange={(e) => setIncludeMeetingLink(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-[#D7E3EC] text-[#00A7A0]"
                  />
                  <span>
                    <strong>Include private meeting link</strong> — sent only to confirmed enrolled attendees inside their private portal notification.
                  </span>
                </label>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setReminderTarget(null)}
                className="focus-ring rounded-xl border border-[#D7E3EC] px-4 py-2 text-xs font-semibold text-[#42576A] hover:bg-[#EEF4F8]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={sendingReminder}
                onClick={() => {
                  const target = reminderTarget;
                  setSendingReminder(true);
                  void adminSendWorkshopReminder(target.id, reminderMessage, includeMeetingLink)
                    .then((sent) => {
                      showToast(`Reminder sent to ${sent} enrolled participant${sent === 1 ? "" : "s"}!`, "success");
                      setReminderTarget(null);
                    })
                    .catch((err) => showToast(err?.message || "Could not send reminder.", "error"))
                    .finally(() => setSendingReminder(false));
                }}
                className="focus-ring inline-flex items-center gap-1.5 rounded-xl bg-[#0B2E59] px-4 py-2 text-xs font-bold text-white hover:bg-[#173B5D] disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{sendingReminder ? "Sending..." : "Send Reminder"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <PromptDialog
        open={Boolean(rejectTarget)}
        title="Reject Workshop Proposal"
        description={`Provide brief feedback for "${rejectTarget?.title ?? ""}" so the proposing doctor can revise and resubmit.`}
        placeholder="Reason for rejection or requested changes..."
        submitLabel="Reject Proposal"
        onCancel={() => setRejectTarget(null)}
        onSubmit={(reason) => {
          const target = rejectTarget;
          setRejectTarget(null);
          if (!target) return;
          void handleReview(target, "reject", reason);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Workshop"
        description={`Permanently delete "${deleteTarget?.title ?? ""}" and its registration records?`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          const target = deleteTarget;
          setDeleteTarget(null);
          if (!target) return;
          void deleteWorkshop(target.id)
            .then(() => {
              showToast("Workshop deleted.", "success");
              return loadWorkshops();
            })
            .catch((err) => showToast(err?.message || "Could not delete workshop.", "error"));
        }}
      />
    </div>
  );
}
