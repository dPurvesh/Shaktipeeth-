import { ArrowRight, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import type { Trial } from "../types";
import { StatusBadge } from "./StatusBadge";

export function TrialCard({ trial }: { trial: Trial }) {
  return (
    <article className="group flex h-full flex-col rounded-xl border border-[#DED8CB] bg-[#FCFAF6] p-5 shadow-subtle transition-all duration-200 hover:-translate-y-0.5 hover:border-[#CFC7B7] hover:shadow-card">
      <div className="mb-3.5 flex flex-wrap items-center gap-2">
        <StatusBadge status={trial.status} />
        <span className="rounded-full border border-[#DED8CB]/80 bg-[#EEEAE0] px-2.5 py-0.5 text-xs font-medium text-[#242522]">
          {trial.phase}
        </span>
        <span className="rounded-full border border-[#E2DDD3] bg-[#F6F3EC] px-2.5 py-0.5 text-xs font-medium text-[#6F7068]">
          {trial.sponsorType}
        </span>
      </div>

      <h3 className="text-base font-bold leading-snug text-[#242522] tracking-tight group-hover:text-[#52685A] transition-colors">
        <Link to={`/clinical-trials/${trial.id}`} className="focus-ring rounded">
          {trial.title}
        </Link>
      </h3>

      <p className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-[#6F7068]">
        <MapPin className="h-3.5 w-3.5 text-[#52685A]" aria-hidden="true" />
        <span>{trial.location}, {trial.state}</span>
      </p>

      <p className="mt-3 flex-1 text-xs text-[#55564F] leading-relaxed line-clamp-3">
        {trial.description}
      </p>

      <div className="mt-5 pt-3 border-t border-[#EEEAE0] flex items-center justify-between">
        <span className="text-[11px] font-medium text-[#8C9087]">
          {trial.area}
        </span>
        <Link
          to={`/clinical-trials/${trial.id}`}
          className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-[#DED8CB] bg-[#F6F3EC] px-3 py-1.5 text-xs font-semibold text-[#242522] transition-all hover:bg-[#242522] hover:text-[#FCFAF6] hover:border-[#242522]"
        >
          <span>View Protocol</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
