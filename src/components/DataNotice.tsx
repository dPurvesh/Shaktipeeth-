import { ShieldCheck } from "lucide-react";

export function DataNotice() {
  return (
    <div className="contrast-panel flex gap-3 rounded-md border border-teal/20 bg-teal/10 p-4 text-sm text-slate-800">
      <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-teal" aria-hidden="true" />
      <p>
        Your data is secure and will only be used for matching you with relevant clinical trials. Participation is voluntary,
        and you may withdraw consent at any time.
      </p>
    </div>
  );
}
