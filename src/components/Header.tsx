import { Menu, X, Languages, LogOut, ChevronDown, LayoutDashboard, Settings } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { navItems } from "../data";
import { Logo } from "./Logo";
import { ADMIN_PATH } from "../constants/routes";

const compactHindiLabels: Record<string, string> = {
  Home: "होम",
  About: "परिचय",
  "Clinical Trials": "क्लिनिकल ट्रायल",
  "Patient Portal": "रोगी पोर्टल",
  "Stakeholder Portal": "हितधारक पोर्टल",
  Membership: "सदस्यता",
  Resources: "संसाधन",
  "News & Events": "समाचार",
  Partners: "साझेदार",
  Contact: "संपर्क",
};

export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  
  const [showMemberDropdown, setShowMemberDropdown] = useState(false);
  const [showResourceDropdown, setShowResourceDropdown] = useState(false);
  const [showLoginDropdown, setShowLoginDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  const memberRef = useRef<HTMLDivElement>(null);
  const resourceRef = useRef<HTMLDivElement>(null);
  const loginRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  const { language, setLanguage, user, logout } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setOpen(false);
    setShowMemberDropdown(false);
    setShowResourceDropdown(false);
    setShowLoginDropdown(false);
    setShowUserDropdown(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 15);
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
      if (resourceRef.current && !resourceRef.current.contains(target)) setShowResourceDropdown(false);
      if (loginRef.current && !loginRef.current.contains(target)) setShowLoginDropdown(false);
      if (userRef.current && !userRef.current.contains(target)) setShowUserDropdown(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const desktopLinkClass = ({ isActive }: { isActive: boolean }) =>
    `focus-ring relative inline-flex h-9 items-center px-3 text-[13px] font-medium tracking-normal transition-colors duration-150 ${
      isActive
        ? "text-[#242522] font-semibold after:absolute after:bottom-0 after:left-3 after:right-3 after:h-[1.5px] after:bg-[#52685A] after:rounded-full"
        : "text-[#6F7068] hover:text-[#242522]"
    }`;

  const desktopDropdownClass = (active: boolean) =>
    `focus-ring relative inline-flex h-9 items-center gap-1 px-3 text-[13px] font-medium tracking-normal transition-colors duration-150 ${
      active
        ? "text-[#242522] font-semibold after:absolute after:bottom-0 after:left-3 after:right-3 after:h-[1.5px] after:bg-[#52685A] after:rounded-full"
        : "text-[#6F7068] hover:text-[#242522]"
    }`;

  const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
    `focus-ring block rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
      isActive ? "bg-[#EEEAE0] text-[#242522] font-semibold" : "text-[#55564F] hover:bg-[#F0ECE2] hover:text-[#242522]"
    }`;

  const labelFor = (label: string) => (language === "Hindi" ? compactHindiLabels[label] ?? label : label);
  const visibleNavItems = navItems.filter((item) => item.href !== "/clinical-trials" || Boolean(user));
  const primaryNavItems = visibleNavItems.filter((item) => item.href !== "/resources");

  const getDashboardRoute = () => {
    if (!user) return "/";
    if (user.role === "Admin") return ADMIN_PATH;
    if (user.role === "Doctor") return "/doctor-dashboard";
    if (user.role === "Patient Advocate") return "/advocate-dashboard";
    if (user.role === "CRO") return "/cro-dashboard";
    if (user.role === "Pharma Company") return "/pharma-dashboard";
    return "/patient-portal";
  };

  const dashboardRoute = getDashboardRoute();
  const isDashboardRoute = location.pathname.startsWith(dashboardRoute) && dashboardRoute !== "/";

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-200 ${
        scrolled
          ? "bg-[#F6F3EC]/95 backdrop-blur-md border-b border-[#DED8CB] shadow-subtle"
          : "bg-[#F6F3EC] border-b border-[#E2DDD3]"
      }`}
    >
      <div className="container-page flex h-18 min-h-[4.5rem] items-center justify-between gap-6 py-2">
        <Logo />
        
        {/* Desktop Navigation — plain links grouped together, dropdowns grouped together */}
        {!location.pathname.startsWith(ADMIN_PATH) && (
          <nav aria-label="Primary navigation" className="hidden items-center gap-0.5 xl:flex">
            {primaryNavItems.map((item) => (
              <NavLink key={item.href} to={item.href} className={desktopLinkClass}>
                {labelFor(item.label)}
              </NavLink>
            ))}

            {/* Resources Dropdown */}
            <div className="relative" ref={resourceRef}>
              <button
                type="button"
                onClick={() => {
                  setShowResourceDropdown((prev) => !prev);
                  setShowMemberDropdown(false);
                  setShowLoginDropdown(false);
                }}
                aria-expanded={showResourceDropdown}
                className={desktopDropdownClass(showResourceDropdown || location.pathname === "/resources")}
              >
                <span>{language === "Hindi" ? "संसाधन" : "Resources"}</span>
                <ChevronDown className={`h-3.5 w-3.5 text-[#6F7068] transition-transform duration-200 ${showResourceDropdown ? "rotate-180" : ""}`} />
              </button>
              {showResourceDropdown && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl border border-[#DED8CB] bg-[#FCFAF6] p-1.5 shadow-dropdown animate-in fade-in slide-in-from-top-1 duration-150">
                  <NavLink to="/resources?audience=patients" onClick={() => setShowResourceDropdown(false)} className="block rounded-lg px-3.5 py-2.5 text-xs font-medium text-[#55564F] transition-colors hover:bg-[#F2EFE7] hover:text-[#242522]">
                    <span className="block font-semibold text-[#242522]">For Patients &amp; Families</span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed">Trial basics, consent, rights, safety and screening guidance.</span>
                  </NavLink>
                  <NavLink to="/resources?audience=investigators" onClick={() => setShowResourceDropdown(false)} className="block rounded-lg px-3.5 py-2.5 text-xs font-medium text-[#55564F] transition-colors hover:bg-[#F2EFE7] hover:text-[#242522]">
                    <span className="block font-semibold text-[#242522]">For Doctors &amp; Investigators</span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed">GCP, safety reporting, site readiness and feasibility tools.</span>
                  </NavLink>
                  <NavLink to="/resources?audience=organizations" onClick={() => setShowResourceDropdown(false)} className="block rounded-lg px-3.5 py-2.5 text-xs font-medium text-[#55564F] transition-colors hover:bg-[#F2EFE7] hover:text-[#242522]">
                    <span className="block font-semibold text-[#242522]">For Hospitals, Sponsors &amp; CROs</span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed">Regulatory, quality, data and partnership resources.</span>
                  </NavLink>
                </div>
              )}
            </div>

            {/* Membership & Partners Dropdown */}
            <div className="relative" ref={memberRef}>
              <button
                type="button"
                onClick={() => {
                  setShowMemberDropdown((prev) => !prev);
                  setShowResourceDropdown(false);
                  setShowLoginDropdown(false);
                }}
                aria-expanded={showMemberDropdown}
                className={desktopDropdownClass(
                  showMemberDropdown || location.pathname === "/membership" || location.pathname === "/partners",
                )}
              >
                <span>{language === "Hindi" ? "सदस्यता और भागीदार" : "Membership"}</span>
                <ChevronDown className={`h-3.5 w-3.5 text-[#6F7068] transition-transform duration-200 ${showMemberDropdown ? "rotate-180" : ""}`} />
              </button>
              {showMemberDropdown && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-[#DED8CB] bg-[#FCFAF6] p-1.5 shadow-dropdown animate-in fade-in slide-in-from-top-1 duration-150">
                  <NavLink
                    to="/membership"
                    onClick={() => setShowMemberDropdown(false)}
                    className={({ isActive }) =>
                      `block rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                        isActive ? "bg-[#EEEAE0] text-[#242522] font-semibold" : "text-[#55564F] hover:bg-[#F2EFE7] hover:text-[#242522]"
                      }`
                    }
                  >
                    {language === "Hindi" ? "कंसोर्टियम सदस्यता" : "Consortium Membership"}
                  </NavLink>
                  <NavLink
                    to="/partners"
                    onClick={() => setShowMemberDropdown(false)}
                    className={({ isActive }) =>
                      `block rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                        isActive ? "bg-[#EEEAE0] text-[#242522] font-semibold" : "text-[#55564F] hover:bg-[#F2EFE7] hover:text-[#242522]"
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
        
        {/* Right side controls — matching h-9 rounded-xl height & shape */}
        <div className="hidden items-center gap-2.5 xl:flex">
          <button
            type="button"
            className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#DED8CB] bg-[#FCFAF6] px-3.5 text-xs font-semibold text-[#55564F] transition-all hover:border-[#CFC7B7] hover:text-[#242522]"
            onClick={() => setLanguage(language === "English" ? "Hindi" : "English")}
            title="Toggle language"
            aria-label="Toggle language"
          >
            <Languages className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{language === "English" ? "EN" : "हि"}</span>
          </button>

          {user ? (
            <div className="relative" ref={userRef}>
              <button
                type="button"
                onClick={() => setShowUserDropdown(!showUserDropdown)}
                className="focus-ring inline-flex h-9 items-center gap-2 rounded-xl border border-[#DED8CB] bg-[#FCFAF6] pl-1.5 pr-3 transition-all hover:border-[#CFC7B7] hover:shadow-subtle"
              >
                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#EAEFEA] text-[11px] font-semibold text-[#52685A]">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <span className="text-xs font-semibold text-[#242522] max-w-[110px] truncate">{user.name}</span>
                <ChevronDown className={`h-3.5 w-3.5 text-[#6F7068] transition-transform duration-200 ${showUserDropdown ? "rotate-180" : ""}`} />
              </button>
              {showUserDropdown && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl border border-[#DED8CB] bg-[#FCFAF6] p-1.5 shadow-dropdown animate-in fade-in slide-in-from-top-1 duration-150">
                  <div className="border-b border-[#EEEAE0] px-3.5 py-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8C7355]">{user.role}</p>
                    <p className="text-xs font-medium text-[#242522] truncate mt-0.5">{user.email}</p>
                  </div>
                  <div className="p-1 space-y-0.5">
                    {!isDashboardRoute && (
                      <>
                        <NavLink
                          to={dashboardRoute}
                          onClick={() => setShowUserDropdown(false)}
                          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#55564F] transition-colors hover:bg-[#F2EFE7] hover:text-[#242522]"
                        >
                          <LayoutDashboard className="h-3.5 w-3.5 text-[#52685A]" />
                          <span>{language === "Hindi" ? "डैशबोर्ड" : "Dashboard"}</span>
                        </NavLink>
                        <NavLink
                          to={dashboardRoute}
                          onClick={() => setShowUserDropdown(false)}
                          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#55564F] transition-colors hover:bg-[#F2EFE7] hover:text-[#242522]"
                        >
                          <Settings className="h-3.5 w-3.5 text-[#52685A]" />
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
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#A64B44] transition-colors hover:bg-[#FBF0EF]"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>{language === "Hindi" ? "लॉग आउट" : "Logout"}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="relative" ref={loginRef}>
              <button
                type="button"
                onClick={() => {
                  setShowLoginDropdown((prev) => !prev);
                  setShowResourceDropdown(false);
                  setShowMemberDropdown(false);
                }}
                className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#242522] px-4 text-xs font-semibold tracking-wide text-[#FCFAF6] transition-all hover:bg-[#343632]"
              >
                <span>{language === "Hindi" ? "लॉगिन" : "Sign In / Portals"}</span>
                <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${showLoginDropdown ? "rotate-180" : ""}`} />
              </button>
              {showLoginDropdown && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-[#DED8CB] bg-[#FCFAF6] p-1.5 shadow-dropdown animate-in fade-in slide-in-from-top-1 duration-150">
                  <div className="px-3 py-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6F7068]">
                      {language === "Hindi" ? "पोर्टल चुनें" : "Select Portal"}
                    </p>
                  </div>
                  <div className="p-0.5 space-y-0.5">
                    <NavLink
                      to="/patient-portal"
                      onClick={() => setShowLoginDropdown(false)}
                      className="block rounded-lg px-3 py-2 text-xs font-medium text-[#55564F] transition-colors hover:bg-[#F2EFE7] hover:text-[#242522]"
                    >
                      {language === "Hindi" ? "पेशेंट पोर्टल" : "Patient Portal"}
                    </NavLink>
                    <NavLink
                      to="/stakeholder-portal"
                      onClick={() => setShowLoginDropdown(false)}
                      className="block rounded-lg px-3 py-2 text-xs font-medium text-[#55564F] transition-colors hover:bg-[#F2EFE7] hover:text-[#242522]"
                    >
                      {language === "Hindi" ? "हितधारक / अन्वेषक" : "Stakeholder / Investigator"}
                    </NavLink>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        
        {/* Mobile menu trigger */}
        <button
          type="button"
          className="focus-ring relative z-50 grid h-9 w-9 place-items-center rounded-xl border border-[#DED8CB] bg-[#FCFAF6] text-[#242522] transition-colors hover:bg-[#EEEAE0] xl:hidden"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="mobile-navigation"
          aria-label="Toggle navigation"
        >
          {open ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div className="fixed inset-0 z-40 xl:hidden">
          <div className="absolute inset-0 bg-[#242522]/40 backdrop-blur-sm" onClick={() => setOpen(false)} aria-hidden="true" />
          <div
            id="mobile-navigation"
            className="absolute right-0 top-0 bottom-0 w-[85%] max-w-sm flex flex-col bg-[#FCFAF6] px-6 py-20 outline-none shadow-modal overflow-y-auto animate-in slide-in-from-right-full duration-200"
          >
            <nav className="flex flex-col gap-1.5" aria-label="Mobile navigation">
              {!location.pathname.startsWith(ADMIN_PATH) && (
                <>
                  {primaryNavItems.map((item) => (
                    <NavLink key={item.href} to={item.href} className={mobileLinkClass} onClick={() => setOpen(false)}>
                      {labelFor(item.label)}
                    </NavLink>
                  ))}
                  <div className="rounded-xl border border-[#DED8CB] p-1">
                    <button
                      type="button"
                      className="focus-ring flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-[#55564F]"
                      onClick={() => setShowResourceDropdown(!showResourceDropdown)}
                      aria-expanded={showResourceDropdown}
                    >
                      <span>{language === "Hindi" ? "संसाधन" : "Resources"}</span>
                      <ChevronDown className={`h-4 w-4 transition-transform ${showResourceDropdown ? "rotate-180" : ""}`} />
                    </button>
                    {showResourceDropdown && (
                      <div className="space-y-1 border-t border-[#EEEAE0] px-1 pt-1">
                        <NavLink to="/resources?audience=patients" className="focus-ring block rounded-lg px-3 py-2 text-xs font-medium text-[#55564F] hover:bg-[#F2EFE7]" onClick={() => { setShowResourceDropdown(false); setOpen(false); }}>For Patients & Families</NavLink>
                        <NavLink to="/resources?audience=investigators" className="focus-ring block rounded-lg px-3 py-2 text-xs font-medium text-[#55564F] hover:bg-[#F2EFE7]" onClick={() => { setShowResourceDropdown(false); setOpen(false); }}>For Doctors & Investigators</NavLink>
                        <NavLink to="/resources?audience=organizations" className="focus-ring block rounded-lg px-3 py-2 text-xs font-medium text-[#55564F] hover:bg-[#F2EFE7]" onClick={() => { setShowResourceDropdown(false); setOpen(false); }}>For Hospitals, Sponsors & CROs</NavLink>
                      </div>
                    )}
                  </div>
                  <NavLink to="/membership" className={mobileLinkClass} onClick={() => setOpen(false)}>
                    {language === "Hindi" ? "सदस्यता" : "Membership"}
                  </NavLink>
                  <NavLink to="/partners" className={mobileLinkClass} onClick={() => setOpen(false)}>
                    {language === "Hindi" ? "भागीदार" : "Partners"}
                  </NavLink>
                  <div className="my-2 h-px w-full bg-[#EEEAE0]" />
                </>
              )}

              {user ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#F6F3EC] border border-[#DED8CB]">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EAEFEA] text-sm font-semibold text-[#52685A]">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#242522] truncate">{user.name}</p>
                      <p className="text-xs text-[#6F7068]">{user.role}</p>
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
                    className="focus-ring flex w-full items-center justify-center gap-2 rounded-xl bg-[#FBF0EF] border border-[#F2D6D3] px-4 py-3 text-center text-xs font-semibold text-[#A64B44] transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                    {language === "Hindi" ? "लॉग आउट" : "Logout"}
                  </button>
                </div>
              ) : (
                <div className="space-y-2 pt-2">
                  <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-[#6F7068]">Portal Login</p>
                  <NavLink
                    to="/patient-portal"
                    className="focus-ring block rounded-xl border border-[#DED8CB] bg-[#F6F3EC] px-4 py-3 text-center text-xs font-semibold text-[#242522] transition-colors hover:bg-[#EEEAE0]"
                    onClick={() => setOpen(false)}
                  >
                    Patient Portal
                  </NavLink>
                  <NavLink
                    to="/stakeholder-portal"
                    className="focus-ring block rounded-xl bg-[#242522] px-4 py-3 text-center text-xs font-semibold text-[#FCFAF6] transition-colors hover:bg-[#343632]"
                    onClick={() => setOpen(false)}
                  >
                    Stakeholder / Investigator
                  </NavLink>
                </div>
              )}

              <div className="my-3 h-px w-full bg-[#EEEAE0]" />
              <button
                type="button"
                className="focus-ring flex items-center justify-center gap-2 rounded-xl border border-[#DED8CB] bg-[#F6F3EC] p-3 text-xs font-medium text-[#55564F] transition-colors hover:bg-[#EEEAE0]"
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
