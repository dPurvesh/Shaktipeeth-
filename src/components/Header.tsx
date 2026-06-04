import { Menu, MoonStar, X, Languages, LogOut } from "lucide-react";
import { useState, useEffect } from "react";
import { NavLink, useLocation } from "react-router-dom";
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
  const [scrolled, setScrolled] = useState(false);
  const { highContrast, toggleHighContrast, language, setLanguage, user, logout } = useApp();
  const location = useLocation();

  // Close mobile menu on route change
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  // Handle scroll shadow
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Prevent scroll when mobile menu is open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
  }, [open]);

  const desktopLinkClass = ({ isActive }: { isActive: boolean }) =>
    `focus-ring relative rounded-full px-4 py-2 text-sm font-bold transition-all duration-300 ${
      isActive ? "bg-teal/10 text-teal" : "text-slate-600 hover:bg-slate-100 hover:text-navy"
    }`;
    
  const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
    `focus-ring block rounded-lg px-4 py-3 text-base font-bold transition-all ${
      isActive ? "bg-teal text-white shadow-md shadow-teal/20" : "text-slate-700 hover:bg-mist hover:text-navy"
    }`;

  const labelFor = (label: string) => (language === "Hindi" ? compactHindiLabels[label] ?? label : label);

  return (
    <header className={`sticky top-0 z-50 transition-all duration-300 contrast-surface ${scrolled ? "bg-white/90 backdrop-blur-md shadow-sm border-slate-100" : "bg-white border-b border-transparent"}`}>
      <div className="container-page flex min-h-[5rem] items-center justify-between gap-4 py-2">
        <Logo />
        <nav aria-label="Primary navigation" className="hidden items-center gap-1 xl:flex">
          {navItems.map((item) => (
            <NavLink key={item.href} to={item.href} className={desktopLinkClass}>
              {labelFor(item.label)}
            </NavLink>
          ))}
          <NavLink to="/admin" className={desktopLinkClass}>
            Admin
          </NavLink>
        </nav>
        
        <div className="hidden items-center gap-3 xl:flex">
          <button
            type="button"
            className="focus-ring flex items-center justify-center h-10 w-10 rounded-full border border-slate-200 text-slate-600 transition-colors hover:border-teal hover:bg-teal/5 hover:text-teal"
            onClick={() => setLanguage(language === "English" ? "Hindi" : "English")}
            title="Toggle language"
            aria-label="Toggle language"
          >
            <Languages className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            className="focus-ring flex items-center justify-center h-10 w-10 rounded-full border border-slate-200 text-slate-600 transition-colors hover:border-teal hover:bg-teal/5 hover:text-teal"
            onClick={toggleHighContrast}
            title="Toggle contrast"
            aria-pressed={highContrast}
          >
            <MoonStar className="h-5 w-5" aria-hidden="true" />
          </button>
          {user && (
            <button type="button" onClick={logout} className="focus-ring ml-2 flex items-center gap-2 rounded-full bg-navy px-5 py-2 text-sm font-bold text-white shadow-soft transition-transform hover:-translate-y-0.5 hover:bg-teal">
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          )}
        </div>
        
        {/* Mobile menu toggle */}
        <button
          type="button"
          className="focus-ring relative z-50 flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-navy transition-colors hover:bg-slate-100 xl:hidden"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="mobile-navigation"
          aria-label="Toggle navigation"
        >
          {open ? <X className="h-6 w-6" aria-hidden="true" /> : <Menu className="h-6 w-6" aria-hidden="true" />}
        </button>
      </div>

      {/* Mobile drawer overlay */}
      {open && (
        <div className="fixed inset-0 z-40 xl:hidden">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-navy/40 backdrop-blur-sm transition-opacity" onClick={() => setOpen(false)} aria-hidden="true" />
          
          {/* Panel */}
          <div id="mobile-navigation" className="absolute right-0 top-0 bottom-0 w-[85%] max-w-sm flex-col bg-white px-6 py-20 outline-none shadow-2xl contrast-surface overflow-y-auto animate-in slide-in-from-right-full duration-300">
            <nav className="flex flex-col gap-2" aria-label="Mobile navigation">
              {navItems.map((item) => (
                <NavLink key={item.href} to={item.href} className={mobileLinkClass} onClick={() => setOpen(false)}>
                  {labelFor(item.label)}
                </NavLink>
              ))}
              <div className="my-2 h-px w-full bg-slate-100"></div>
              <NavLink to="/admin" className={mobileLinkClass} onClick={() => setOpen(false)}>
                Admin Dashboard
              </NavLink>
              
              <div className="mt-6 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  className="focus-ring flex flex-col items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm font-bold text-slate-700 hover:border-teal hover:text-teal"
                  onClick={() => setLanguage(language === "English" ? "Hindi" : "English")}
                >
                  <Languages className="h-5 w-5" />
                  {language === "English" ? "हिंदी" : "English"}
                </button>
                <button
                  type="button"
                  className="focus-ring flex flex-col items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm font-bold text-slate-700 hover:border-teal hover:text-teal"
                  onClick={toggleHighContrast}
                  aria-pressed={highContrast}
                >
                  <MoonStar className="h-5 w-5" />
                  Contrast
                </button>
              </div>
              
              {user && (
                <button type="button" onClick={() => { logout(); setOpen(false); }} className="focus-ring mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-navy px-4 py-3 text-center font-bold text-white shadow-soft hover:bg-teal">
                  <LogOut className="h-5 w-5" />
                  Logout
                </button>
              )}
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
