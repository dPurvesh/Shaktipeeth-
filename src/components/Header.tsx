import { Menu, MoonStar, X, Languages, LogOut, ChevronDown, User as UserIcon, LayoutDashboard, Settings } from "lucide-react";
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
  
  // Dropdown states
  const [showMemberDropdown, setShowMemberDropdown] = useState(false);
  const [showLoginDropdown, setShowLoginDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  const memberRef = useRef<HTMLDivElement>(null);
  const loginRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  const { highContrast, toggleHighContrast, language, setLanguage, user, logout } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  // Close mobile menu on route change
  useEffect(() => {
    setOpen(false);
    setShowMemberDropdown(false);
    setShowLoginDropdown(false);
    setShowUserDropdown(false);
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

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (memberRef.current && !memberRef.current.contains(target)) {
        setShowMemberDropdown(false);
      }
      if (loginRef.current && !loginRef.current.contains(target)) {
        setShowLoginDropdown(false);
      }
      if (userRef.current && !userRef.current.contains(target)) {
        setShowUserDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const desktopLinkClass = ({ isActive }: { isActive: boolean }) =>
    `focus-ring relative rounded-full px-4 py-2 text-sm font-bold transition-all duration-300 ${
      isActive ? "bg-teal/10 text-teal" : "text-slate-600 hover:bg-slate-100 hover:text-navy"
    }`;
    
  const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
    `focus-ring block rounded-lg px-4 py-3 text-base font-bold transition-all ${
      isActive ? "bg-teal text-white shadow-md shadow-teal/20" : "text-slate-700 hover:bg-mist hover:text-navy"
    }`;

  const labelFor = (label: string) => (language === "Hindi" ? compactHindiLabels[label] ?? label : label);

  const getDashboardRoute = () => {
    if (!user) return "/";
    if (user.role === "Admin") return "/admin";
    if (user.role === "Investigator") return "/doctor-dashboard";
    return "/patient-portal";
  };

  return (
    <header className={`sticky top-0 z-50 transition-all duration-300 contrast-surface ${scrolled ? "bg-white/90 backdrop-blur-md shadow-sm border-b border-slate-100" : "bg-white border-b border-transparent"}`}>
      <div className="container-page flex min-h-[5rem] items-center justify-between gap-4 py-2">
        <Logo />
        
        {/* Left-aligned navigation */}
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
                className={`focus-ring flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold transition-all duration-300 ${
                  showMemberDropdown || location.pathname === "/membership" || location.pathname === "/partners"
                    ? "bg-teal/10 text-teal"
                    : "text-slate-600 hover:bg-slate-100 hover:text-navy"
                }`}
              >
                <span>{language === "Hindi" ? "सदस्यता और भागीदार" : "Membership & Partners"}</span>
                <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${showMemberDropdown ? "rotate-180" : ""}`} />
              </button>
              {showMemberDropdown && (
                <div className="absolute left-0 mt-2 w-56 rounded-xl border border-slate-100 bg-white p-2 shadow-xl animate-in fade-in slide-in-from-top-2 duration-200">
                  <NavLink
                    to="/membership"
                    onClick={() => setShowMemberDropdown(false)}
                    className={({ isActive }) =>
                      `block rounded-lg px-4 py-2.5 text-sm font-bold transition-colors ${
                        isActive ? "bg-teal/10 text-teal" : "text-slate-700 hover:bg-slate-50 hover:text-navy"
                      }`
                    }
                  >
                    {language === "Hindi" ? "कंसोर्टियम सदस्यता" : "Consortium Membership"}
                  </NavLink>
                  <NavLink
                    to="/partners"
                    onClick={() => setShowMemberDropdown(false)}
                    className={({ isActive }) =>
                      `block rounded-lg px-4 py-2.5 text-sm font-bold transition-colors ${
                        isActive ? "bg-teal/10 text-teal" : "text-slate-700 hover:bg-slate-50 hover:text-navy"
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
        
        {/* Right-aligned navigation & auth state */}
        <div className="hidden items-center gap-3 xl:flex">
          {/* Language Toggle */}
          <button
            type="button"
            className="focus-ring flex items-center justify-center h-10 w-10 rounded-full border border-slate-200 text-slate-600 transition-colors hover:border-teal hover:bg-teal/5 hover:text-teal"
            onClick={() => setLanguage(language === "English" ? "Hindi" : "English")}
            title="Toggle language"
            aria-label="Toggle language"
          >
            <Languages className="h-5 w-5" aria-hidden="true" />
          </button>
          
          {/* High Contrast Toggle */}
          <button
            type="button"
            className="focus-ring flex items-center justify-center h-10 w-10 rounded-full border border-slate-200 text-slate-600 transition-colors hover:border-teal hover:bg-teal/5 hover:text-teal"
            onClick={toggleHighContrast}
            title="Toggle contrast"
            aria-pressed={highContrast}
          >
            <MoonStar className="h-5 w-5" aria-hidden="true" />
          </button>

          {/* User Auth Section */}
          {user ? (
            /* Logged-in Dropdown */
            <div className="relative ml-2" ref={userRef}>
              <button
                onClick={() => setShowUserDropdown(!showUserDropdown)}
                className="focus-ring flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 p-1.5 pr-4 transition hover:bg-slate-100"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-teal text-sm font-bold text-white shadow-soft">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="text-left">
                  <p className="text-xs font-bold text-navy max-w-[100px] truncate">{user.name}</p>
                </div>
                <ChevronDown className={`h-4 w-4 text-slate-500 transition-transform duration-200 ${showUserDropdown ? "rotate-180" : ""}`} />
              </button>
              {showUserDropdown && (
                <div className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-100 bg-white p-2 shadow-xl animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="border-b border-slate-100 px-4 py-3">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{user.role}</p>
                    <p className="text-sm font-bold text-navy truncate">{user.email}</p>
                  </div>
                  <div className="p-1">
                    <NavLink
                      to={getDashboardRoute()}
                      onClick={() => setShowUserDropdown(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 hover:text-navy"
                    >
                      <LayoutDashboard className="h-4 w-4 text-teal" />
                      <span>{language === "Hindi" ? "डैशबोर्ड" : "Dashboard"}</span>
                    </NavLink>
                    <NavLink
                      to={user.role === "Investigator" ? "/doctor-dashboard" : getDashboardRoute()}
                      onClick={() => setShowUserDropdown(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 hover:text-navy"
                    >
                      <Settings className="h-4 w-4 text-teal" />
                      <span>{language === "Hindi" ? "प्रोफ़ाइल सेटिंग्स" : "Profile Settings"}</span>
                    </NavLink>
                    <button
                      onClick={() => {
                        setShowUserDropdown(false);
                        void logout();
                        navigate("/");
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-bold text-red-600 transition-colors hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>{language === "Hindi" ? "लॉग आउट" : "Logout"}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Logged-out Log In / Sign Up Trigger */
            <div className="relative ml-2" ref={loginRef}>
              <button
                onClick={() => setShowLoginDropdown(!showLoginDropdown)}
                className="focus-ring flex items-center gap-1.5 rounded-full bg-navy px-5 py-2.5 text-sm font-bold text-white shadow-soft transition hover:bg-teal"
              >
                <span>{language === "Hindi" ? "लॉगिन / साइन अप" : "Login / Sign Up"}</span>
                <ChevronDown className="h-4 w-4" />
              </button>
              {showLoginDropdown && (
                <div className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-100 bg-white p-2 shadow-xl animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="px-4 py-2">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      {language === "Hindi" ? "लॉगिन प्रकार चुनें" : "Select Portal"}
                    </p>
                  </div>
                  <div className="p-1">
                    <NavLink
                      to="/patient-portal"
                      onClick={() => setShowLoginDropdown(false)}
                      className="block rounded-lg px-3 py-2.5 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 hover:text-navy"
                    >
                      {language === "Hindi" ? "पेशेंट पोर्टल" : "Patient Portal"}
                    </NavLink>
                    <NavLink
                      to="/stakeholder-portal"
                      onClick={() => setShowLoginDropdown(false)}
                      className="block rounded-lg px-3 py-2.5 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 hover:text-navy"
                    >
                      {language === "Hindi" ? "हितधारक / अन्वेषक" : "Stakeholder / Investigator"}
                    </NavLink>
                  </div>
                </div>
              )}
            </div>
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
          <div id="mobile-navigation" className="absolute right-0 top-0 bottom-0 w-[85%] max-w-sm flex flex-col bg-white px-6 py-20 outline-none shadow-2xl contrast-surface overflow-y-auto animate-in slide-in-from-right-full duration-300">
            <nav className="flex flex-col gap-2" aria-label="Mobile navigation">
              {!location.pathname.startsWith("/admin") && (
                <>
                  {navItems.map((item) => (
                    <NavLink key={item.href} to={item.href} className={mobileLinkClass} onClick={() => setOpen(false)}>
                      {labelFor(item.label)}
                    </NavLink>
                  ))}
                  
                  <NavLink to="/membership" className={mobileLinkClass} onClick={() => setOpen(false)}>
                    {language === "Hindi" ? "कंसोर्टियम सदस्यता" : "Consortium Membership"}
                  </NavLink>
                  <NavLink to="/partners" className={mobileLinkClass} onClick={() => setOpen(false)}>
                    {language === "Hindi" ? "हमारे भागीदार" : "Our Partners"}
                  </NavLink>

                  <div className="my-2 h-px w-full bg-slate-100"></div>
                </>
              )}

              {/* Login State in Mobile View */}
              {user ? (
                <div className="space-y-2">
                  <div className="px-4 py-2">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{user.role}</p>
                    <p className="text-sm font-bold text-navy truncate">{user.name} ({user.email})</p>
                  </div>
                  <NavLink to={getDashboardRoute()} className={mobileLinkClass} onClick={() => setOpen(false)}>
                    {language === "Hindi" ? "डैशबोर्ड" : "Dashboard"}
                  </NavLink>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setOpen(false);
                      navigate("/");
                    }}
                    className="focus-ring flex w-full items-center justify-center gap-2 rounded-lg bg-red-50 px-4 py-3 text-center font-bold text-red-600 hover:bg-red-100"
                  >
                    <LogOut className="h-5 w-5" />
                    {language === "Hindi" ? "लॉग आउट" : "Logout"}
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="px-4 text-xs font-bold text-slate-400 uppercase tracking-wider">
                    {language === "Hindi" ? "पोर्टल लॉगिन" : "Portal Login"}
                  </p>
                  <NavLink
                    to="/patient-portal"
                    className="focus-ring block rounded-lg border border-slate-200 px-4 py-3 text-center text-base font-bold text-navy hover:bg-slate-50"
                    onClick={() => setOpen(false)}
                  >
                    {language === "Hindi" ? "पेशेंट पोर्टल" : "Patient Portal"}
                  </NavLink>
                  <NavLink
                    to="/stakeholder-portal"
                    className="focus-ring block rounded-lg bg-navy px-4 py-3 text-center text-base font-bold text-white hover:bg-teal"
                    onClick={() => setOpen(false)}
                  >
                    {language === "Hindi" ? "हितधारक / अन्वेषक" : "Stakeholder / Investigator"}
                  </NavLink>
                </div>
              )}

              <div className="my-4 h-px w-full bg-slate-100"></div>
              
              {/* Language & Contrast toggles */}
              <div className="grid grid-cols-2 gap-3">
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
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
