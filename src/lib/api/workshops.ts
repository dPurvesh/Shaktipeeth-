import type {
  AttendeeListAccess,
  WorkshopMemberRole,
  WorkshopMode,
  WorkshopStatus,
} from "../../constants/workshops";
import { supabase } from "../supabase";
import { assertSupabase } from "./shared";

export interface WorkshopRecord {
  id: string;
  title: string;
  tagline: string;
  description: string;
  event_date: string;
  image_url: string;
  status: WorkshopStatus;
  hospital_name: string | null;
  host_speaker: string | null;
  proposed_by_email: string | null;
  proposed_by_user_id: string | null;
  duration_minutes: number;
  max_participants: number | null;
  mode: WorkshopMode;
  venue: string | null;
  allowed_roles: WorkshopMemberRole[];
  rejection_reason: string | null;
  attendee_list_access: AttendeeListAccess;
  attendee_list_request_note: string | null;
  approved_at: string | null;
  created_at: string;
  registered_count?: number;
  meeting_link?: string | null;
  host_notes?: string | null;
}

export interface WorkshopProposalPayload {
  title: string;
  tagline: string;
  description: string;
  eventDate: string;
  durationMinutes: number;
  maxParticipants: number | null;
  mode: WorkshopMode;
  venue?: string;
  meetingLink?: string;
  hostNotes?: string;
  hospitalName: string;
  hostSpeaker: string;
  allowedRoles: WorkshopMemberRole[];
  imageUrl?: string;
}

export interface WorkshopAttendee {
  id: string;
  name: string;
  email: string;
  organization: string | null;
  participant_role: string | null;
  created_at: string | null;
}

export interface MemberNotification {
  id: string;
  recipient_email: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  created_at: string;
}

export async function fetchWorkshopRegistrationCounts(): Promise<Record<string, number>> {
  const client = supabase;
  if (!client) return {};
  const { data, error } = await client.rpc("get_workshop_registration_counts");
  if (error || !data) {
    console.error("Unable to fetch workshop counts:", error);
    return {};
  }
  const map: Record<string, number> = {};
  for (const row of data as Array<{ event_id: string; registered_count: number }>) {
    map[row.event_id] = Number(row.registered_count || 0);
  }
  return map;
}

export async function fetchPublicWorkshops(): Promise<WorkshopRecord[]> {
  const client = supabase;
  if (!client) return [];
  const [{ data, error }, counts] = await Promise.all([
    client
      .from("consortium_events")
      .select(
        "id, title, tagline, description, event_date, image_url, status, hospital_name, host_speaker, proposed_by_email, proposed_by_user_id, duration_minutes, max_participants, mode, venue, allowed_roles, rejection_reason, attendee_list_access, attendee_list_request_note, approved_at, created_at",
      )
      .in("status", ["published", "completed"])
      .order("event_date", { ascending: true }),
    fetchWorkshopRegistrationCounts(),
  ]);
  if (error) {
    console.error("Unable to fetch workshops:", error);
    return [];
  }
  return ((data || []) as WorkshopRecord[]).map((row) => ({
    ...row,
    registered_count: counts[row.id] ?? 0,
  }));
}

export async function fetchAllWorkshopsForAdmin(): Promise<WorkshopRecord[]> {
  const client = assertSupabase();
  const [{ data, error }, counts, { data: privateRows }] = await Promise.all([
    client
      .from("consortium_events")
      .select(
        "id, title, tagline, description, event_date, image_url, status, hospital_name, host_speaker, proposed_by_email, proposed_by_user_id, duration_minutes, max_participants, mode, venue, allowed_roles, rejection_reason, attendee_list_access, attendee_list_request_note, approved_at, created_at",
      )
      .order("event_date", { ascending: false }),
    fetchWorkshopRegistrationCounts(),
    client.from("workshop_private_details").select("event_id, meeting_link, host_notes"),
  ]);
  if (error) throw error;
  const privateMap = new Map<string, { meeting_link: string | null; host_notes: string | null }>();
  for (const row of (privateRows || []) as Array<{ event_id: string; meeting_link: string | null; host_notes: string | null }>) {
    privateMap.set(row.event_id, { meeting_link: row.meeting_link, host_notes: row.host_notes });
  }
  return ((data || []) as WorkshopRecord[]).map((row) => ({
    ...row,
    registered_count: counts[row.id] ?? 0,
    meeting_link: privateMap.get(row.id)?.meeting_link ?? null,
    host_notes: privateMap.get(row.id)?.host_notes ?? null,
  }));
}

export async function fetchDoctorProfileForWorkshop(email: string): Promise<{ doctorName: string; hospitalName: string }> {
  const client = assertSupabase();
  const { data } = await client
    .from("doctor_verifications")
    .select("doctor_name, hospital_name")
    .ilike("email", email.trim())
    .eq("status", "Approved")
    .maybeSingle();
  return {
    doctorName: data?.doctor_name || "",
    hospitalName: data?.hospital_name || "",
  };
}

export async function fetchMyHostedWorkshops(): Promise<WorkshopRecord[]> {
  const client = assertSupabase();
  const { data: userData } = await client.auth.getUser();
  const uid = userData.user?.id;
  const email = (userData.user?.email || "").toLowerCase();
  if (!uid) return [];

  const [{ data, error }, counts, { data: privateRows }] = await Promise.all([
    client
      .from("consortium_events")
      .select(
        "id, title, tagline, description, event_date, image_url, status, hospital_name, host_speaker, proposed_by_email, proposed_by_user_id, duration_minutes, max_participants, mode, venue, allowed_roles, rejection_reason, attendee_list_access, attendee_list_request_note, approved_at, created_at",
      )
      .or(`proposed_by_user_id.eq.${uid},proposed_by_email.ilike.${email}`)
      .order("created_at", { ascending: false }),
    fetchWorkshopRegistrationCounts(),
    client.from("workshop_private_details").select("event_id, meeting_link, host_notes"),
  ]);
  if (error) throw error;
  const privateMap = new Map<string, { meeting_link: string | null; host_notes: string | null }>();
  for (const row of (privateRows || []) as Array<{ event_id: string; meeting_link: string | null; host_notes: string | null }>) {
    privateMap.set(row.event_id, { meeting_link: row.meeting_link, host_notes: row.host_notes });
  }
  return ((data || []) as WorkshopRecord[]).map((row) => ({
    ...row,
    registered_count: counts[row.id] ?? 0,
    meeting_link: privateMap.get(row.id)?.meeting_link ?? null,
    host_notes: privateMap.get(row.id)?.host_notes ?? null,
  }));
}

export async function createWorkshopProposal(
  payload: WorkshopProposalPayload,
  options?: { asAdmin?: boolean },
): Promise<WorkshopRecord & { notifiedCount?: number }> {
  const client = assertSupabase();
  const { data: userData } = await client.auth.getUser();
  const uid = userData.user?.id ?? null;
  const email = (userData.user?.email || "").toLowerCase();

  const { data: event, error } = await client
    .from("consortium_events")
    .insert({
      title: payload.title.trim(),
      tagline: payload.tagline.trim(),
      description: payload.description.trim(),
      event_date: new Date(payload.eventDate).toISOString(),
      image_url: payload.imageUrl || "",
      status: "pending",
      hospital_name: payload.hospitalName.trim() || null,
      host_speaker: payload.hostSpeaker.trim() || null,
      proposed_by_email: email || null,
      proposed_by_user_id: uid,
      duration_minutes: payload.durationMinutes,
      max_participants: payload.maxParticipants,
      mode: payload.mode,
      venue: payload.venue?.trim() || null,
      allowed_roles: payload.allowedRoles,
      attendee_list_access: "none",
    })
    .select("*")
    .single();

  if (error) throw error;

  if (payload.meetingLink?.trim() || payload.hostNotes?.trim()) {
    const { error: privErr } = await client.from("workshop_private_details").insert({
      event_id: event.id,
      meeting_link: payload.meetingLink?.trim() || null,
      host_notes: payload.hostNotes?.trim() || null,
    });
    if (privErr) {
      console.error("Failed to save private workshop link:", privErr);
    }
  }

  let notifiedCount = 0;
  if (options?.asAdmin) {
    // Route Admin-created workshops through admin_review_workshop() so eligible members are notified!
    notifiedCount = await adminReviewWorkshop(event.id, "approve");
    return { ...(event as WorkshopRecord), status: "published", notifiedCount };
  }

  return event as WorkshopRecord;
}

export async function fetchMyRegisteredEventIds(): Promise<string[]> {
  const client = supabase;
  if (!client) return [];
  const { data: sessionData } = await client.auth.getSession();
  if (!sessionData.session) return [];
  const { data, error } = await client.rpc("get_my_registered_event_ids");
  if (error || !data) return [];
  return (data as Array<{ event_id: string }>).map((row) => row.event_id);
}

export async function fetchCurrentMemberRole(): Promise<WorkshopMemberRole | null> {
  const client = supabase;
  if (!client) return null;
  const { data: sessionData } = await client.auth.getSession();
  if (!sessionData.session) return null;
  const { data, error } = await client.rpc("current_member_role");
  if (error || !data) return null;
  return data as WorkshopMemberRole;
}

export async function registerForWorkshop(payload: {
  eventId: string;
  name: string;
  organization: string;
  consent: boolean;
}): Promise<string> {
  const client = assertSupabase();
  const { data, error } = await client.rpc("register_for_workshop", {
    p_event_id: payload.eventId,
    p_name: payload.name.trim(),
    p_organization: payload.organization.trim(),
    p_consent: payload.consent,
  });
  if (error) throw error;
  return String(data);
}

export async function requestWorkshopAttendeeList(eventId: string, note?: string): Promise<void> {
  const client = assertSupabase();
  const { error } = await client.rpc("request_workshop_attendee_list", {
    p_event_id: eventId,
    p_note: note?.trim() || null,
  });
  if (error) throw error;
}

export async function adminReviewWorkshop(
  eventId: string,
  decision: "approve" | "reject" | "complete",
  reason?: string,
): Promise<number> {
  const client = assertSupabase();
  const { data, error } = await client.rpc("admin_review_workshop", {
    p_event_id: eventId,
    p_decision: decision,
    p_reason: reason?.trim() || null,
  });
  if (error) throw error;
  return Number(data || 0);
}

export async function adminDecideAttendeeListAccess(eventId: string, grant: boolean): Promise<void> {
  const client = assertSupabase();
  const { error } = await client.rpc("admin_decide_attendee_list_access", {
    p_event_id: eventId,
    p_grant: grant,
  });
  if (error) throw error;
}

export async function fetchWorkshopAttendees(eventId: string): Promise<WorkshopAttendee[]> {
  const client = assertSupabase();
  const { data, error } = await client.rpc("get_workshop_attendees", {
    p_event_id: eventId,
  });
  if (error) throw error;
  return (data || []) as WorkshopAttendee[];
}

export async function deleteWorkshop(eventId: string): Promise<void> {
  const client = assertSupabase();
  const { error } = await client.from("consortium_events").delete().eq("id", eventId);
  if (error) throw error;
}

export async function fetchMemberNotifications(email: string): Promise<MemberNotification[]> {
  const client = assertSupabase();
  const { data, error } = await client
    .from("notifications")
    .select("id, recipient_email, type, title, message, read, created_at")
    .ilike("recipient_email", email.trim())
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data || []) as MemberNotification[];
}

export async function markMemberNotificationRead(id: string): Promise<void> {
  const client = assertSupabase();
  const { error } = await client.from("notifications").update({ read: true }).eq("id", id);
  if (error) throw error;
}

export async function markAllMemberNotificationsRead(email: string): Promise<void> {
  const client = assertSupabase();
  const { error } = await client
    .from("notifications")
    .update({ read: true })
    .ilike("recipient_email", email.trim())
    .eq("read", false);
  if (error) throw error;
}

export async function fetchUnreadNotificationsCount(email: string): Promise<number> {
  const client = supabase;
  if (!client || !email.trim()) return 0;
  const { count, error } = await client
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .ilike("recipient_email", email.trim())
    .eq("read", false);
  if (error) return 0;
  return count ?? 0;
}

export async function adminSendWorkshopReminder(
  eventId: string,
  message?: string,
  includeMeetingLink = false,
): Promise<number> {
  const client = assertSupabase();
  const { data, error } = await client.rpc("admin_send_workshop_reminder", {
    p_event_id: eventId,
    p_message: message?.trim() || null,
    p_include_meeting_link: includeMeetingLink,
  });
  if (error) throw error;
  return Number(data || 0);
}
