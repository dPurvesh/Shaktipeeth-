import { ArrowRight, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import type { Trial } from "../types";
import { StatusBadge } from "./StatusBadge";

export function TrialCard({ trial }: { trial: Trial }) {
  return (
    <article className="group flex h-full flex-col rounded-xl border border-[#D7E3EC] bg-white p-5 shadow-subtle transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B7D0DD] hover:shadow-card">
      <div className="mb-3.5 flex flex-wrap items-center gap-2">
        <StatusBadge status={trial.status} />
        <span className="rounded-full border border-[#D7E3EC]/80 bg-[#EEF7F8] px-2.5 py-0.5 text-xs font-medium text-[#0B2E59]">
          {trial.phase}
        </span>
        <span className="rounded-full border border-[#D7E3EC] bg-[#F5F9FC] px-2.5 py-0.5 text-xs font-medium text-[#5B7083]">
          {trial.sponsorType}
        </span>
      </div>

      <h3 className="text-base font-bold leading-snug text-[#0B2E59] tracking-tight group-hover:text-[#008F8A] transition-colors">
        <Link to={`/clinical-trials/${trial.id}`} className="focus-ring rounded">
          {trial.title}
        </Link>
      </h3>

      <p className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-[#5B7083]">
        <MapPin className="h-3.5 w-3.5 text-[#008F8A]" aria-hidden="true" />
        <span>{trial.location}, {trial.state}</span>
      </p>

      <p className="mt-3 flex-1 text-xs text-[#42576A] leading-relaxed line-clamp-3">
        {trial.description}
      </p>

      <div className="mt-5 pt-3 border-t border-[#E5EEF4] flex items-center justify-between">
        <span className="text-[11px] font-medium text-[#8DA1B2]">
          {trial.area}
        </span>
        <Link
          to={`/clinical-trials/${trial.id}`}
          className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-[#D7E3EC] bg-[#F5F9FC] px-3 py-1.5 text-xs font-semibold text-[#0B2E59] transition-all hover:bg-[#0B2E59] hover:text-[#FFFFFF] hover:border-[#0B2E59]"
        >
          <span>View Protocol</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
