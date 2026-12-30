import { Contrast, Mail, MapPin, Phone } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { navItems, organization } from "../data";
import { Logo } from "./Logo";

export function Footer() {
  const { t } = useTranslation();
  const { highContrast, toggleHighContrast } = useApp();

  return (
    <footer className="relative overflow-hidden bg-[#071F3D] text-white border-t border-[#D7E3EC]/30">
      <div className="container-page relative z-10 grid gap-10 py-14 lg:grid-cols-[1.3fr_1fr_1fr]">
        {/* Left Column: Organization & Overview */}
        <div>
          <Logo inverse />
          <p className="mt-5 max-w-sm text-sm text-[#B7B8B1] leading-relaxed font-normal">
            Connecting clinical research investigators, healthcare institutions, and sponsors to accelerate ethical, patient-centered trials across India.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-[#8DA1B2]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[#7F9F86]" />
              National Clinical Trial Network
            </span>
            <button
              type="button"
              onClick={toggleHighContrast}
              aria-pressed={highContrast}
              className="focus-ring inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-white/85 transition-colors hover:bg-white/15"
            >
              <Contrast className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t("High contrast mode")}</span>
            </button>
          </div>
        </div>

        {/* Center Column: Navigation */}
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#A0A49C]">{t("Consortium Directory")}</h2>
          <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                className="focus-ring rounded py-1 text-sm text-[#D7DAD3] transition-colors hover:text-white"
              >
                {t(item.label)}
              </Link>
            ))}
            <Link to="/express-interest" className="focus-ring rounded py-1 text-sm text-[#D7DAD3] transition-colors hover:text-white">
              {t("Express Interest")}
            </Link>
            <Link to="/privacy-policy" className="focus-ring rounded py-1 text-sm text-[#D7DAD3] transition-colors hover:text-white">
              {t("Privacy policy")}
            </Link>
            <Link to="/terms" className="focus-ring rounded py-1 text-sm text-[#D7DAD3] transition-colors hover:text-white">
              {t("Terms of use")}
            </Link>
          </div>
        </div>

        {/* Right Column: Contact & Regulatory Info */}
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#A0A49C]">{t("Secretariat & Inquiries")}</h2>
          <address className="mt-4 space-y-3 not-italic text-sm text-[#D7DAD3]">
            <p className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#8C9E92]" aria-hidden="true" />
              <span>National Clinical Research Office, Mumbai, India</span>
            </p>
            <p className="flex items-center gap-3">
              <Mail className="h-4 w-4 shrink-0 text-[#8C9E92]" aria-hidden="true" />
              <a href="mailto:contact@shaktipeethtrials.org" className="focus-ring underline-offset-4 hover:underline text-white">
                contact@shaktipeethtrials.org
              </a>
            </p>
            <p className="flex items-center gap-3">
              <Phone className="h-4 w-4 shrink-0 text-[#8C9E92]" aria-hidden="true" />
              <a href="tel:+912240001800" className="focus-ring underline-offset-4 hover:underline text-white">
                +91 22 4000 1800
              </a>
            </p>
          </address>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="relative z-10 border-t border-white/10 py-5">
        <div className="container-page flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-[#8DA1B2]">
          <p>© {new Date().getFullYear()} {organization}. All rights reserved.</p>
          <p className="max-w-md text-left sm:text-right">
            Clinical research information provided on this platform is for educational and matching purposes only and does not constitute medical advice.
          </p>
        </div>
      </div>
    </footer>
  );
}
