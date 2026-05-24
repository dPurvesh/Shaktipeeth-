import { ArrowRight, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import type { Trial } from "../types";
import { StatusBadge } from "./StatusBadge";

export function TrialCard({ trial }: { trial: Trial }) {
  return (
    <article className="contrast-panel flex h-full flex-col rounded-md border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-soft">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <StatusBadge status={trial.status} />
        <span className="rounded-full bg-navy/5 px-3 py-1 text-sm font-semibold text-navy">{trial.phase}</span>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-700">{trial.sponsorType}</span>
      </div>
      <h3 className="text-xl font-bold leading-snug text-navy">{trial.title}</h3>
      <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-slate-600">
        <MapPin className="h-4 w-4 text-teal" aria-hidden="true" />
        {trial.location}, {trial.state}
      </p>
      <p className="mt-4 flex-1 text-slate-700">{trial.description}</p>
      <Link
        to={`/clinical-trials/${trial.id}`}
        className="focus-ring mt-5 inline-flex items-center gap-2 self-start rounded-md bg-navy px-4 py-3 font-bold text-white transition hover:bg-teal"
      >
        View Details
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </article>
  );
}
