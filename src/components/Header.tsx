import { Menu, MoonStar, X } from "lucide-react";
import { useState } from "react";
import { NavLink } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { navItems } from "../data";
import { Logo } from "./Logo";

const compactHindiLabels: Record<string, string> = {
  Home: "Home",
  About: "About",
  "Clinical Trials": "Trials",
  "Patient Portal": "Patient",
  "Stakeholder Portal": "Stakeholder",
  Membership: "Membership",
  Resources: "Resources",
  "News & Events": "News",
  Partners: "Partners",
  Contact: "Contact",
};

export function Header() {
  const [open, setOpen] = useState(false);
  const { highContrast, toggleHighContrast, language, setLanguage, user, logout } = useApp();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `focus-ring rounded-md px-3 py-2 text-sm font-bold transition ${
      isActive ? "bg-teal text-white" : "text-slate-700 hover:bg-slate-100 hover:text-navy"
    }`;
  const labelFor = (label: string) => (language === "Hindi" ? compactHindiLabels[label] ?? label : label);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur contrast-surface">
      <div className="container-page flex min-h-20 items-center justify-between gap-4 py-3">
        <Logo />
        <nav aria-label="Primary navigation" className="hidden items-center gap-1 xl:flex">
          {navItems.map((item) => (
            <NavLink key={item.href} to={item.href} className={linkClass}>
              {labelFor(item.label)}
            </NavLink>
          ))}
          <NavLink to="/admin" className={linkClass}>
            Admin
          </NavLink>
        </nav>
        <div className="hidden items-center gap-2 xl:flex">
          <button
            type="button"
            className="focus-ring rounded-md border border-slate-300 px-3 py-2 text-sm font-bold text-slate-700 hover:border-teal hover:text-navy"
            onClick={() => setLanguage(language === "English" ? "Hindi" : "English")}
            aria-label="Toggle language"
          >
            {language === "English" ? "Hindi" : "English"}
          </button>
          <button
            type="button"
            className="focus-ring inline-flex items-center gap-2 rounded-md border border-slate-300 px-3 py-2 text-sm font-bold text-slate-700 hover:border-teal hover:text-navy"
            onClick={toggleHighContrast}
            aria-pressed={highContrast}
          >
            <MoonStar className="h-4 w-4" aria-hidden="true" />
            Contrast
          </button>
          {user && (
            <button type="button" onClick={logout} className="focus-ring rounded-md bg-navy px-3 py-2 text-sm font-bold text-white hover:bg-teal">
              Logout
            </button>
          )}
        </div>
        <button
          type="button"
          className="focus-ring rounded-md border border-slate-300 p-2 text-navy xl:hidden"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          aria-controls="mobile-navigation"
          aria-label="Toggle navigation"
        >
          {open ? <X className="h-6 w-6" aria-hidden="true" /> : <Menu className="h-6 w-6" aria-hidden="true" />}
        </button>
      </div>
      {open && (
        <div id="mobile-navigation" className="border-t border-slate-200 bg-white contrast-surface xl:hidden">
          <nav className="container-page grid gap-2 py-4" aria-label="Mobile navigation">
            {navItems.map((item) => (
              <NavLink key={item.href} to={item.href} className={linkClass} onClick={() => setOpen(false)}>
                {labelFor(item.label)}
              </NavLink>
            ))}
            <NavLink to="/admin" className={linkClass} onClick={() => setOpen(false)}>
              Admin
            </NavLink>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                className="focus-ring rounded-md border border-slate-300 px-3 py-2 text-sm font-bold"
                onClick={() => setLanguage(language === "English" ? "Hindi" : "English")}
              >
                {language === "English" ? "Hindi" : "English"}
              </button>
              <button
                type="button"
                className="focus-ring rounded-md border border-slate-300 px-3 py-2 text-sm font-bold"
                onClick={toggleHighContrast}
                aria-pressed={highContrast}
              >
                Contrast
              </button>
              {user && (
                <button type="button" onClick={logout} className="focus-ring rounded-md bg-navy px-3 py-2 text-sm font-bold text-white">
                  Logout
                </button>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
