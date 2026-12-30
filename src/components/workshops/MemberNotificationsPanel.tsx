import { Bell, BellRing, CalendarDays, Check, CheckCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  fetchMemberNotifications,
  markAllMemberNotificationsRead,
  markMemberNotificationRead,
  type MemberNotification,
} from "../../lib/supabaseApi";

interface MemberNotificationsPanelProps {
  email: string;
  onUnreadCountChange?: (count: number) => void;
}

export function MemberNotificationsPanel({ email, onUnreadCountChange }: MemberNotificationsPanelProps) {
  const [items, setItems] = useState<MemberNotification[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!email) return;
    setLoading(true);
    try {
      const data = await fetchMemberNotifications(email);
      setItems(data);
      onUnreadCountChange?.(data.filter((item) => !item.read).length);
    } catch (err) {
      console.error("Could not load notifications:", err);
    } finally {
      setLoading(false);
    }
  }, [email, onUnreadCountChange]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleMarkRead = async (id: string) => {
    try {
      await markMemberNotificationRead(id);
      setItems((prev) => {
        const next = prev.map((item) => (item.id === id ? { ...item, read: true } : item));
        onUnreadCountChange?.(next.filter((item) => !item.read).length);
        return next;
      });
    } catch (err) {
      console.error("Failed to mark notification read:", err);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-[#D7E3EC] bg-white p-6 text-sm text-[#5B7083]">
        Loading notifications...
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#D7E3EC] bg-[#F5F9FC] p-8 text-center">
        <Bell className="mx-auto h-8 w-8 text-[#7A90A3]" aria-hidden="true" />
        <p className="mt-2 text-sm font-semibold text-[#0B2E59]">You're all caught up</p>
        <p className="mt-1 text-xs text-[#5B7083]">
          Workshop announcements and registration updates will appear here.
        </p>
      </div>
    );
  }

  const unreadCount = items.filter((i) => !i.read).length;

  const handleMarkAll = async () => {
    try {
      await markAllMemberNotificationsRead(email);
      setItems((prev) => prev.map((item) => ({ ...item, read: true })));
      onUnreadCountChange?.(0);
    } catch (err) {
      console.error("Failed to mark all notifications read:", err);
    }
  };

  return (
    <div className="space-y-3">
      {unreadCount > 0 && (
        <div className="flex items-center justify-between gap-2 pb-1">
          <span className="text-xs font-semibold text-[#5B7083]">
            {unreadCount} unread notification{unreadCount === 1 ? "" : "s"}
          </span>
          <button
            type="button"
            onClick={() => void handleMarkAll()}
            className="focus-ring inline-flex items-center gap-1 rounded-lg border border-[#D7E3EC] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0B2E59] hover:bg-[#EEF4F8]"
          >
            <CheckCheck className="h-3.5 w-3.5 text-[#00A7A0]" aria-hidden="true" />
            Mark all read
          </button>
        </div>
      )}
      {items.map((item) => {
        const isReminder = item.type === "workshop_reminder";
        const isWorkshop = item.type.startsWith("workshop_");
        return (
          <article
            key={item.id}
            className={`rounded-xl border p-4 transition-colors ${
              item.read
                ? "border-[#D7E3EC] bg-white"
                : isReminder
                  ? "border-amber-300 bg-amber-50/70"
                  : "border-[#8ED8D2] bg-[#E4F8F6]/45"
            }`}
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {isReminder ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-200/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-900">
                      <BellRing className="h-3 w-3" aria-hidden="true" />
                      Reminder
                    </span>
                  ) : isWorkshop ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E4F8F6] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#006B6E]">
                      <CalendarDays className="h-3 w-3" aria-hidden="true" />
                      Workshop
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF4F8] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#0B2E59]">
                      Update
                    </span>
                  )}
                  <span className="text-[11px] text-[#5B7083]">
                    {new Date(item.created_at).toLocaleString("en-IN", {
                      day: "numeric",
                      month: "short",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <h4 className="mt-1.5 text-sm font-bold text-[#0B2E59]">{item.title}</h4>
                <p className="mt-1 text-xs leading-relaxed text-[#42576A]">{item.message}</p>
                {item.type === "workshop_announcement" && (
                  <Link
                    to="/news-events"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#008F8A] hover:underline"
                  >
                    View &amp; Register on News &amp; Events →
                  </Link>
                )}
              </div>

              {!item.read && (
                <button
                  type="button"
                  onClick={() => void handleMarkRead(item.id)}
                  className="focus-ring inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#D7E3EC] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0B2E59] hover:bg-[#EEF4F8]"
                >
                  <Check className="h-3 w-3 text-[#00A7A0]" aria-hidden="true" />
                  Mark read
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
