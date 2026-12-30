import { ShieldCheck } from "lucide-react";

export function DataNotice() {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-[#D7E3EC] bg-white p-4 text-xs text-[#5B7083] leading-relaxed">
      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#008F8A]" aria-hidden="true" />
      <p>
        Patient and institutional data is strictly protected under Indian Digital Personal Data Protection standards. Records are encrypted and access-controlled for clinical trial matching only.
      </p>
    </div>
  );
}
