import { Linkedin, Mail, MapPin, Phone, Twitter } from "lucide-react";
import { Link } from "react-router-dom";
import { navItems, organization } from "../data";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="relative overflow-hidden bg-navy text-white">
      {/* Subtle gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-navy via-[#0e3a5e] to-navy" />
      <div className="absolute top-0 right-0 w-96 h-96 bg-teal/5 rounded-full blur-[120px]" />

      <div className="container-page relative z-10 grid gap-10 py-14 lg:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <Logo inverse />
          <p className="mt-5 max-w-sm text-sm text-slate-400 leading-relaxed">
            Connecting clinical research stakeholders to accelerate ethical, patient-centered trials across India.
          </p>
          <div className="mt-6 flex gap-3">
            {[
              { label: "LinkedIn", icon: Linkedin },
              { label: "Twitter", icon: Twitter },
              { label: "Email", icon: Mail },
            ].map(({ label, icon: Icon }) => (
              <a key={label} href="mailto:contact@shaktipeethtrials.org" className="focus-ring grid h-10 w-10 place-items-center rounded-xl bg-white/5 border border-white/10 hover:bg-teal hover:border-teal transition-all duration-300" aria-label={label}>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
        <div>
          <h2 className="text-sm font-bold uppercase tracking-widest text-slate-400">Navigate</h2>
          <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2">
            {navItems.map((item) => (
              <Link key={item.href} to={item.href} className="focus-ring rounded-md py-1.5 text-sm text-slate-300 hover:text-emerald-300 transition-colors">
                {item.label}
              </Link>
            ))}
            <Link to="/resources" className="focus-ring rounded-md py-1.5 text-sm text-slate-300 hover:text-emerald-300 transition-colors">Resources</Link>
            <Link to="/news-events" className="focus-ring rounded-md py-1.5 text-sm text-slate-300 hover:text-emerald-300 transition-colors">News & Events</Link>
            <Link to="/privacy-policy" className="focus-ring rounded-md py-1.5 text-sm text-slate-300 hover:text-emerald-300 transition-colors">Privacy Policy</Link>
            <Link to="/terms" className="focus-ring rounded-md py-1.5 text-sm text-slate-300 hover:text-emerald-300 transition-colors">Terms of Use</Link>
          </div>
        </div>
        <div>
          <h2 className="text-sm font-bold uppercase tracking-widest text-slate-400">Contact</h2>
          <address className="mt-5 space-y-4 not-italic text-sm text-slate-300">
            <p className="flex gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              National Clinical Research Office, Mumbai, India
            </p>
            <p className="flex gap-3">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              contact@shaktipeethtrials.org
            </p>
            <p className="flex gap-3">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              +91 22 4000 1800
            </p>
          </address>
        </div>
      </div>
      <div className="relative z-10 border-t border-white/5 py-5">
        <div className="container-page text-xs text-slate-500">
          © 2026 {organization}. Clinical information is not a substitute for medical advice.
        </div>
      </div>
    </footer>
  );
}
