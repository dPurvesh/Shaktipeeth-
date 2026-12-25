import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { ADMIN_PATH } from "../constants/routes";

const SITE_NAME = "Shaktipeeth Clinical Trial Consortium";

interface MetaEntry {
  title: string;
  description: string;
}

const ROUTE_META: Record<string, MetaEntry> = {
  "/": {
    title: "Shaktipeeth: Clinical Trial Consortium India",
    description:
      "Accelerating oncology and rare disease clinical trials across India through ethical collaboration, patient navigation, and research excellence.",
  },
  "/about": {
    title: `About | ${SITE_NAME}`,
    description:
      "Learn about Shaktipeeth's mission, vision, governance, and national collaborative oncology research ecosystem in India.",
  },
  "/clinical-trials": {
    title: `Clinical Trials Directory | ${SITE_NAME}`,
    description:
      "Search active oncology and rare disease clinical trials across India with live ClinicalTrials.gov integration.",
  },
  "/patient-portal": {
    title: `Patient Portal | ${SITE_NAME}`,
    description:
      "Sign in or register for patient navigation, clinical trial matching, secure medical document storage, and application tracking.",
  },
  "/patient-dashboard": {
    title: `Patient Dashboard | ${SITE_NAME}`,
    description:
      "Manage your clinical trial applications, bookmarks, documents, and doctor connections.",
  },
  "/stakeholder-portal": {
    title: `Stakeholder Portal | ${SITE_NAME}`,
    description:
      "Institutional collaboration portal for oncology investigators, hospitals, pharma sponsors, CROs, and patient advocates.",
  },
  "/stakeholder-portal/login": {
    title: `Stakeholder Sign In | ${SITE_NAME}`,
    description:
      "Sign in to your verified institutional oncology trial workspace.",
  },
  "/stakeholder-portal/verify": {
    title: `Credential Verification | ${SITE_NAME}`,
    description:
      "Submit your institutional credentials for verification and access to the Shaktipeeth clinical trial network.",
  },
  "/verify-email": {
    title: `Verify Email | ${SITE_NAME}`,
    description: "Confirm your email address to activate your Shaktipeeth portal account.",
  },
  "/stakeholder-dashboard": {
    title: `Stakeholder Dashboard | ${SITE_NAME}`,
    description:
      "Coordinate trial proposals, site readiness, and research operations.",
  },
  "/membership": {
    title: `Consortium Membership | ${SITE_NAME}`,
    description:
      "Apply to join India's collaborative oncology clinical trial network for hospitals, doctors, sponsors, CROs, and advocates.",
  },
  "/resources": {
    title: `Resources & SOPs | ${SITE_NAME}`,
    description:
      "Audience-specific clinical trial guides, SOPs, GCP checklists, and patient education materials.",
  },
  "/news-events": {
    title: `News & Events | ${SITE_NAME}`,
    description:
      "Latest consortium briefings, regulatory updates, research announcements, and educational workshops.",
  },
  "/partners": {
    title: `Our Partners | ${SITE_NAME}`,
    description:
      "Explore the participating research institutions, hospitals, sponsors, and partners in the Shaktipeeth network.",
  },
  "/contact": {
    title: `Contact Us | ${SITE_NAME}`,
    description:
      "Reach the Shaktipeeth Consortium Secretariat for patient trial navigation, investigator onboarding, or partnership inquiries.",
  },
  "/privacy-policy": {
    title: `Privacy Policy | ${SITE_NAME}`,
    description:
      "How Shaktipeeth protects patient and institutional data under Indian DPDP guidelines.",
  },
  "/terms": {
    title: `Terms of Use | ${SITE_NAME}`,
    description:
      "Terms and conditions governing use of the Shaktipeeth Clinical Trial Consortium platform.",
  },
  [ADMIN_PATH]: {
    title: `Admin Console | ${SITE_NAME}`,
    description: "Authorized consortium administration and operations console.",
  },
  "/doctor-dashboard": {
    title: `Doctor Dashboard | ${SITE_NAME}`,
    description: "Manage patients, trial referrals, consents, and research opportunities.",
  },
  "/advocate-dashboard": {
    title: `Advocate Dashboard | ${SITE_NAME}`,
    description: "Support connected patients and coordinate specialist referrals.",
  },
  "/cro-dashboard": {
    title: `CRO Dashboard | ${SITE_NAME}`,
    description: "Coordinate investigator recruitment and sponsor collaborations.",
  },
  "/pharma-dashboard": {
    title: `Pharma Dashboard | ${SITE_NAME}`,
    description: "Manage research pipelines, CRO bids, and clinical trial applications.",
  },
};

function updateMetaTag(selector: string, attribute: "content" | "href", value: string) {
  const el = document.querySelector(selector);
  if (el) {
    el.setAttribute(attribute, value);
  }
}

export function PageMeta() {
  const { pathname } = useLocation();

  useEffect(() => {
    const entry =
      ROUTE_META[pathname] ??
      (pathname.startsWith("/clinical-trials/")
        ? {
            title: `Trial Details | ${SITE_NAME}`,
            description:
              "Detailed protocol overview, eligibility criteria, sites, and investigator information.",
          }
        : {
            title: `Page Not Found | ${SITE_NAME}`,
            description:
              "The requested Shaktipeeth resource or portal page could not be found.",
          });

    document.title = entry.title;
    const url = `https://shaktipeethtrials.org${pathname === "/" ? "/" : pathname}`;
    updateMetaTag('meta[name="description"]', "content", entry.description);
    updateMetaTag('meta[property="og:title"]', "content", entry.title);
    updateMetaTag('meta[property="og:description"]', "content", entry.description);
    updateMetaTag('meta[property="og:url"]', "content", url);
    updateMetaTag('meta[name="twitter:title"]', "content", entry.title);
    updateMetaTag('meta[name="twitter:description"]', "content", entry.description);
    updateMetaTag('link[rel="canonical"]', "href", url);
  }, [pathname]);

  return null;
}
