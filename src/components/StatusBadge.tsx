import type { TrialStatus } from "../types";

const statusConfig: Record<TrialStatus, { bg: string; dot: string }> = {
  Recruiting: {
    bg: "bg-[#E4F8F6] text-[#006B6E] border-[#BDE9E4]",
    dot: "bg-[#00A7A0]",
  },
  Active: {
    bg: "bg-[#FFF7E8] text-[#7A5828] border-[#F2D69E]",
    dot: "bg-[#F0A31A]",
  },
  Completed: {
    bg: "bg-[#EEF7F8] text-[#42576A] border-[#D7E3EC]",
    dot: "bg-[#8C9087]",
  },
};

export function StatusBadge({ status }: { status: TrialStatus }) {
  const config = statusConfig[status] || statusConfig.Recruiting;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${config.bg}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
