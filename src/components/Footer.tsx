import { Linkedin, Mail, MapPin, Phone, Twitter } from "lucide-react";
import { Link } from "react-router-dom";
import { navItems, organization } from "../data";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="bg-navy text-white">
      <div className="container-page grid gap-10 py-12 lg:grid-cols-[1.2fr_1fr_1fr]">
        <div>
          <Logo inverse />
          <p className="mt-5 max-w-md text-slate-200">
            {organization} connects clinical research stakeholders to accelerate ethical, high-quality, patient-centered trials
            across India.
          </p>
          <div className="mt-5 flex gap-3">
            {[
              { label: "LinkedIn", icon: Linkedin },
              { label: "Twitter", icon: Twitter },
              { label: "Email", icon: Mail },
            ].map(({ label, icon: Icon }) => (
              <a key={label} href="mailto:contact@shaktipeethtrials.org" className="focus-ring rounded-md bg-white/10 p-2 hover:bg-teal" aria-label={label}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
        <div>
          <h2 className="text-lg font-bold">Navigate</h2>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {navItems.map((item) => (
              <Link key={item.href} to={item.href} className="contrast-link focus-ring rounded-md py-1 text-slate-200 hover:text-gold text-sm">
                {item.label}
              </Link>
            ))}
            <Link to="/resources" className="contrast-link focus-ring rounded-md py-1 text-slate-200 hover:text-gold text-sm">
              Resources
            </Link>
            <Link to="/news-events" className="contrast-link focus-ring rounded-md py-1 text-slate-200 hover:text-gold text-sm">
              News & Events
            </Link>
            <Link to="/privacy-policy" className="contrast-link focus-ring rounded-md py-1 text-slate-200 hover:text-gold text-sm">
              Privacy Policy
            </Link>
            <Link to="/terms" className="contrast-link focus-ring rounded-md py-1 text-slate-200 hover:text-gold text-sm">
              Terms of Use
            </Link>
          </div>
        </div>
        <div>
          <h2 className="text-lg font-bold">Contact</h2>
          <address className="mt-4 space-y-3 not-italic text-slate-200">
            <p className="flex gap-3">
              <MapPin className="mt-1 h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
              National Clinical Research Coordination Office, Mumbai, India
            </p>
            <p className="flex gap-3">
              <Mail className="mt-1 h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
              contact@shaktipeethtrials.org
            </p>
            <p className="flex gap-3">
              <Phone className="mt-1 h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
              +91 22 4000 1800
            </p>
          </address>
        </div>
      </div>
      <div className="border-t border-white/10 py-4">
        <div className="container-page text-sm text-slate-300">
          © 2026 Shaktipeeth: Clinical Trial Consortium India. Clinical information on this website is not a substitute for
          medical advice from your treating doctor.
        </div>
      </div>
    </footer>
  );
}
