import {
  Building2,
  ChevronDown,
  Compass,
  FlaskConical,
  Home,
  Languages,
  LayoutDashboard,
  LogOut,
  Menu,
  Newspaper,
  Settings,
  X,
} from "lucide-react";
import { Fragment, useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { navItems } from "../data";
import { Logo } from "./Logo";

export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  
  const [showLoginDropdown, setShowLoginDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  const loginRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  const { t } = useTranslation();
  const { language, setLanguage, user, logout } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setOpen(false);
    setShowLoginDropdown(false);
    setShowUserDropdown(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 15);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        setShowLoginDropdown(false);
        setShowUserDropdown(false);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (loginRef.current && !loginRef.current.contains(target)) setShowLoginDropdown(false);
      if (userRef.current && !userRef.current.contains(target)) setShowUserDropdown(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const tabIconFor = (href: string) => {
    if (href === "/") return Home;
    if (href === "/how-it-works") return Compass;
    if (href === "/about") return Building2;
    if (href === "/news-events") return Newspaper;
    return FlaskConical;
  };

  const desktopLinkClass = ({ isActive }: { isActive: boolean }) =>
    `focus-ring group relative inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-[13px] transition-all duration-150 2xl:px-3.5 ${
      isActive
        ? "bg-white font-semibold text-[#0B2E59] shadow-[0_2px_8px_rgba(11,46,89,0.09)] ring-1 ring-[#D7E3EC]"
        : "font-medium text-[#52687C] hover:bg-white/65 hover:text-[#0B2E59]"
    }`;

  const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
    `focus-ring flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm transition-colors ${
      isActive
        ? "bg-[#E4F8F6] font-semibold text-[#0B2E59] ring-1 ring-[#BDE9E4]"
        : "font-medium text-[#42576A] hover:bg-[#EEF7F8] hover:text-[#0B2E59]"
    }`;

  const labelFor = (label: string) => t(label);
  const visibleNavItems = navItems.filter((item) => item.href !== "/clinical-trials" || Boolean(user));
  const primaryNavItems = visibleNavItems.filter((item) => item.href !== "/resources");

  const getDashboardRoute = () => {
    if (!user) return "/";
    if (user.role === "Admin") return "/admin";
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
          ? "bg-[#F5F9FC]/95 backdrop-blur-md border-b border-[#D7E3EC] shadow-subtle"
          : "bg-[#F5F9FC] border-b border-[#D7E3EC]"
      }`}
    >
      <div className="container-page flex h-[4.5rem] items-center justify-between gap-4 py-2 xl:gap-6">
        <Logo />
        
        {/* Desktop Navigation */}
        {!location.pathname.startsWith("/admin") && (
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 rounded-2xl border border-[#D7E3EC] bg-[#EAF1F6] p-1 shadow-[inset_0_1px_2px_rgba(11,46,89,0.06)] xl:flex"
          >
            {primaryNavItems.map((item) => {
              const Icon = tabIconFor(item.href);
              return (
                <Fragment key={item.href}>
                  <NavLink to={item.href} end={item.href === "/"} className={desktopLinkClass}>
                    {({ isActive }) => (
                      <>
                        <Icon
                          className={`h-3.5 w-3.5 shrink-0 transition-colors ${
                            isActive ? "text-[#00A7A0]" : "text-[#7A90A3] group-hover:text-[#008F8A]"
                          }`}
                          aria-hidden="true"
                        />
                        <span>{labelFor(item.label)}</span>
                      </>
                    )}
                  </NavLink>
                </Fragment>
              );
            })}
          </nav>
        )}
        
        {/* Right side controls */}
        <div className="hidden items-center gap-2.5 xl:flex">
          <button
            type="button"
            className="focus-ring inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#D7E3EC] bg-white px-3 text-xs font-semibold text-[#42576A] shadow-[0_1px_2px_rgba(11,46,89,0.04)] transition-all hover:border-[#B7D0DD] hover:text-[#0B2E59]"
            onClick={() => setLanguage(language === "English" ? "Hindi" : "English")}
            title={t("Toggle language")}
            aria-label={t("Toggle language")}
          >
            <Languages className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{language === "English" ? "EN" : "हिं"}</span>
          </button>

          {!isDashboardRoute && (
            <NavLink
              to="/express-interest"
              className={({ isActive }) =>
                `focus-ring inline-flex h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-xl px-4 text-xs font-bold tracking-wide text-white shadow-[0_6px_16px_rgba(0,167,160,0.22)] transition-all hover:bg-[#008F8A] ${
                  isActive
                    ? "bg-[#008F8A] ring-2 ring-[#00A7A0]/35 ring-offset-2 ring-offset-[#F5F9FC]"
                    : "bg-[#00A7A0]"
                }`
              }
            >
              {t("Express Interest")}
            </NavLink>
          )}

          {user ? (
            <div className="relative" ref={userRef}>
              <button
                type="button"
                aria-expanded={showUserDropdown}
                aria-haspopup="menu"
                onClick={() => setShowUserDropdown(!showUserDropdown)}
                className="focus-ring flex h-10 shrink-0 items-center gap-2.5 rounded-full border border-[#D7E3EC] bg-white p-1 pr-3.5 transition-all hover:border-[#B7D0DD] hover:shadow-subtle"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E4F8F6] text-xs font-semibold text-[#008F8A]">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <span className="text-xs font-medium text-[#0B2E59] max-w-[100px] truncate">{user.name}</span>
                <ChevronDown className={`h-3 w-3 text-[#5B7083] transition-transform duration-200 ${showUserDropdown ? "rotate-180" : ""}`} />
              </button>
              {showUserDropdown && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl border border-[#D7E3EC] bg-white p-1.5 shadow-dropdown animate-in fade-in slide-in-from-top-1 duration-150">
                  <div className="border-b border-[#E5EEF4] px-3.5 py-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8C7355]">{user.role}</p>
                    <p className="text-xs font-medium text-[#0B2E59] truncate mt-0.5">{user.email}</p>
                  </div>
                  <div className="p-1 space-y-0.5">
                    {!isDashboardRoute && (
                      <>
                        <NavLink
                          to={dashboardRoute}
                          onClick={() => setShowUserDropdown(false)}
                          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#42576A] transition-colors hover:bg-[#F2EFE7] hover:text-[#0B2E59]"
                        >
                          <LayoutDashboard className="h-3.5 w-3.5 text-[#008F8A]" />
                          <span>{language === "Hindi" ? "डैशबोर्ड" : "Dashboard"}</span>
                        </NavLink>
                        <NavLink
                          to={dashboardRoute}
                          onClick={() => setShowUserDropdown(false)}
                          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#42576A] transition-colors hover:bg-[#F2EFE7] hover:text-[#0B2E59]"
                        >
                          <Settings className="h-3.5 w-3.5 text-[#008F8A]" />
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
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#A64B44] transition-colors hover:bg-[#FFF3F2]"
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
                aria-expanded={showLoginDropdown}
                aria-haspopup="menu"
                onClick={() => setShowLoginDropdown(!showLoginDropdown)}
                className="focus-ring inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#0B2E59] px-4 text-xs font-semibold tracking-wide text-[#FFFFFF] shadow-[0_6px_16px_rgba(11,46,89,0.16)] transition-all hover:bg-[#173B5D]"
              >
                <span>{t("Sign In / Portals")}</span>
                <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${showLoginDropdown ? "rotate-180" : ""}`} />
              </button>
              {showLoginDropdown && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-[#D7E3EC] bg-white p-1.5 shadow-dropdown animate-in fade-in slide-in-from-top-1 duration-150">
                  <div className="px-3 py-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5B7083]">
                      {language === "Hindi" ? "पोर्टल चुनें" : "Select Portal"}
                    </p>
                  </div>
                  <div className="p-0.5 space-y-0.5">
                    <NavLink
                      to="/patient-portal"
                      onClick={() => setShowLoginDropdown(false)}
                      className="block rounded-lg px-3 py-2 text-xs font-medium text-[#42576A] transition-colors hover:bg-[#F2EFE7] hover:text-[#0B2E59]"
                    >
                      {language === "Hindi" ? "पेशेंट पोर्टल" : "Patient Portal"}
                    </NavLink>
                    <NavLink
                      to="/stakeholder-portal"
                      onClick={() => setShowLoginDropdown(false)}
                      className="block rounded-lg px-3 py-2 text-xs font-medium text-[#42576A] transition-colors hover:bg-[#F2EFE7] hover:text-[#0B2E59]"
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
          className="focus-ring relative z-50 grid h-9 w-9 place-items-center rounded-xl border border-[#D7E3EC] bg-white text-[#0B2E59] transition-colors hover:bg-[#EEF7F8] xl:hidden"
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
          <div className="absolute inset-0 bg-[#0B2E59]/40 backdrop-blur-sm" onClick={() => setOpen(false)} aria-hidden="true" />
          <div
            id="mobile-navigation"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation drawer"
            className="absolute right-0 top-0 bottom-0 w-[85%] max-w-sm flex flex-col bg-white px-6 py-20 outline-none shadow-modal overflow-y-auto animate-in slide-in-from-right-full duration-200"
          >
            <nav className="flex flex-col gap-1.5" aria-label="Mobile navigation">
              {!location.pathname.startsWith("/admin") && (
                <>
                  {primaryNavItems.map((item) => {
                    const Icon = tabIconFor(item.href);
                    return (
                      <NavLink
                        key={item.href}
                        to={item.href}
                        end={item.href === "/"}
                        className={mobileLinkClass}
                        onClick={() => setOpen(false)}
                      >
                        {({ isActive }) => (
                          <>
                            <Icon
                              className={`h-4 w-4 shrink-0 ${isActive ? "text-[#00A7A0]" : "text-[#7A90A3]"}`}
                              aria-hidden="true"
                            />
                            <span>{labelFor(item.label)}</span>
                          </>
                        )}
                      </NavLink>
                    );
                  })}
                  <NavLink to="/express-interest" className={mobileLinkClass} onClick={() => setOpen(false)}>
                    {t("Express Interest")}
                  </NavLink>
                  <div className="my-2 h-px w-full bg-[#EEF7F8]" />
                </>
              )}

              {user ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#F5F9FC] border border-[#D7E3EC]">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E4F8F6] text-sm font-semibold text-[#008F8A]">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#0B2E59] truncate">{user.name}</p>
                      <p className="text-xs text-[#5B7083]">{user.role}</p>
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
                    className="focus-ring flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFF3F2] border border-[#FFD3CF] px-4 py-3 text-center text-xs font-semibold text-[#A64B44] transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                    {language === "Hindi" ? "लॉग आउट" : "Logout"}
                  </button>
                </div>
              ) : (
                <div className="space-y-2 pt-2">
                  <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-[#5B7083]">{t("Portal Login")}</p>
                  <NavLink
                    to="/patient-portal"
                    className="focus-ring block rounded-xl border border-[#D7E3EC] bg-[#F5F9FC] px-4 py-3 text-center text-xs font-semibold text-[#0B2E59] transition-colors hover:bg-[#EEF7F8]"
                    onClick={() => setOpen(false)}
                  >
                    {t("Patient Portal")}
                  </NavLink>
                  <NavLink
                    to="/stakeholder-portal"
                    className="focus-ring block rounded-xl bg-[#0B2E59] px-4 py-3 text-center text-xs font-semibold text-[#FFFFFF] transition-colors hover:bg-[#173B5D]"
                    onClick={() => setOpen(false)}
                  >
                    {t("Stakeholder / Investigator")}
                  </NavLink>
                </div>
              )}

              <div className="my-3 h-px w-full bg-[#EEF7F8]" />
              <button
                type="button"
                className="focus-ring flex items-center justify-center gap-2 rounded-xl border border-[#D7E3EC] bg-[#F5F9FC] p-3 text-xs font-medium text-[#42576A] transition-colors hover:bg-[#EEF7F8]"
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
