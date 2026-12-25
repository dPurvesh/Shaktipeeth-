import { Mail, MapPin, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import { organization } from "../data";
import { Logo } from "./Logo";

const SITEMAP_GROUPS = [
  {
    heading: "Explore",
    links: [
      { label: "Home", to: "/" },
      { label: "About Consortium", to: "/about" },
      { label: "Clinical Trials", to: "/clinical-trials" },
      { label: "News & Events", to: "/news-events" },
      { label: "Contact Us", to: "/contact" },
    ],
  },
  {
    heading: "Portals",
    links: [
      { label: "Patient Portal", to: "/patient-portal" },
      { label: "Stakeholder Portal", to: "/stakeholder-portal" },
      { label: "Stakeholder Sign In", to: "/stakeholder-portal/login" },
      { label: "Credential Verification", to: "/stakeholder-portal/verify" },
    ],
  },
  {
    heading: "Network & Guides",
    links: [
      { label: "All Resources", to: "/resources" },
      { label: "For Patients & Families", to: "/resources?audience=patients" },
      { label: "For Investigators", to: "/resources?audience=investigators" },
      { label: "For Sponsors & CROs", to: "/resources?audience=organizations" },
      { label: "Membership", to: "/membership" },
      { label: "Our Partners", to: "/partners" },
    ],
  },
] as const;

export function Footer() {
  return (
    <footer className="relative overflow-hidden bg-[#1E201E] text-[#FCFAF6] border-t border-[#DED8CB]/30">
      <div className="container-page relative z-10 grid gap-10 py-14 lg:grid-cols-[1.2fr_2fr_1fr]">
        {/* Brand & Overview */}
        <div>
          <Logo inverse />
          <p className="mt-5 max-w-xs text-sm text-[#B7B8B1] leading-relaxed font-normal">
            Connecting clinical research investigators, healthcare institutions, and sponsors to accelerate ethical, patient-centered trials across India.
          </p>
          <div className="mt-5 flex items-center gap-3 text-xs text-[#8C9087]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[#7F9F86]" />
              National Clinical Trial Network
            </span>
          </div>
        </div>

        {/* Grouped Sitemap */}
        <div>
          <h2 className="sr-only">Site Map</h2>
          <div className="grid gap-8 sm:grid-cols-3">
            {SITEMAP_GROUPS.map((group) => (
              <div key={group.heading}>
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#A0A49C]">
                  {group.heading}
                </h3>
                <ul className="mt-3.5 space-y-2">
                  {group.links.map((link) => (
                    <li key={link.to}>
                      <Link
                        to={link.to}
                        className="focus-ring inline-block rounded py-0.5 text-xs text-[#D7DAD3] transition-colors hover:text-white"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Secretariat & Contact */}
        <div>
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#A0A49C]">
            Secretariat &amp; Inquiries
          </h3>
          <address className="mt-3.5 space-y-3 not-italic text-xs text-[#D7DAD3]">
            <p className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#8C9E92]" aria-hidden="true" />
              <span className="leading-relaxed">National Clinical Research Office, Mumbai, India</span>
            </p>
            <p className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-[#8C9E92]" aria-hidden="true" />
              <a href="mailto:contact@shaktipeethtrials.org" className="focus-ring underline-offset-4 hover:underline text-[#FCFAF6]">
                contact@shaktipeethtrials.org
              </a>
            </p>
            <p className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-[#8C9E92]" aria-hidden="true" />
              <a href="tel:+912240001800" className="focus-ring underline-offset-4 hover:underline text-[#FCFAF6]">
                +91 22 4000 1800
              </a>
            </p>
          </address>
        </div>
      </div>

      {/* Bottom Legal Bar */}
      <div className="relative z-10 border-t border-white/10 py-5">
        <div className="container-page flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-xs text-[#8C9087]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <p>© {new Date().getFullYear()} {organization}. All rights reserved.</p>
            <span className="hidden sm:inline text-white/20">|</span>
            <Link to="/privacy-policy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-white transition-colors">
              Terms of Use
            </Link>
          </div>
          <p className="max-w-md text-left sm:text-right text-[11px]">
            Information provided on this platform is for educational and matching purposes only and does not constitute medical advice.
          </p>
        </div>
      </div>
    </footer>
  );
}
