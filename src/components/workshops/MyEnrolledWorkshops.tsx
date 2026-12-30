import { ArrowRight, BellRing, CalendarDays, CheckCircle2, MapPin, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  formatAudienceLabel,
  formatWorkshopDateTime,
  isWorkshopPast,
  type WorkshopMemberRole,
} from "../../constants/workshops";
import {
  fetchCurrentMemberRole,
  fetchMemberNotifications,
  fetchMyRegisteredEventIds,
  fetchPublicWorkshops,
  type MemberNotification,
  type WorkshopRecord,
} from "../../lib/supabaseApi";

interface MyEnrolledWorkshopsProps {
  email: string;
}

function countdownBadge(iso: string, durationMinutes = 60): { label: string; tone: string } {
  if (isWorkshopPast(iso, durationMinutes)) {
    return { label: "Completed", tone: "bg-slate-100 text-slate-600" };
  }
  const days = Math.ceil((new Date(iso).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (days <= 0) return { label: "Today", tone: "bg-red-100 text-red-700" };
  if (days === 1) return { label: "Tomorrow", tone: "bg-amber-100 text-amber-800" };
  return { label: `In ${days} days`, tone: "bg-[#E4F8F6] text-[#006B6E]" };
}

export function MyEnrolledWorkshops({ email }: MyEnrolledWorkshopsProps) {
  const [enrolled, setEnrolled] = useState<WorkshopRecord[]>([]);
  const [available, setAvailable] = useState<WorkshopRecord[]>([]);
  const [reminders, setReminders] = useState<MemberNotification[]>([]);
  const [role, setRole] = useState<WorkshopMemberRole | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [allWorkshops, myIds, memberRole, notifs] = await Promise.all([
        fetchPublicWorkshops().catch(() => []),
        fetchMyRegisteredEventIds().catch(() => [] as string[]),
        fetchCurrentMemberRole().catch(() => null),
        email ? fetchMemberNotifications(email).catch(() => []) : Promise.resolve([]),
      ]);
      setRole(memberRole);
      setEnrolled(allWorkshops.filter((w) => myIds.includes(w.id)));
      setAvailable(
        allWorkshops.filter(
          (w) =>
            !myIds.includes(w.id) &&
            w.status === "published" &&
            !isWorkshopPast(w.event_date, w.duration_minutes) &&
            (!memberRole || w.allowed_roles.includes(memberRole)),
        ),
      );
      setReminders(notifs.filter((n) => n.type === "workshop_reminder"));
    } finally {
      setLoading(false);
    }
  }, [email]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-[#D7E3EC] bg-white p-8 text-center text-sm text-[#5B7083]">
        Loading your workshops...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Enrolled sessions */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#0B2E59]">My Enrolled Workshops</h2>
            <p className="mt-0.5 text-xs text-[#5B7083]">
              Sessions you have reserved a seat for, along with reminders and countdowns.
            </p>
          </div>
          <Link
            to="/news-events#workshops"
            className="focus-ring inline-flex items-center gap-1.5 rounded-xl bg-[#00A7A0] px-4 py-2 text-xs font-bold text-white hover:bg-[#008F8A]"
          >
            <span>Browse All Workshops</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {enrolled.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D7E3EC] bg-white p-8 text-center">
            <CalendarDays className="mx-auto h-9 w-9 text-[#00A7A0]/60" aria-hidden="true" />
            <p className="mt-2 text-sm font-bold text-[#0B2E59]">No enrolled workshops yet</p>
            <p className="mt-1 text-xs text-[#5B7083]">
              Reserve a seat in any upcoming session below to receive reminders before it starts.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {enrolled.map((w) => {
              const badge = countdownBadge(w.event_date, w.duration_minutes);
              const sessionReminders = reminders.filter((r) =>
                r.title.toLowerCase().includes(w.title.toLowerCase()),
              );
              return (
                <article
                  key={w.id}
                  className="rounded-2xl border border-[#D7E3EC] bg-white p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      Enrolled
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${badge.tone}`}>
                      {badge.label}
                    </span>
                    <span className="rounded-full bg-[#EEF4F8] px-2 py-0.5 text-[10px] font-semibold text-[#0B2E59]">
                      {w.mode}
                    </span>
                  </div>

                  <h3 className="mt-2.5 text-base font-bold text-[#0B2E59]">{w.title}</h3>
                  <p className="mt-1 text-xs text-[#5B7083]">{w.tagline}</p>

                  <div className="mt-3 space-y-1 text-xs text-[#42576A]">
                    <p className="flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5 text-[#008F8A]" aria-hidden="true" />
                      {formatWorkshopDateTime(w.event_date)} ({w.duration_minutes} mins)
                    </p>
                    {w.hospital_name && (
                      <p className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#008F8A]" aria-hidden="true" />
                        {w.hospital_name}
                        {w.venue ? ` · ${w.venue}` : ""}
                      </p>
                    )}
                    {w.host_speaker && (
                      <p className="flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-[#008F8A]" aria-hidden="true" />
                        {w.host_speaker}
                      </p>
                    )}
                  </div>

                  {sessionReminders.length > 0 && (
                    <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                      <p className="flex items-center gap-1.5 font-bold">
                        <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                        Latest Reminder
                      </p>
                      <p className="mt-1 leading-relaxed">{sessionReminders[0].message}</p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Open eligible workshops */}
      {available.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#5B7083]">
            Open Sessions{role ? ` for ${role}s` : ""} ({available.length})
          </h3>
          <div className="grid gap-4 md:grid-cols-2">
            {available.map((w) => {
              const seatsLeft =
                w.max_participants !== null
                  ? Math.max(0, w.max_participants - (w.registered_count ?? 0))
                  : null;
              return (
                <article
                  key={w.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#D7E3EC] bg-white p-5 shadow-xs"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#E4F8F6] px-2.5 py-0.5 text-[10px] font-bold text-[#006B6E]">
                        {formatAudienceLabel(w.allowed_roles)}
                      </span>
                      <span className="rounded-full bg-[#EEF4F8] px-2 py-0.5 text-[10px] font-semibold text-[#0B2E59]">
                        {w.mode}
                      </span>
                    </div>
                    <h4 className="mt-2 text-base font-bold text-[#0B2E59]">{w.title}</h4>
                    <p className="mt-1 text-xs text-[#5B7083]">{w.tagline}</p>
                    <p className="mt-2 text-xs text-[#42576A]">
                      {formatWorkshopDateTime(w.event_date)}
                      {seatsLeft !== null ? ` · ${seatsLeft} seats left` : ""}
                    </p>
                  </div>
                  <Link
                    to="/news-events#workshops"
                    className="focus-ring mt-4 inline-flex w-fit items-center gap-1.5 rounded-lg bg-[#0B2E59] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#173B5D]"
                  >
                    Reserve Seat
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
