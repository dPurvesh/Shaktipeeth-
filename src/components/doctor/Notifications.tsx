import { Bell, Info, CheckCheck, FlaskConical } from "lucide-react";
import { useEffect, useState } from "react";
import { fetchApplicantSubmissions, fetchDoctorPatientConnections, fetchDoctorConsentRequests, fetchDoctorCroInvitations, respondToCroDoctorInvitation, fetchDoctorNotifications } from "../../lib/supabaseApi";
import { useApp } from "../../context/AppContext";

interface NotificationsProps {
  onNavigateOpportunity?: (collabId: string) => void;
}

export function Notifications({ onNavigateOpportunity }: NotificationsProps = {}) {
  const { user } = useApp();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user) return;
      try {
        const conns = await fetchDoctorPatientConnections(user.email);
        const [consents, applications, croInvitations, dbNotifications] = await Promise.all([
          fetchDoctorConsentRequests(user.email),
          fetchApplicantSubmissions(user.email),
          fetchDoctorCroInvitations(user.email),
          fetchDoctorNotifications(user.email),
        ]);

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

        for (const application of applications) {
          if (application.status === "Pending Pharma Acceptance") {
            items.push({ id: `app_admin_${application.id}`, title: "Clinical suitability approved", message: `${application.patientName}'s application for ${application.trialTitle} passed final Admin clinical review and is awaiting Pharma's formal acceptance.`, time: new Date(application.createdAt).toLocaleDateString(), read: false });
          } else if (application.status === "Accepted") {
            items.push({ id: `app_approved_${application.id}`, title: "Trial application approved", message: `${application.patientName}'s application for ${application.trialTitle} has been approved by the Pharma sponsor.`, time: new Date(application.createdAt).toLocaleDateString(), read: false });
          } else if (application.status.startsWith("Rejected")) {
            items.push({ id: `app_rejected_${application.id}`, title: "Trial application not approved", message: `${application.patientName}'s application for ${application.trialTitle} was not approved.`, time: new Date(application.createdAt).toLocaleDateString(), read: false });
          }
        }

        for (const invitation of croInvitations) {
          items.push({ id: `cro_${invitation.id}`, title: "Principal Investigator invitation", message: `${invitation.cro_verifications?.company_name || "A CRO"} invited you to join ${invitation.trials?.title || "a trial"} as Principal Investigator.`, time: new Date(invitation.created_at).toLocaleDateString(), read: false, croInvitation: invitation });
        }

        for (const n of dbNotifications) {
          items.push({
            id: `db_${n.id}`,
            title: n.title,
            message: n.message,
            time: n.created_at ? new Date(n.created_at).toLocaleDateString() : "Recent",
            read: n.read || false,
            relatedCollaborationId: n.related_collaboration_id,
          });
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

  async function respondToInvitation(notification: any, accepted: boolean) {
    try {
      await respondToCroDoctorInvitation(notification.croInvitation, accepted);
      setNotifications((current) => current.filter((item) => item.id !== notification.id));
    } catch (error) {
      console.error(error);
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between border-b border-[#DED8CB] pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#52685A]/10 text-[#52685A]">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-serif font-semibold text-[#242522]">
              System Notifications
              {unreadCount > 0 && (
                <span className="ml-2 inline-flex items-center justify-center rounded-full bg-[#52685A] px-2 py-0.5 text-[11px] font-semibold text-white">
                  {unreadCount}
                </span>
              )}
            </h2>
            <p className="text-xs text-[#6F7068]">Connection updates, consent status, and consortium alerts</p>
          </div>
        </div>
        {/* Bug #11 fix: mark all read button */}
        {unreadCount > 0 && (
          <button
            onClick={markAllRead}
            className="flex items-center gap-1.5 text-xs font-semibold text-[#52685A] hover:text-[#242522] transition"
          >
            <CheckCheck className="h-4 w-4" />
            Mark all read
          </button>
        )}
      </div>

      {/* Bug #12 fix: show empty state */}
      {notifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-[#DED8CB] bg-[#FCFAF6] py-16 text-center shadow-sm">
          <Bell className="h-10 w-10 text-[#6F7068]/40 mb-3" />
          <p className="text-base font-medium text-[#242522]">No notifications yet</p>
          <p className="mt-1 text-xs text-[#6F7068]">You'll see alerts here for connection requests, consent updates, and expiring consents.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((notif) => {
            const read = isRead(notif);
            return (
              <div
                key={notif.id}
                className={`flex gap-4 p-4 rounded-xl border transition ${read ? 'bg-[#FCFAF6] border-[#DED8CB]' : 'bg-[#FAF8F5] border-[#52685A]/30'}`}
              >
                <div className="mt-1 shrink-0">
                  <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${read ? 'bg-[#EEEAE0] text-[#6F7068]' : 'bg-[#52685A]/10 text-[#52685A]'}`}>
                    <Info className="h-4 w-4" />
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className={`text-sm font-semibold ${read ? 'text-[#6F7068]' : 'text-[#242522]'}`}>{notif.title}</h3>
                  <p className="mt-1 text-xs text-[#6F7068] leading-relaxed">{notif.message}</p>
                  <p className="mt-2 text-[11px] font-medium text-[#6F7068]/60">{notif.time}</p>
                  {notif.relatedCollaborationId && onNavigateOpportunity && (
                    <div className="mt-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          markRead(notif.id);
                          onNavigateOpportunity(notif.relatedCollaborationId);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#52685A]/10 border border-[#52685A]/25 px-3 py-1.5 text-xs font-semibold text-[#52685A] hover:bg-[#52685A] hover:text-white transition-colors shadow-2xs"
                      >
                        <FlaskConical className="h-3.5 w-3.5" />
                        View Research Opportunity →
                      </button>
                    </div>
                  )}
                  {notif.croInvitation && (
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => void respondToInvitation(notif, false)}
                        className="rounded-lg border border-[#A64B44]/30 bg-[#A64B44]/10 px-3 py-1 text-xs font-semibold text-[#A64B44] hover:bg-[#A64B44]/20 transition-colors"
                      >
                        Decline
                      </button>
                      <button
                        type="button"
                        onClick={() => void respondToInvitation(notif, true)}
                        className="rounded-lg bg-[#52685A] px-3 py-1 text-xs font-semibold text-white hover:bg-[#43554A] transition-colors"
                      >
                        Accept as PI
                      </button>
                    </div>
                  )}
                </div>
                {/* Bug #11 fix: per-notification mark as read button */}
                {!read && (
                  <button
                    onClick={() => markRead(notif.id)}
                    className="shrink-0 self-start text-xs font-semibold text-[#6F7068] hover:text-[#52685A] transition mt-1"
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
