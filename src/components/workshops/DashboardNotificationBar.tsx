import { Bell, CalendarDays, Check, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { isWorkshopPast } from "../../constants/workshops";
import {
  fetchMemberNotifications,
  fetchMyRegisteredEventIds,
  fetchPublicWorkshops,
  markMemberNotificationRead,
  type MemberNotification,
  type WorkshopRecord,
} from "../../lib/supabaseApi";

interface DashboardNotificationBarProps {
  email: string;
  onOpenNotifications?: () => void;
  onOpenWorkshops?: () => void;
  onUnreadCountChange?: (count: number) => void;
}

function getCountdownLabel(iso: string): string {
  const start = new Date(iso).getTime();
  const days = Math.ceil((start - Date.now()) / (1000 * 60 * 60 * 24));
  if (days <= 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `In ${days} days`;
}

export function DashboardNotificationBar({
  email,
  onOpenNotifications,
  onOpenWorkshops,
  onUnreadCountChange,
}: DashboardNotificationBarProps) {
  const [unreadItems, setUnreadItems] = useState<MemberNotification[]>([]);
  const [nextEnrolled, setNextEnrolled] = useState<WorkshopRecord | null>(null);

  const load = useCallback(async () => {
    if (!email) return;
    try {
      const [notifs, workshops, myIds] = await Promise.all([
        fetchMemberNotifications(email).catch(() => []),
        fetchPublicWorkshops().catch(() => []),
        fetchMyRegisteredEventIds().catch(() => [] as string[]),
      ]);
      const unread = notifs.filter((n) => !n.read);
      setUnreadItems(unread);
      onUnreadCountChange?.(unread.length);

      const enrolledUpcoming = workshops
        .filter(
          (w) =>
            myIds.includes(w.id) &&
            w.status === "published" &&
            !isWorkshopPast(w.event_date, w.duration_minutes),
        )
        .sort((a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime());
      setNextEnrolled(enrolledUpcoming[0] ?? null);
    } catch {
      // Non-blocking banner
    }
  }, [email, onUnreadCountChange]);

  useEffect(() => {
    void load();
  }, [load]);

  const latestWorkshopNotif =
    unreadItems.find((n) => n.type === "workshop_reminder") ||
    unreadItems.find((n) => n.type === "workshop_announcement") ||
    unreadItems.find((n) => n.type === "workshop_registered") ||
    unreadItems[0] ||
    null;

  if (!latestWorkshopNotif && !nextEnrolled) {
    return null;
  }

  const dismissLatest = async () => {
    if (!latestWorkshopNotif) return;
    try {
      await markMemberNotificationRead(latestWorkshopNotif.id);
      const next = unreadItems.filter((n) => n.id !== latestWorkshopNotif.id);
      setUnreadItems(next);
      onUnreadCountChange?.(next.length);
    } catch {
      // ignore
    }
  };

  return (
    <div className="mb-6 space-y-2.5" role="region" aria-label="Dashboard alerts and upcoming workshops">
      {latestWorkshopNotif && (
        <div
          className={`flex flex-col gap-3 rounded-2xl border px-4 py-3.5 shadow-xs sm:flex-row sm:items-center sm:justify-between ${
            latestWorkshopNotif.type === "workshop_reminder"
              ? "border-amber-300 bg-amber-50"
              : "border-[#8ED8D2] bg-[#E4F8F6]"
          }`}
        >
          <div className="flex min-w-0 items-start gap-3">
            <div
              className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                latestWorkshopNotif.type === "workshop_reminder"
                  ? "bg-amber-200/70 text-amber-900"
                  : "bg-[#00A7A0]/20 text-[#006B6E]"
              }`}
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-extrabold text-[#0B2E59]">{latestWorkshopNotif.title}</p>
                {unreadItems.length > 1 && (
                  <span className="rounded-full bg-[#0B2E59] px-2 py-0.5 text-[10px] font-bold text-white">
                    +{unreadItems.length - 1} unread
                  </span>
                )}
              </div>
              <p className="mt-0.5 line-clamp-2 text-xs text-[#42576A]">{latestWorkshopNotif.message}</p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {onOpenNotifications && (
              <button
                type="button"
                onClick={onOpenNotifications}
                className="focus-ring inline-flex items-center gap-1 rounded-lg bg-[#0B2E59] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#173B5D]"
              >
                View all
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={() => void dismissLatest()}
              className="focus-ring inline-flex items-center gap-1 rounded-lg border border-[#D7E3EC] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0B2E59] hover:bg-[#EEF4F8]"
            >
              <Check className="h-3 w-3 text-[#00A7A0]" aria-hidden="true" />
              Mark read
            </button>
          </div>
        </div>
      )}

      {nextEnrolled && (
        <div className="flex flex-col gap-2.5 rounded-2xl border border-[#D7E3EC] bg-white px-4 py-3 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EEF4F8] text-[#0B2E59]">
              <CalendarDays className="h-4 w-4 text-[#008F8A]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[#0B2E59]">
                Upcoming enrolled session: {nextEnrolled.title}
              </p>
              <p className="text-[11px] text-[#5B7083]">
                {new Date(nextEnrolled.event_date).toLocaleString("en-IN", {
                  day: "numeric",
                  month: "short",
                  hour: "numeric",
                  minute: "2-digit",
                })}{" "}
                · {nextEnrolled.mode}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="rounded-full bg-[#E4F8F6] px-2.5 py-1 text-[11px] font-bold text-[#006B6E]">
              {getCountdownLabel(nextEnrolled.event_date)}
            </span>
            {onOpenWorkshops && (
              <button
                type="button"
                onClick={onOpenWorkshops}
                className="focus-ring text-xs font-bold text-[#008F8A] hover:underline"
              >
                My Workshops →
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
