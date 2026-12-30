import { Component, lazy, Suspense, type ReactNode } from "react";
import { Route, Routes, Navigate } from "react-router-dom";
import { Layout } from "./components/Layout";
import { Toasts } from "./components/Toasts";

const Home = lazy(() => import("./pages/Home").then((module) => ({ default: module.Home })));
const HowItWorks = lazy(() => import("./pages/HowItWorks").then((module) => ({ default: module.HowItWorks })));
const About = lazy(() => import("./pages/About").then((module) => ({ default: module.About })));
const ClinicalTrials = lazy(() => import("./pages/ClinicalTrials").then((module) => ({ default: module.ClinicalTrials })));
const TrialDetail = lazy(() => import("./pages/TrialDetail").then((module) => ({ default: module.TrialDetail })));
const PatientPortal = lazy(() => import("./pages/PatientPortal").then((module) => ({ default: module.PatientPortal })));
const StakeholderPortal = lazy(() => import("./pages/StakeholderPortal").then((module) => ({ default: module.StakeholderPortal })));
const StakeholderLogin = lazy(() => import("./pages/StakeholderLogin").then((module) => ({ default: module.StakeholderLogin })));
const StakeholderVerify = lazy(() => import("./pages/StakeholderVerify").then((module) => ({ default: module.StakeholderVerify })));
const StakeholderDashboard = lazy(() => import("./pages/StakeholderDashboard").then((module) => ({ default: module.StakeholderDashboard })));
const ExpressInterest = lazy(() => import("./pages/ExpressInterest").then((module) => ({ default: module.ExpressInterest })));
const Resources = lazy(() => import("./pages/Resources").then((module) => ({ default: module.Resources })));
const NewsEvents = lazy(() => import("./pages/NewsEvents").then((module) => ({ default: module.NewsEvents })));
const Partners = lazy(() => import("./pages/Partners").then((module) => ({ default: module.Partners })));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy").then((module) => ({ default: module.PrivacyPolicy })));
const Terms = lazy(() => import("./pages/Terms").then((module) => ({ default: module.Terms })));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard").then((module) => ({ default: module.AdminDashboard })));
const DoctorDashboard = lazy(() => import("./pages/DoctorDashboard").then((module) => ({ default: module.DoctorDashboard })));
const CroDashboard = lazy(() => import("./pages/CroDashboard").then((module) => ({ default: module.CroDashboard })));
const PharmaDashboard = lazy(() => import("./pages/PharmaDashboard").then((module) => ({ default: module.PharmaDashboard })));
const AdvocateDashboard = lazy(() => import("./pages/AdvocateDashboard").then((module) => ({ default: module.AdvocateDashboard })));
const NotFound = lazy(() => import("./pages/NotFound").then((module) => ({ default: module.NotFound })));

function RouteLoader() {
  return (
    <div className="container-page py-20" role="status" aria-live="polite">
      <div className="h-2 w-40 overflow-hidden rounded-full bg-slate-200">
        <div className="h-full w-1/2 animate-pulse rounded-full bg-teal" />
      </div>
      <p className="mt-4 font-bold text-navy">Loading page...</p>
    </div>
  );
}

class AppErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error("Unhandled route error:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F5F9FC] px-6 text-center">
          <div className="max-w-md rounded-2xl border border-[#D7E3EC] bg-white p-8 shadow-sm">
            <h1 className="text-xl font-bold text-[#0B2E59]">Something went wrong</h1>
            <p className="mt-2 text-sm text-[#5B7083]">
              This page encountered an unexpected error. Please reload to try again.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-xl bg-[#0B2E59] px-5 py-2.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#173B5D]"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <Suspense fallback={<RouteLoader />}>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/how-it-works" element={<HowItWorks />} />
            <Route path="/about" element={<About />} />
            <Route path="/clinical-trials" element={<ClinicalTrials />} />
            <Route path="/clinical-trials/:trialId" element={<TrialDetail />} />
            <Route path="/patient-portal" element={<PatientPortal />} />
            <Route path="/patient-dashboard" element={<PatientPortal />} />
            <Route path="/stakeholder-portal" element={<StakeholderPortal />} />
            <Route path="/stakeholder-portal/login" element={<StakeholderLogin />} />
            <Route path="/stakeholder-portal/verify" element={<StakeholderVerify />} />
            <Route path="/stakeholder-dashboard" element={<StakeholderDashboard />} />
            <Route path="/express-interest" element={<ExpressInterest />} />
            <Route path="/membership" element={<Navigate to="/express-interest" replace />} />
            <Route path="/contact" element={<Navigate to="/express-interest" replace />} />
            <Route path="/resources" element={<Resources />} />
            <Route path="/news-events" element={<NewsEvents />} />
            <Route path="/partners" element={<Partners />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/terms-of-use" element={<Navigate to="/terms" replace />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route path="/doctor-dashboard" element={<DoctorDashboard />} />
          <Route path="/advocate-dashboard" element={<AdvocateDashboard />} />
          <Route path="/cro-dashboard" element={<CroDashboard />} />
          <Route path="/pharma-dashboard" element={<PharmaDashboard />} />
        </Routes>
      </Suspense>
      <Toasts />
    </AppErrorBoundary>
  );
}
