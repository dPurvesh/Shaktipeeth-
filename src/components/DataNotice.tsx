import { ShieldCheck } from "lucide-react";

export function DataNotice() {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-[#DED8CB] bg-[#FCFAF6] p-4 text-xs text-[#6F7068] leading-relaxed">
      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#52685A]" aria-hidden="true" />
      <p>
        Patient and institutional data is strictly protected under Indian Digital Personal Data Protection standards. Records are encrypted and access-controlled for clinical trial matching only.
      </p>
    </div>
  );
}
