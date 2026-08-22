import { Bell, Info, CheckCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { fetchDoctorPatientConnections, fetchDoctorConsentRequests } from "../../lib/supabaseApi";
import { useApp } from "../../context/AppContext";

export function Notifications() {
  const { user } = useApp();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user) return;
      try {
        const conns = await fetchDoctorPatientConnections(user.email);
        const consents = await fetchDoctorConsentRequests(user.email);

        if (!active) return;
        const items: any[] = [];

        // Connections
        for (const c of conns) {
          if (c.status === "Pending") {
            items.push({ id: `conn_${c.id}`, title: "New Connection Request", message: `Patient ${c.patientEmail} has requested to connect with you.`, time: new Date(c.createdAt).toLocaleDateString(), read: false });
          } else if (c.status === "Approved" && c.consentExpiresAt) {
            const daysLeft = (new Date(c.consentExpiresAt).getTime() - Date.now()) / (1000 * 3600 * 24);
            if (daysLeft < 7 && daysLeft > 0) {
              items.push({ id: `exp_${c.id}`, title: "Consent Expiring Soon", message: `Consent for patient ${c.patientEmail} expires in ${Math.ceil(daysLeft)} days.`, time: "Recent", read: false });
            }
          }
        }

        // Consents
        for (const c of consents) {
          if (c.status === "approved") {
            items.push({ id: `cons_${c.id}`, title: "Consent Approved", message: `Patient ${c.patientEmail} approved your consent request for ${c.trialTitle}.`, time: c.givenAt ? new Date(c.givenAt).toLocaleDateString() : "Recent", read: true });
          } else if (c.status === "declined") {
            items.push({ id: `cons_${c.id}`, title: "Consent Declined", message: `Patient ${c.patientEmail} declined your consent request for ${c.trialTitle}.`, time: c.givenAt ? new Date(c.givenAt).toLocaleDateString() : "Recent", read: true });
          }
        }

        setNotifications(items);
      } catch (err) {}
    }
    void load();
    return () => { active = false; };
  }, [user]);

  // Bug #11 fix: mark individual notification as read
  function markRead(id: string) {
    setReadIds(prev => new Set([...prev, id]));
  }

  // Bug #11 fix: mark all as read
  function markAllRead() {
    setReadIds(new Set(notifications.map(n => n.id)));
  }

  const isRead = (n: any) => n.read || readIds.has(n.id);
  const unreadCount = notifications.filter(n => !isRead(n)).length;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <Bell className="h-6 w-6 text-teal" />
          <h2 className="text-xl font-bold text-navy">
            System Notifications
            {unreadCount > 0 && (
              <span className="ml-2 inline-flex items-center justify-center rounded-full bg-teal px-2 py-0.5 text-xs font-bold text-white">
                {unreadCount}
              </span>
            )}
          </h2>
        </div>
        {/* Bug #11 fix: mark all read button */}
        {unreadCount > 0 && (
          <button
            onClick={markAllRead}
            className="flex items-center gap-1.5 text-sm font-bold text-teal hover:text-navy transition"
          >
            <CheckCheck className="h-4 w-4" />
            Mark all read
          </button>
        )}
      </div>

      {/* Bug #12 fix: show empty state */}
      {notifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Bell className="h-12 w-12 text-slate-200 mb-4" />
          <p className="text-lg font-medium text-slate-500">No notifications yet</p>
          <p className="mt-1 text-sm text-slate-400">You'll see alerts here for connection requests, consent updates, and expiring consents.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((notif) => {
            const read = isRead(notif);
            return (
              <div
                key={notif.id}
                className={`flex gap-4 p-4 rounded-md border transition ${read ? 'bg-white border-slate-200' : 'bg-teal/5 border-teal/30'}`}
              >
                <div className="mt-1">
                  <Info className={`h-5 w-5 ${read ? 'text-slate-400' : 'text-teal'}`} />
                </div>
                <div className="flex-1">
                  <h3 className={`text-base font-bold ${read ? 'text-slate-700' : 'text-navy'}`}>{notif.title}</h3>
                  <p className="mt-1 text-sm text-slate-600">{notif.message}</p>
                  <p className="mt-2 text-xs font-medium text-slate-400">{notif.time}</p>
                </div>
                {/* Bug #11 fix: per-notification mark as read button */}
                {!read && (
                  <button
                    onClick={() => markRead(notif.id)}
                    className="shrink-0 self-start text-xs font-bold text-slate-400 hover:text-teal transition mt-1"
                    title="Mark as read"
                  >
                    <CheckCheck className="h-4 w-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
