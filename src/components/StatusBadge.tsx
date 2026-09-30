import type { TrialStatus } from "../types";

const statusConfig: Record<TrialStatus, { bg: string; dot: string }> = {
  Recruiting: {
    bg: "bg-[#EAEFEA] text-[#3B4F42] border-[#C8D6CC]",
    dot: "bg-[#52685A]",
  },
  Active: {
    bg: "bg-[#F7EFE3] text-[#7A5828] border-[#E5D2BA]",
    dot: "bg-[#B88648]",
  },
  Completed: {
    bg: "bg-[#EEEAE0] text-[#55564F] border-[#DED8CB]",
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
