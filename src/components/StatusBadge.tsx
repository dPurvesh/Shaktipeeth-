import type { TrialStatus } from "../types";

const statusStyles: Record<TrialStatus, string> = {
  Recruiting: "bg-teal/10 text-teal ring-teal/20",
  Active: "bg-gold/15 text-amber-800 ring-gold/30",
  Completed: "bg-slate-100 text-slate-700 ring-slate-200",
};

export function StatusBadge({ status }: { status: TrialStatus }) {
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-bold ring-1 ${statusStyles[status]}`}>
      {status}
    </span>
  );
}
