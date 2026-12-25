import { Outlet, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { HindiTranslationLayer } from "./HindiTranslationLayer";
import { Toasts } from "./Toasts";
import { ADMIN_PATH } from "../constants/routes";

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [pathname]);

  return null;
}

const HIDE_FOOTER_ROUTES = new Set([
  "/patient-portal",
  "/stakeholder-portal/login",
  "/stakeholder-portal/verify",
  "/stakeholder-verify",
  "/verify-email",
  ADMIN_PATH,
]);

export function Layout() {
  const { pathname } = useLocation();
  const showFooter = !HIDE_FOOTER_ROUTES.has(pathname);

  return (
    <div className="min-h-screen bg-[#F6F3EC] text-[#242522] contrast-surface flex flex-col selection:bg-[#52685A]/20">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <ScrollToTop />
      <Header />
      <HindiTranslationLayer />
      <main id="main-content" tabIndex={-1} className="flex-1">
        <Outlet />
      </main>
      {showFooter && <Footer />}
      <Toasts />
    </div>
  );
}
