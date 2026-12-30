import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  Lock,
  MapPin,
  Plus,
  Users,
  Video,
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
  fetchDoctorProfileForWorkshop,
  fetchMyHostedWorkshops,
  fetchWorkshopAttendees,
  requestWorkshopAttendeeList,
  type WorkshopAttendee,
  type WorkshopRecord,
} from "../../lib/supabaseApi";
import { PromptDialog } from "../ui/ActionDialog";
import { MyEnrolledWorkshops } from "../workshops/MyEnrolledWorkshops";
import { WorkshopProposalForm } from "../workshops/WorkshopProposalForm";

export function DoctorWorkshops() {
  const { user, showToast } = useApp();
  const [workshops, setWorkshops] = useState<WorkshopRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [profile, setProfile] = useState({ doctorName: "", hospitalName: "" });
  const [requestTarget, setRequestTarget] = useState<WorkshopRecord | null>(null);
  const [expandedAttendees, setExpandedAttendees] = useState<Record<string, WorkshopAttendee[]>>({});
  const [loadingAttendeesId, setLoadingAttendeesId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!user?.email) return;
    setLoading(true);
    try {
      const [rows, docProfile] = await Promise.all([
        fetchMyHostedWorkshops(),
        fetchDoctorProfileForWorkshop(user.email),
      ]);
      setWorkshops(rows);
      setProfile(docProfile);
    } catch (err) {
      console.error(err);
      showToast("Could not load your workshops.", "error");
    } finally {
      setLoading(false);
    }
  }, [user?.email, showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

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
      showToast(err?.message || "Attendee list access has not been granted yet.", "error");
    } finally {
      setLoadingAttendeesId(null);
    }
  };

  const statusBadge = (status: WorkshopRecord["status"]) => {
    if (status === "published") return "bg-emerald-100 text-emerald-800";
    if (status === "pending") return "bg-amber-100 text-amber-800";
    if (status === "rejected") return "bg-red-100 text-red-800";
    if (status === "completed") return "bg-slate-200 text-slate-700";
    return "bg-slate-100 text-slate-600";
  };

  const statusLabel = (status: WorkshopRecord["status"]) => {
    if (status === "published") return "Approved & Live";
    if (status === "pending") return "Pending Admin Review";
    if (status === "rejected") return "Needs Revision";
    if (status === "completed") return "Completed";
    return "Draft";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D7E3EC] bg-white p-6 shadow-xs">
        <div>
          <h2 className="font-serif text-xl font-medium text-[#0B2E59]">
            Hospital Workshops &amp; Educational Sessions
          </h2>
          <p className="mt-1 text-xs text-[#5B7083]">
            Propose workshops on behalf of {profile.hospitalName || "your hospital"}. Once approved by Admin, eligible members receive a notification and can reserve seats.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="focus-ring inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#00A7A0] px-4 py-2.5 text-xs font-bold text-white shadow-subtle transition-colors hover:bg-[#008F8A]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{showForm ? "Close Form" : "Propose Workshop"}</span>
        </button>
      </div>

      {showForm && (
        <div className="rounded-2xl border border-[#D7E3EC] bg-white p-6 shadow-xs">
          <h3 className="mb-4 text-base font-bold text-[#0B2E59]">New Workshop Proposal</h3>
          <WorkshopProposalForm
            defaultHospital={profile.hospitalName}
            defaultSpeaker={profile.doctorName || user?.name || ""}
            onSuccess={() => {
              showToast("Workshop proposal submitted for Admin approval.", "success");
              setShowForm(false);
              void loadData();
            }}
            onError={(msg) => showToast(msg, "error")}
            onCancel={() => setShowForm(false)}
          />
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-[#D7E3EC] bg-white p-8 text-center text-sm text-[#5B7083]">
          Loading your workshop proposals...
        </div>
      ) : workshops.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D7E3EC] bg-white p-12 text-center">
          <CalendarDays className="mx-auto h-10 w-10 text-[#00A7A0]/60" aria-hidden="true" />
          <h3 className="mt-3 text-base font-bold text-[#0B2E59]">No workshop proposals yet</h3>
          <p className="mt-1 text-xs text-[#5B7083]">
            Submit your first educational session on behalf of your hospital for Admin review.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {workshops.map((w) => {
            const count = w.registered_count ?? 0;
            const list = expandedAttendees[w.id];
            return (
              <article
                key={w.id}
                className="rounded-2xl border border-[#D7E3EC] bg-white p-6 shadow-xs"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusBadge(w.status)}`}>
                        {statusLabel(w.status)}
                      </span>
                      <span className="rounded-full bg-[#E4F8F6] px-2.5 py-0.5 text-[11px] font-semibold text-[#006B6E]">
                        {formatAudienceLabel(w.allowed_roles)}
                      </span>
                      <span className="rounded-full bg-[#EEF4F8] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B2E59]">
                        {w.mode}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-[#0B2E59]">{w.title}</h3>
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
                          Speaker: {w.host_speaker}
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

                    {w.status === "rejected" && w.rejection_reason && (
                      <div className="mt-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                        <strong className="inline-flex items-center gap-1">
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          Admin feedback:
                        </strong>{" "}
                        {w.rejection_reason}
                      </div>
                    )}
                  </div>

                  {/* Registration count + gated attendee list control */}
                  <div className="flex shrink-0 flex-col items-start gap-2.5 rounded-xl border border-[#D7E3EC] bg-[#F5F9FC] p-4 lg:w-64">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#5B7083]">
                      Registered Participants
                    </p>
                    <p className="text-2xl font-extrabold text-[#0B2E59] tabular-nums">
                      {count}
                      {w.max_participants ? (
                        <span className="text-sm font-semibold text-[#5B7083]"> / {w.max_participants}</span>
                      ) : null}
                    </p>

                    {(w.status === "published" || w.status === "completed") && (
                      <>
                        {w.attendee_list_access === "granted" ? (
                          <button
                            type="button"
                            onClick={() => void toggleAttendees(w)}
                            disabled={loadingAttendeesId === w.id}
                            className="focus-ring inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0B2E59] px-3 py-2 text-xs font-bold text-white hover:bg-[#173B5D] disabled:opacity-60"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#32C1B8]" aria-hidden="true" />
                            <span>{list ? "Hide Attendee List" : "View Attendee List"}</span>
                          </button>
                        ) : w.attendee_list_access === "requested" ? (
                          <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800">
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>List Access Requested</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setRequestTarget(w)}
                            className="focus-ring inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#D7E3EC] bg-white px-3 py-2 text-xs font-semibold text-[#0B2E59] hover:bg-[#EEF4F8]"
                          >
                            <Lock className="h-3.5 w-3.5 text-[#008F8A]" aria-hidden="true" />
                            <span>
                              {w.attendee_list_access === "denied"
                                ? "Re-request Attendee List"
                                : "Request Attendee List"}
                            </span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {list && (
                  <div className="mt-5 border-t border-[#D7E3EC] pt-4">
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#0B2E59]">
                        Approved Attendee List ({list.length})
                      </h4>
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
                        No participants have registered yet.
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
                            {list.map((person) => (
                              <tr key={person.id}>
                                <td className="px-4 py-2.5 font-semibold text-[#0B2E59]">{person.name}</td>
                                <td className="px-4 py-2.5 text-[#42576A]">{person.email}</td>
                                <td className="px-4 py-2.5">{person.participant_role || "Member"}</td>
                                <td className="px-4 py-2.5 text-[#42576A]">{person.organization || "—"}</td>
                                <td className="px-4 py-2.5 text-[#5B7083]">
                                  {person.created_at ? new Date(person.created_at).toLocaleDateString("en-IN") : "—"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {user?.email && (
        <div className="border-t border-[#D7E3EC] pt-8">
          <MyEnrolledWorkshops email={user.email} />
        </div>
      )}

      <PromptDialog
        open={Boolean(requestTarget)}
        title="Request Attendee List Access"
        description={`For privacy, participant emails are held by Admin. Briefly explain why your hospital needs the list for "${requestTarget?.title ?? ""}".`}
        placeholder="e.g. To send session handouts and calendar invites"
        submitLabel="Send Request"
        onCancel={() => setRequestTarget(null)}
        onSubmit={(note) => {
          const target = requestTarget;
          setRequestTarget(null);
          if (!target) return;
          void requestWorkshopAttendeeList(target.id, note)
            .then(() => {
              showToast("Attendee list request sent to Admin.", "success");
              return loadData();
            })
            .catch((err) => showToast(err?.message || "Could not submit request.", "error"));
        }}
      />
    </div>
  );
}
