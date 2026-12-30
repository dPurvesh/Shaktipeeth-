export type WorkshopMemberRole = "Doctor" | "Patient" | "Patient Advocate";
export type WorkshopMode = "Online" | "In-person" | "Hybrid";
export type WorkshopStatus = "draft" | "pending" | "published" | "rejected" | "completed";
export type AttendeeListAccess = "none" | "requested" | "granted" | "denied";

export interface AudiencePreset {
  id: string;
  label: string;
  shortLabel: string;
  roles: WorkshopMemberRole[];
}

export const AUDIENCE_PRESETS: AudiencePreset[] = [
  { id: "doctors", label: "Doctors only", shortLabel: "Doctors only", roles: ["Doctor"] },
  {
    id: "advocates",
    label: "Patient Advocates only",
    shortLabel: "Advocates only",
    roles: ["Patient Advocate"],
  },
  {
    id: "patients_advocates",
    label: "Patients & Patient Advocates",
    shortLabel: "Patients & Advocates",
    roles: ["Patient", "Patient Advocate"],
  },
  {
    id: "patients_doctors",
    label: "Patients & Doctors",
    shortLabel: "Patients & Doctors",
    roles: ["Patient", "Doctor"],
  },
  {
    id: "doctors_advocates",
    label: "Doctors & Patient Advocates",
    shortLabel: "Doctors & Advocates",
    roles: ["Doctor", "Patient Advocate"],
  },
  {
    id: "all",
    label: "All Members (Doctors, Patients & Advocates)",
    shortLabel: "All Members",
    roles: ["Doctor", "Patient", "Patient Advocate"],
  },
];

export function formatAudienceLabel(roles?: string[] | null): string {
  if (!roles || roles.length === 0) return "All Members";
  const sorted = [...roles].sort().join("|");
  const match = AUDIENCE_PRESETS.find((preset) => [...preset.roles].sort().join("|") === sorted);
  return match ? match.shortLabel : roles.join(", ");
}

export function getAudiencePresetId(roles?: string[] | null): string {
  if (!roles || roles.length === 0) return "all";
  const sorted = [...roles].sort().join("|");
  return AUDIENCE_PRESETS.find((preset) => [...preset.roles].sort().join("|") === sorted)?.id ?? "all";
}

export function formatWorkshopDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Date TBD";
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function isWorkshopPast(iso: string, durationMinutes = 60): boolean {
  const end = new Date(iso).getTime() + durationMinutes * 60 * 1000;
  return Number.isFinite(end) && end < Date.now();
}

export function exportAttendeesCsv(
  title: string,
  attendees: Array<{
    name: string;
    email: string;
    organization: string | null;
    participant_role: string | null;
    created_at: string | null;
  }>,
) {
  const escapeCell = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const header = ["Name", "Email", "Organization", "Role", "Registered At"];
  const rows = attendees.map((row) => [
    row.name || "",
    row.email || "",
    row.organization || "",
    row.participant_role || "",
    row.created_at ? new Date(row.created_at).toLocaleString("en-IN") : "",
  ]);
  const csv = [header, ...rows].map((cols) => cols.map(escapeCell).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const safeName = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "workshop";
  link.href = url;
  link.download = `${safeName}-attendees.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
