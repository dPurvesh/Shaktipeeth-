import { Menu, X, Languages, LogOut, ChevronDown, LayoutDashboard, Settings } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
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
  
  const [showMemberDropdown, setShowMemberDropdown] = useState(false);
  const [showLoginDropdown, setShowLoginDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  const memberRef = useRef<HTMLDivElement>(null);
  const loginRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  const { language, setLanguage, user, logout } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setOpen(false);
    setShowMemberDropdown(false);
    setShowLoginDropdown(false);
    setShowUserDropdown(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
  }, [open]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (memberRef.current && !memberRef.current.contains(target)) setShowMemberDropdown(false);
      if (loginRef.current && !loginRef.current.contains(target)) setShowLoginDropdown(false);
      if (userRef.current && !userRef.current.contains(target)) setShowUserDropdown(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const desktopLinkClass = ({ isActive }: { isActive: boolean }) =>
    `focus-ring relative px-4 py-2 text-[13px] font-semibold tracking-wide uppercase transition-all duration-300 ${
      isActive
        ? "text-teal after:absolute after:bottom-0 after:left-4 after:right-4 after:h-[2px] after:bg-teal after:rounded-full"
        : "text-slate-500 hover:text-navy"
    }`;

  const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
    `focus-ring block rounded-xl px-4 py-3.5 text-base font-bold transition-all ${
      isActive ? "bg-gradient-to-r from-teal to-emerald-500 text-white shadow-md shadow-teal/20" : "text-slate-700 hover:bg-slate-50 hover:text-navy"
    }`;

  const labelFor = (label: string) => (language === "Hindi" ? compactHindiLabels[label] ?? label : label);

  const getDashboardRoute = () => {
    if (!user) return "/";
    if (user.role === "Admin") return "/admin";
    if (user.role === "Investigator") return "/doctor-dashboard";
    if (user.role === "Patient Advocate") return "/advocate-dashboard";
    if (user.role === "CRO") return "/cro-dashboard";
    if (user.role === "Pharma Company") return "/pharma-dashboard";
    return "/patient-portal";
  };

  const dashboardRoute = getDashboardRoute();
  const isDashboardRoute = location.pathname.startsWith(dashboardRoute) && dashboardRoute !== "/";

  return (
    <header className={`sticky top-0 z-50 transition-all duration-500 ${scrolled ? "bg-white/80 backdrop-blur-2xl shadow-lg shadow-navy/5 border-b border-slate-100/60" : "bg-white border-b border-slate-100/40"}`}>
      <div className="container-page flex min-h-[4.5rem] items-center justify-between gap-6 py-1">
        <Logo />
        
        {/* Desktop nav */}
        {!location.pathname.startsWith("/admin") && (
          <nav aria-label="Primary navigation" className="hidden items-center gap-1 xl:flex">
            {navItems.map((item) => (
              <NavLink key={item.href} to={item.href} className={desktopLinkClass}>
                {labelFor(item.label)}
              </NavLink>
            ))}
            
            {/* Membership & Partners Dropdown */}
            <div className="relative" ref={memberRef}>
              <button
                onClick={() => setShowMemberDropdown(!showMemberDropdown)}
                className={`focus-ring flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold tracking-wide uppercase transition-all duration-300 ${
                  showMemberDropdown || location.pathname === "/membership" || location.pathname === "/partners"
                    ? "text-teal"
                    : "text-slate-500 hover:text-navy"
                }`}
              >
                <span>{language === "Hindi" ? "सदस्यता" : "Membership & Partners"}</span>
                <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-300 ${showMemberDropdown ? "rotate-180" : ""}`} />
              </button>
              {showMemberDropdown && (
                <div className="absolute left-0 mt-3 w-56 rounded-2xl border border-slate-100 bg-white/95 backdrop-blur-xl p-2 shadow-xl shadow-navy/8 animate-in fade-in slide-in-from-top-2 duration-200">
                  <NavLink
                    to="/membership"
                    onClick={() => setShowMemberDropdown(false)}
                    className={({ isActive }) =>
                      `block rounded-xl px-4 py-3 text-sm font-semibold transition-all ${
                        isActive ? "bg-teal/10 text-teal" : "text-slate-600 hover:bg-slate-50 hover:text-navy"
                      }`
                    }
                  >
                    {language === "Hindi" ? "कंसोर्टियम सदस्यता" : "Consortium Membership"}
                  </NavLink>
                  <NavLink
                    to="/partners"
                    onClick={() => setShowMemberDropdown(false)}
                    className={({ isActive }) =>
                      `block rounded-xl px-4 py-3 text-sm font-semibold transition-all ${
                        isActive ? "bg-teal/10 text-teal" : "text-slate-600 hover:bg-slate-50 hover:text-navy"
                      }`
                    }
                  >
                    {language === "Hindi" ? "हमारे भागीदार" : "Our Partners"}
                  </NavLink>
                </div>
              )}
            </div>
          </nav>
        )}
        
        {/* Right side */}
        <div className="hidden items-center gap-2 xl:flex">
          <button
            type="button"
            className="focus-ring grid h-9 w-9 place-items-center rounded-xl border border-slate-100 text-slate-400 transition-all hover:border-teal/30 hover:bg-teal/5 hover:text-teal"
            onClick={() => setLanguage(language === "English" ? "Hindi" : "English")}
            title="Toggle language"
            aria-label="Toggle language"
          >
            <Languages className="h-4 w-4" aria-hidden="true" />
          </button>

          {user ? (
            <div className="relative ml-1" ref={userRef}>
              <button
                onClick={() => setShowUserDropdown(!showUserDropdown)}
                className="focus-ring flex items-center gap-2.5 rounded-full bg-slate-50 border border-slate-100 p-1 pr-3.5 transition-all hover:bg-white hover:shadow-md hover:shadow-navy/5"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-teal to-emerald-500 text-sm font-bold text-white shadow-sm">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <span className="text-sm font-semibold text-navy max-w-[90px] truncate">{user.name}</span>
                <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-300 ${showUserDropdown ? "rotate-180" : ""}`} />
              </button>
              {showUserDropdown && (
                <div className="absolute right-0 mt-3 w-60 rounded-2xl border border-slate-100 bg-white/95 backdrop-blur-xl p-2 shadow-xl shadow-navy/8 animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="border-b border-slate-100 px-4 py-3">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{user.role}</p>
                    <p className="text-sm font-semibold text-navy truncate mt-0.5">{user.email}</p>
                  </div>
                  <div className="p-1 mt-1">
                    {!isDashboardRoute && (
                      <>
                        <NavLink
                          to={dashboardRoute}
                          onClick={() => setShowUserDropdown(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50 hover:text-navy"
                        >
                          <LayoutDashboard className="h-4 w-4 text-teal" />
                          <span>{language === "Hindi" ? "डैशबोर्ड" : "Dashboard"}</span>
                        </NavLink>
                        <NavLink
                          to={dashboardRoute}
                          onClick={() => setShowUserDropdown(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50 hover:text-navy"
                        >
                          <Settings className="h-4 w-4 text-teal" />
                          <span>{language === "Hindi" ? "प्रोफ़ाइल सेटिंग्स" : "Profile Settings"}</span>
                        </NavLink>
                      </>
                    )}
                    <button
                      onClick={() => {
                        setShowUserDropdown(false);
                        void logout();
                        navigate("/");
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-red-500 transition-all hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>{language === "Hindi" ? "लॉग आउट" : "Logout"}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="relative ml-1" ref={loginRef}>
              <button
                onClick={() => setShowLoginDropdown(!showLoginDropdown)}
                className="focus-ring flex items-center gap-2 rounded-xl bg-gradient-to-r from-teal to-emerald-500 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-teal/20 transition-all hover:shadow-lg hover:-translate-y-0.5"
              >
                <span>{language === "Hindi" ? "लॉगिन" : "Login / Sign Up"}</span>
                <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-300 ${showLoginDropdown ? "rotate-180" : ""}`} />
              </button>
              {showLoginDropdown && (
                <div className="absolute right-0 mt-3 w-60 rounded-2xl border border-slate-100 bg-white/95 backdrop-blur-xl p-2 shadow-xl shadow-navy/8 animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="px-4 py-2">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      {language === "Hindi" ? "पोर्टल चुनें" : "Select Portal"}
                    </p>
                  </div>
                  <div className="p-1">
                    <NavLink
                      to="/patient-portal"
                      onClick={() => setShowLoginDropdown(false)}
                      className="block rounded-xl px-4 py-3 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50 hover:text-navy"
                    >
                      {language === "Hindi" ? "पेशेंट पोर्टल" : "Patient Portal"}
                    </NavLink>
                    <NavLink
                      to="/stakeholder-portal"
                      onClick={() => setShowLoginDropdown(false)}
                      className="block rounded-xl px-4 py-3 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50 hover:text-navy"
                    >
                      {language === "Hindi" ? "हितधारक / अन्वेषक" : "Stakeholder / Investigator"}
                    </NavLink>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        
        {/* Mobile toggle */}
        <button
          type="button"
          className="focus-ring relative z-50 grid h-10 w-10 place-items-center rounded-xl border border-slate-100 text-navy transition-all hover:bg-slate-50 xl:hidden"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="mobile-navigation"
          aria-label="Toggle navigation"
        >
          {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 xl:hidden">
          <div className="absolute inset-0 bg-navy/30 backdrop-blur-sm" onClick={() => setOpen(false)} aria-hidden="true" />
          <div id="mobile-navigation" className="absolute right-0 top-0 bottom-0 w-[85%] max-w-sm flex flex-col bg-white px-6 py-20 outline-none shadow-2xl overflow-y-auto animate-in slide-in-from-right-full duration-300">
            <nav className="flex flex-col gap-2" aria-label="Mobile navigation">
              {!location.pathname.startsWith("/admin") && (
                <>
                  {navItems.map((item) => (
                    <NavLink key={item.href} to={item.href} className={mobileLinkClass} onClick={() => setOpen(false)}>
                      {labelFor(item.label)}
                    </NavLink>
                  ))}
                  <NavLink to="/membership" className={mobileLinkClass} onClick={() => setOpen(false)}>
                    {language === "Hindi" ? "सदस्यता" : "Membership"}
                  </NavLink>
                  <NavLink to="/partners" className={mobileLinkClass} onClick={() => setOpen(false)}>
                    {language === "Hindi" ? "भागीदार" : "Partners"}
                  </NavLink>
                  <div className="my-3 h-px w-full bg-slate-100" />
                </>
              )}

              {user ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-50">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-teal to-emerald-500 text-sm font-bold text-white">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-navy truncate">{user.name}</p>
                      <p className="text-xs text-slate-400">{user.role}</p>
                    </div>
                  </div>
                  {!isDashboardRoute && (
                    <NavLink to={dashboardRoute} className={mobileLinkClass} onClick={() => setOpen(false)}>
                      {language === "Hindi" ? "डैशबोर्ड" : "Dashboard"}
                    </NavLink>
                  )}
                  <button
                    type="button"
                    onClick={() => { logout(); setOpen(false); navigate("/"); }}
                    className="focus-ring flex w-full items-center justify-center gap-2 rounded-xl bg-red-50 px-4 py-3.5 text-center font-bold text-red-500 hover:bg-red-100 transition-colors"
                  >
                    <LogOut className="h-5 w-5" />
                    {language === "Hindi" ? "लॉग आउट" : "Logout"}
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="px-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Portal Login</p>
                  <NavLink
                    to="/patient-portal"
                    className="focus-ring block rounded-xl border border-slate-100 px-4 py-3.5 text-center text-base font-bold text-navy hover:bg-slate-50 transition-colors"
                    onClick={() => setOpen(false)}
                  >
                    Patient Portal
                  </NavLink>
                  <NavLink
                    to="/stakeholder-portal"
                    className="focus-ring block rounded-xl bg-gradient-to-r from-teal to-emerald-500 px-4 py-3.5 text-center text-base font-bold text-white shadow-md shadow-teal/20 transition-colors"
                    onClick={() => setOpen(false)}
                  >
                    Stakeholder / Investigator
                  </NavLink>
                </div>
              )}

              <div className="my-4 h-px w-full bg-slate-100" />
              <button
                type="button"
                className="focus-ring flex items-center justify-center gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-sm font-semibold text-slate-600 hover:border-teal/30 hover:text-teal transition-all"
                onClick={() => setLanguage(language === "English" ? "Hindi" : "English")}
              >
                <Languages className="h-4 w-4" />
                {language === "English" ? "हिंदी में बदलें" : "Switch to English"}
              </button>
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
