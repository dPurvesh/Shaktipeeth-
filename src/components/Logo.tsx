import { Link } from "react-router-dom";

export function Logo({ compact = false, inverse = false }: { compact?: boolean; inverse?: boolean }) {
  return (
    <Link to="/" className="focus-ring flex items-center gap-3 rounded-md" aria-label="Shaktipeeth home">
      <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-md bg-white shadow-sm ring-1 ring-teal/20">
        <svg viewBox="0 0 64 64" aria-hidden="true" className="h-10 w-10">
          <path d="M32 52c-9-8-13-15-12-22 6 1 10 5 12 12 2-7 6-11 12-12 1 7-3 14-12 22Z" fill="#0D9488" />
          <path d="M32 36c-6-6-8-12-6-20 4 2 6 6 6 13 0-7 2-11 6-13 2 8 0 14-6 20Z" fill="#F59E0B" />
          <circle cx="32" cy="17" r="3" fill="#0A2342" />
          <circle cx="18" cy="30" r="2.5" fill="#0A2342" />
          <circle cx="46" cy="30" r="2.5" fill="#0A2342" />
          <path d="M21 30h22M32 20v17" stroke="#0A2342" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className={`block text-base font-bold ${inverse ? "text-white" : "text-navy"}`}>Shaktipeeth</span>
          <span className={`block text-xs font-semibold uppercase tracking-wide ${inverse ? "text-gold" : "text-teal"}`}>
            Clinical Trial Consortium India
          </span>
        </span>
      )}
    </Link>
  );
}
