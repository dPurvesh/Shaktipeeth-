import { Link } from "react-router-dom";

export function Logo({ compact = false, inverse = false }: { compact?: boolean; inverse?: boolean }) {
  return (
    <Link to="/" className="focus-ring group flex items-center gap-3 rounded-lg" aria-label="Shaktipeeth home">
      <span className={`relative grid h-10 w-10 shrink-0 place-items-center rounded-xl transition-all duration-200 ${
        inverse ? "bg-[#2A2C28] border border-white/10" : "bg-[#FCFAF6] border border-[#DED8CB] shadow-subtle group-hover:border-[#CFC7B7]"
      }`}>
        <svg viewBox="0 0 40 40" aria-hidden="true" className="h-6 w-6">
          {/* Minimalist medical consortium emblem: intersecting leaves/crests of scientific care */}
          <path
            d="M20 6C13.5 12 11 18.5 12 25C15 25.5 18 24 20 20C22 24 25 25.5 28 25C29 18.5 26.5 12 20 6Z"
            fill={inverse ? "#EAEFEA" : "#52685A"}
          />
          <path
            d="M20 20C17 25 14 29 15 34C18 34 20 31 20 27C20 31 22 34 25 34C26 29 23 25 20 20Z"
            fill={inverse ? "#B88648" : "#8C6A3C"}
          />
          <circle cx="20" cy="19" r="1.75" fill={inverse ? "#FCFAF6" : "#242522"} />
        </svg>
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className={`block text-[15px] font-bold tracking-tight ${inverse ? "text-[#FCFAF6]" : "text-[#242522]"}`}>
            Shaktipeeth
          </span>
          <span className={`block text-[10px] font-semibold uppercase tracking-wider ${inverse ? "text-[#D3DDD5]" : "text-[#52685A]"}`}>
            Clinical Trial Consortium
          </span>
        </span>
      )}
    </Link>
  );
}
