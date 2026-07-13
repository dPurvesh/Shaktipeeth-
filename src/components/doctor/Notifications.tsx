import { Bell, Info } from "lucide-react";
import { useEffect, useState } from "react";
import { fetchDoctorPatientConnections, fetchDoctorConsentRequests } from "../../lib/supabaseApi";
import { useApp } from "../../context/AppContext";

export function Notifications() {
  const { user } = useApp();
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user) return;
      try {
        const conns = await fetchDoctorPatientConnections(user.email);
        const consents = await fetchDoctorConsentRequests(user.email);
        
        if (!active) return;
        const items = [];
        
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

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
        <Bell className="h-6 w-6 text-teal" />
        <h2 className="text-xl font-bold text-navy">System Notifications</h2>
      </div>

      <div className="space-y-3">
        {notifications.map((notif) => (
          <div key={notif.id} className={`flex gap-4 p-4 rounded-md border ${notif.read ? 'bg-white border-slate-200' : 'bg-teal/5 border-teal/30'}`}>
            <div className="mt-1">
              <Info className={`h-5 w-5 ${notif.read ? 'text-slate-400' : 'text-teal'}`} />
            </div>
            <div className="flex-1">
              <h3 className={`text-base font-bold ${notif.read ? 'text-slate-700' : 'text-navy'}`}>{notif.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{notif.message}</p>
              <p className="mt-2 text-xs font-medium text-slate-400">{notif.time}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
