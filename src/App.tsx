import { lazy, Suspense } from "react";
import { Route, Routes, Navigate } from "react-router-dom";
import { Layout } from "./components/Layout";
import { PageMeta } from "./components/PageMeta";
import { ADMIN_PATH } from "./constants/routes";

const Home = lazy(() => import("./pages/Home").then((module) => ({ default: module.Home })));
const About = lazy(() => import("./pages/About").then((module) => ({ default: module.About })));
const ClinicalTrials = lazy(() => import("./pages/ClinicalTrials").then((module) => ({ default: module.ClinicalTrials })));
const TrialDetail = lazy(() => import("./pages/TrialDetail").then((module) => ({ default: module.TrialDetail })));
const PatientPortal = lazy(() => import("./pages/PatientPortal").then((module) => ({ default: module.PatientPortal })));
const StakeholderPortal = lazy(() => import("./pages/StakeholderPortal").then((module) => ({ default: module.StakeholderPortal })));
const StakeholderLogin = lazy(() => import("./pages/StakeholderLogin").then((module) => ({ default: module.StakeholderLogin })));
const StakeholderVerify = lazy(() => import("./pages/StakeholderVerify").then((module) => ({ default: module.StakeholderVerify })));
const StakeholderDashboard = lazy(() => import("./pages/StakeholderDashboard").then((module) => ({ default: module.StakeholderDashboard })));
const Membership = lazy(() => import("./pages/Membership").then((module) => ({ default: module.Membership })));
const Resources = lazy(() => import("./pages/Resources").then((module) => ({ default: module.Resources })));
const NewsEvents = lazy(() => import("./pages/NewsEvents").then((module) => ({ default: module.NewsEvents })));
const Partners = lazy(() => import("./pages/Partners").then((module) => ({ default: module.Partners })));
const Contact = lazy(() => import("./pages/Contact").then((module) => ({ default: module.Contact })));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy").then((module) => ({ default: module.PrivacyPolicy })));
const Terms = lazy(() => import("./pages/Terms").then((module) => ({ default: module.Terms })));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard").then((module) => ({ default: module.AdminDashboard })));
const DoctorDashboard = lazy(() => import("./pages/DoctorDashboard").then((module) => ({ default: module.DoctorDashboard })));
const CroDashboard = lazy(() => import("./pages/CroDashboard").then((module) => ({ default: module.CroDashboard })));
const PharmaDashboard = lazy(() => import("./pages/PharmaDashboard").then((module) => ({ default: module.PharmaDashboard })));
const AdvocateDashboard = lazy(() => import("./pages/AdvocateDashboard").then((module) => ({ default: module.AdvocateDashboard })));
const NotFound = lazy(() => import("./pages/NotFound").then((module) => ({ default: module.NotFound })));
const VerifyEmail = lazy(() => import("./pages/VerifyEmail").then((module) => ({ default: module.VerifyEmail })));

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

export default function App() {
  return (
    <Suspense fallback={<RouteLoader />}>
      <PageMeta />
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/clinical-trials" element={<ClinicalTrials />} />
          <Route path="/clinical-trials/:trialId" element={<TrialDetail />} />
          <Route path="/patient-portal" element={<PatientPortal />} />
          <Route path="/patient-dashboard" element={<PatientPortal />} />
          <Route path="/stakeholder-portal" element={<StakeholderPortal />} />
          <Route path="/stakeholder-portal/login" element={<StakeholderLogin />} />
          <Route path="/stakeholder-portal/verify" element={<StakeholderVerify />} />
          <Route path="/stakeholder-verify" element={<Navigate to="/stakeholder-portal/verify" replace />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/stakeholder-dashboard" element={<StakeholderDashboard />} />
          <Route path="/membership" element={<Membership />} />
          <Route path="/resources" element={<Resources />} />
          <Route path="/news-events" element={<NewsEvents />} />
          <Route path="/partners" element={<Partners />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/terms-of-use" element={<Navigate to="/terms" replace />} />
          <Route path={ADMIN_PATH} element={<AdminDashboard />} />
          <Route path="/cro-dashboard" element={<CroDashboard />} />
          <Route path="/pharma-dashboard" element={<PharmaDashboard />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="/doctor-dashboard" element={<DoctorDashboard />} />
        <Route path="/advocate-dashboard" element={<AdvocateDashboard />} />
      </Routes>
    </Suspense>
  );
}
