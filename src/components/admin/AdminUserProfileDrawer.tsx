import {
  Activity,
  Building2,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  fetchAdminPatientActivity,
  fetchAdminStakeholderActivity,
  type AdminPatientActivity,
  type AdminStakeholderActivity,
  type AdminSubmissionSummary,
} from "../../lib/supabaseApi";

type VerificationItem = AdminSubmissionSummary["verificationRequests"][number];
type PatientItem = AdminSubmissionSummary["patients"][number];

export type SelectedAdminUser =
  | { kind: "stakeholder"; data: VerificationItem }
  | { kind: "patient"; data: PatientItem };

interface AdminUserProfileDrawerProps {
  selected: SelectedAdminUser | null;
  onClose: () => void;
  onViewDocument?: (docRef: string) => void;
  onDownloadDocument?: (docRef: string, fileName: string) => void;
}

function getInitials(name: string) {
  const parts = (name || "U").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function statusPillClass(status: string) {
  const s = (status || "").toLowerCase();
  if (s === "approved" || s === "accepted" || s === "published" || s === "completed") {
    return "bg-emerald-100 text-emerald-800";
  }
  if (s.includes("reject") || s === "declined" || s === "withdrawn") {
    return "bg-red-100 text-red-700";
  }
  return "bg-amber-100 text-amber-800";
}

function formatDate(raw?: string) {
  if (!raw) return "";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function AdminUserProfileDrawer({
  selected,
  onClose,
  onViewDocument,
  onDownloadDocument,
}: AdminUserProfileDrawerProps) {
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [patientActivity, setPatientActivity] = useState<AdminPatientActivity | null>(null);
  const [stakeholderActivity, setStakeholderActivity] = useState<AdminStakeholderActivity | null>(null);

  const selectedKey = selected
    ? `${selected.kind}:${selected.data.id}:${selected.data.email}`
    : null;

  // Reset expanded live-activity state when switching users or closing
  useEffect(() => {
    setExpanded(false);
    setLoading(false);
    setError(null);
    setPatientActivity(null);
    setStakeholderActivity(null);
  }, [selectedKey]);

  // Close on Escape and lock body scroll while open
  useEffect(() => {
    if (!selected) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selected, onClose]);

  const loadLiveActivity = useCallback(async () => {
    if (!selected) return;
    setLoading(true);
    setError(null);
    try {
      if (selected.kind === "patient") {
        const result = await fetchAdminPatientActivity(selected.data.email);
        setPatientActivity(result);
      } else {
        const result = await fetchAdminStakeholderActivity(selected.data.roleType, selected.data.email);
        setStakeholderActivity(result);
      }
    } catch (err: any) {
      setError(err?.message || "Could not load live activity for this user.");
    } finally {
      setLoading(false);
    }
  }, [selected]);

  const handleToggleMoreInfo = () => {
    if (!expanded) {
      setExpanded(true);
      const alreadyLoaded = selected?.kind === "patient" ? Boolean(patientActivity) : Boolean(stakeholderActivity);
      if (!alreadyLoaded) {
        void loadLiveActivity();
      }
    } else {
      setExpanded(false);
    }
  };

  if (!selected) return null;

  const isPatient = selected.kind === "patient";
  const displayName = isPatient ? selected.data.name || "Patient" : selected.data.fullName;
  const email = selected.data.email;
  const location = [selected.data.city, selected.data.state].filter(Boolean).join(", ");

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`${displayName} profile details`}
    >
      {/* Backdrop: click outside to return straight to the list */}
      <div
        className="absolute inset-0 bg-[#0B2E59]/35 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over panel */}
      <aside className="relative z-10 flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
        {/* Top bar */}
        <div className="flex items-start justify-between gap-3 border-b border-[#D7E3EC] bg-[#F8FBFD] px-6 py-5">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#0B2E59] text-sm font-bold text-white shadow-xs">
              {getInitials(displayName)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-full bg-[#E4F8F6] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#006B6E]">
                  {isPatient ? "Patient" : selected.data.roleType}
                </span>
                {isPatient ? (
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                    Active
                  </span>
                ) : (
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${statusPillClass(selected.data.status)}`}>
                    {selected.data.status}
                  </span>
                )}
              </div>
              <h3 className="mt-1 truncate text-lg font-bold text-[#0B2E59]">{displayName}</h3>
              <p className="break-all text-xs text-[#5B7083]">{email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="focus-ring grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[#D7E3EC] bg-white text-[#5B7083] hover:bg-[#EEF4F8] hover:text-[#0B2E59]"
            aria-label="Close profile panel"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* STAGE 1: Instant Profile Snapshot */}
          <section className="rounded-2xl border border-[#D7E3EC] bg-white p-4">
            <h4 className="mb-3 text-[11px] font-bold uppercase tracking-wider text-[#5B7083]">
              Profile Overview
            </h4>
            <div className="grid gap-3 text-xs sm:grid-cols-2">
              <div className="flex items-start gap-2">
                <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#008F8A]" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="font-semibold text-[#5B7083]">Email</p>
                  <p className="break-all font-medium text-[#0B2E59]">{email || "—"}</p>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#008F8A]" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="font-semibold text-[#5B7083]">Location</p>
                  <p className="font-medium text-[#0B2E59]">{location || "—"}</p>
                </div>
              </div>

              {isPatient ? (
                <>
                  <div className="flex items-start gap-2">
                    <Stethoscope className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#008F8A]" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="font-semibold text-[#5B7083]">Cancer Type / Stage</p>
                      <p className="font-medium text-[#0B2E59]">
                        {selected.data.diagnosis || "Not specified"}
                        {selected.data.cancerStage ? ` · ${selected.data.cancerStage}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#008F8A]" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="font-semibold text-[#5B7083]">Joined</p>
                      <p className="font-medium text-[#0B2E59]">{formatDate(selected.data.createdAt) || "—"}</p>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-start gap-2">
                    <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#008F8A]" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="font-semibold text-[#5B7083]">Phone</p>
                      <p className="font-medium text-[#0B2E59]">{selected.data.phone || "—"}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#008F8A]" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="font-semibold text-[#5B7083]">Organization</p>
                      <p className="break-words font-medium text-[#0B2E59]">{selected.data.organization || "—"}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Stethoscope className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#008F8A]" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="font-semibold text-[#5B7083]">Specialization</p>
                      <p className="break-words font-medium text-[#0B2E59]">{selected.data.specialization || "—"}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#008F8A]" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="font-semibold text-[#5B7083]">Credential ID</p>
                      <code className="inline-block break-all rounded bg-[#EEF4F8] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#0B2E59]">
                        {selected.data.verificationId || "—"}
                      </code>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Verification Document actions for stakeholders */}
            {!isPatient && selected.data.documentReference && (
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#EEF4F8] pt-3.5">
                <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-[#5B7083]">
                  Document:
                </span>
                {onViewDocument && (
                  <button
                    type="button"
                    onClick={() => onViewDocument(selected.data.documentReference!)}
                    className="focus-ring inline-flex items-center gap-1.5 rounded-lg bg-[#E4F8F6] px-3 py-1.5 text-xs font-bold text-[#006B6E] hover:bg-[#CFF2EE]"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    View
                  </button>
                )}
                {onDownloadDocument && (
                  <button
                    type="button"
                    onClick={() =>
                      onDownloadDocument(
                        selected.data.documentReference!,
                        `${displayName.replace(/\s+/g, "_")}_Verification_Document`,
                      )
                    }
                    className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-[#D7E3EC] bg-white px-3 py-1.5 text-xs font-bold text-[#0B2E59] hover:bg-[#F5F9FC]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Download
                  </button>
                )}
              </div>
            )}

            {/* Rejection reason if applicable */}
            {!isPatient && selected.data.status === "Rejected" && selected.data.rejectionReason && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                <span className="font-bold">Rejection reason: </span>
                {selected.data.rejectionReason}
              </div>
            )}
          </section>

          {/* STAGE 2 TRIGGER: On-demand More Info */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleMoreInfo}
              className="focus-ring flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#0B2E59] px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#173B5D]"
            >
              <Activity className="h-4 w-4 text-[#32C1B8]" aria-hidden="true" />
              <span>{expanded ? "Hide Live Activity" : "More Info & Live Activity"}</span>
              {expanded ? (
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            {expanded && (
              <button
                type="button"
                onClick={() => void loadLiveActivity()}
                disabled={loading}
                className="focus-ring grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#D7E3EC] bg-white text-[#0B2E59] hover:bg-[#F5F9FC] disabled:opacity-50"
                title="Refresh live activity"
                aria-label="Refresh live activity"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
              </button>
            )}
          </div>

          {/* STAGE 2 BODY: Live Activity loaded from Supabase */}
          {expanded && (
            <section className="space-y-4">
              {loading && (
                <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#D7E3EC] bg-[#F8FBFD] p-8 text-xs font-semibold text-[#5B7083]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#00A7A0]" aria-hidden="true" />
                  <span>Loading live activity...</span>
                </div>
              )}

              {!loading && error && (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
                  <p className="font-semibold">{error}</p>
                  <button
                    type="button"
                    onClick={() => void loadLiveActivity()}
                    className="mt-2 font-bold underline hover:text-red-900"
                  >
                    Try again
                  </button>
                </div>
              )}

              {/* PATIENT LIVE ACTIVITY */}
              {!loading && !error && isPatient && patientActivity && (
                <>
                  {/* Quick KPI counts */}
                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      { label: "Trial Apps", value: patientActivity.applications.length },
                      {
                        label: "Care Team",
                        value: patientActivity.doctorConnections.length + patientActivity.advocateConnections.length,
                      },
                      { label: "Workshops", value: patientActivity.workshops.length },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] p-3 text-center"
                      >
                        <p className="text-lg font-extrabold text-[#0B2E59]">{stat.value}</p>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#5B7083]">
                          {stat.label}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Extended patient profile fields */}
                  {patientActivity.profile && (
                    <div className="rounded-2xl border border-[#D7E3EC] bg-white p-4">
                      <h5 className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-[#5B7083]">
                        Additional Patient Details
                      </h5>
                      <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                        <div>
                          <span className="text-[#5B7083]">Phone: </span>
                          <span className="font-semibold text-[#0B2E59]">
                            {patientActivity.profile.contact || "—"}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#5B7083]">Age / Gender: </span>
                          <span className="font-semibold text-[#0B2E59]">
                            {[patientActivity.profile.age, patientActivity.profile.gender].filter(Boolean).join(" / ") || "—"}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#5B7083]">Blood Group: </span>
                          <span className="font-semibold text-[#0B2E59]">
                            {patientActivity.profile.bloodGroup || "—"}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#5B7083]">DOB: </span>
                          <span className="font-semibold text-[#0B2E59]">
                            {patientActivity.profile.dateOfBirth ? formatDate(patientActivity.profile.dateOfBirth) : "—"}
                          </span>
                        </div>
                        {patientActivity.profile.treatingDoctorEmail && (
                          <div className="col-span-2">
                            <span className="text-[#5B7083]">Treating Doctor: </span>
                            <span className="break-all font-semibold text-[#0B2E59]">
                              {patientActivity.profile.treatingDoctorEmail}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Trial Applications */}
                  <div className="rounded-2xl border border-[#D7E3EC] bg-white p-4">
                    <h5 className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-[#5B7083]">
                      Trial Applications ({patientActivity.applications.length})
                    </h5>
                    {patientActivity.applications.length === 0 ? (
                      <p className="text-xs text-[#5B7083]">No trial applications submitted yet.</p>
                    ) : (
                      <ul className="space-y-2">
                        {patientActivity.applications.map((app) => (
                          <li key={app.id} className="rounded-xl bg-[#F5F9FC] p-3 text-xs">
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-bold text-[#0B2E59]">{app.trialTitle}</p>
                              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${statusPillClass(app.status)}`}>
                                {app.status}
                              </span>
                            </div>
                            {(app.doctorName || app.hospitalName || app.createdAt) && (
                              <p className="mt-1 text-[11px] text-[#5B7083]">
                                {[app.doctorName, app.hospitalName, formatDate(app.createdAt)]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </p>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Care Team Connections */}
                  <div className="rounded-2xl border border-[#D7E3EC] bg-white p-4">
                    <h5 className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-[#5B7083]">
                      Connected Doctors &amp; Advocates (
                      {patientActivity.doctorConnections.length + patientActivity.advocateConnections.length})
                    </h5>
                    {patientActivity.doctorConnections.length === 0 &&
                    patientActivity.advocateConnections.length === 0 ? (
                      <p className="text-xs text-[#5B7083]">No doctor or advocate connections yet.</p>
                    ) : (
                      <ul className="space-y-2 text-xs">
                        {patientActivity.doctorConnections.map((c) => (
                          <li key={c.id} className="flex items-center justify-between gap-2 rounded-xl bg-[#F5F9FC] px-3 py-2">
                            <div className="min-w-0">
                              <span className="text-[10px] font-bold uppercase tracking-wide text-[#008F8A]">Doctor</span>
                              <p className="break-all font-semibold text-[#0B2E59]">{c.email}</p>
                            </div>
                            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${statusPillClass(c.status)}`}>
                              {c.status}
                            </span>
                          </li>
                        ))}
                        {patientActivity.advocateConnections.map((c) => (
                          <li key={c.id} className="flex items-center justify-between gap-2 rounded-xl bg-[#F5F9FC] px-3 py-2">
                            <div className="min-w-0">
                              <span className="text-[10px] font-bold uppercase tracking-wide text-[#008F8A]">Advocate</span>
                              <p className="break-all font-semibold text-[#0B2E59]">{c.email}</p>
                            </div>
                            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${statusPillClass(c.status)}`}>
                              {c.status}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Workshops Enrolled */}
                  <div className="rounded-2xl border border-[#D7E3EC] bg-white p-4">
                    <h5 className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-[#5B7083]">
                      Workshops Enrolled ({patientActivity.workshops.length})
                    </h5>
                    {patientActivity.workshops.length === 0 ? (
                      <p className="text-xs text-[#5B7083]">Not enrolled in any workshops yet.</p>
                    ) : (
                      <ul className="space-y-2 text-xs">
                        {patientActivity.workshops.map((w) => (
                          <li key={w.id} className="flex items-center justify-between gap-2 rounded-xl bg-[#F5F9FC] px-3 py-2">
                            <p className="font-semibold text-[#0B2E59]">{w.title}</p>
                            <span className="shrink-0 text-[11px] text-[#5B7083]">{formatDate(w.createdAt)}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </>
              )}

              {/* STAKEHOLDER LIVE ACTIVITY */}
              {!loading && !error && !isPatient && stakeholderActivity && (
                <>
                  <div
                    className={`grid gap-2.5 ${
                      stakeholderActivity.summaryCounts.length === 4 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"
                    }`}
                  >
                    {stakeholderActivity.summaryCounts.map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] p-3 text-center"
                      >
                        <p className="text-lg font-extrabold text-[#0B2E59]">{stat.value}</p>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#5B7083]">
                          {stat.label}
                        </p>
                      </div>
                    ))}
                  </div>

                  {stakeholderActivity.sections.map((sec) => (
                    <div key={sec.title} className="rounded-2xl border border-[#D7E3EC] bg-white p-4">
                      <h5 className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-[#5B7083]">
                        {sec.title} ({sec.items.length})
                      </h5>
                      {sec.items.length === 0 ? (
                        <p className="text-xs text-[#5B7083]">{sec.emptyText}</p>
                      ) : (
                        <ul className="space-y-2 text-xs">
                          {sec.items.map((item) => (
                            <li key={item.id} className="rounded-xl bg-[#F5F9FC] p-3">
                              <div className="flex items-start justify-between gap-2">
                                <p className="break-words font-bold text-[#0B2E59]">{item.primary}</p>
                                {item.status && (
                                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${statusPillClass(item.status)}`}>
                                    {item.status}
                                  </span>
                                )}
                              </div>
                              {(item.secondary || item.date) && (
                                <p className="mt-1 break-words text-[11px] text-[#5B7083]">
                                  {[item.secondary, formatDate(item.date)].filter(Boolean).join(" · ")}
                                </p>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </>
              )}
            </section>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#D7E3EC] bg-[#F8FBFD] px-6 py-3.5 text-[11px] text-[#5B7083]">
          <span>Click outside or press Esc to return</span>
          <button
            type="button"
            onClick={onClose}
            className="focus-ring rounded-lg border border-[#D7E3EC] bg-white px-3 py-1.5 text-xs font-bold text-[#0B2E59] hover:bg-[#EEF4F8]"
          >
            Close
          </button>
        </div>
      </aside>
    </div>
  );
}
