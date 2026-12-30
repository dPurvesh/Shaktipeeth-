import { useState } from "react";
import { ArrowRight, ChevronDown, Lock, ShieldCheck, Stethoscope } from "lucide-react";
import { Link } from "react-router-dom";

type PathId = "patients" | "doctors" | "sponsors";

const pathTabs: {
  id: PathId;
  label: string;
  eyebrow: string;
  heading: string;
  summary: string;
  steps: { num: string; title: string; desc: string }[];
  ctaLabel: string;
  ctaTo: string;
  secondaryLabel: string;
  secondaryTo: string;
}[] = [
  {
    id: "patients",
    label: "Patients & Families",
    eyebrow: "Free & confidential support",
    heading: "Understand your options and connect with verified research doctors.",
    summary:
      "Clinical trials test promising new treatments under strict ethics oversight. Joining is always voluntary, free of charge, and never compromises your standard medical care.",
    steps: [
      { num: "01", title: "Create your profile", desc: "Register securely in the Patient Portal and upload relevant reports." },
      { num: "02", title: "Connect with a doctor", desc: "Link with a verified investigator or patient advocate using their unique code." },
      { num: "03", title: "Track review & treatment", desc: "Follow doctor-submitted applications, consent requests, and active care updates." },
    ],
    ctaLabel: "Open Patient Portal",
    ctaTo: "/patient-portal",
    secondaryLabel: "Ask a Question",
    secondaryTo: "/express-interest?role=patient",
  },
  {
    id: "doctors",
    label: "Doctors & Hospitals",
    eyebrow: "Investigator-led network",
    heading: "Strengthen site readiness and collaborate on multi-centre studies.",
    summary:
      "Retain complete institutional governance and IEC independence while accessing mentorship, shared SOPs, trial opportunities, and structured patient referrals.",
    steps: [
      { num: "01", title: "Submit verification", desc: "Complete your credential review via the Stakeholder Portal." },
      { num: "02", title: "Connect patients & teams", desc: "Approve patient referrals, manage consents, and explore active research collaborations." },
      { num: "03", title: "Enroll & follow up", desc: "Submit applications for Admin clinical review and log active treatment progress." },
    ],
    ctaLabel: "Stakeholder Portal",
    ctaTo: "/stakeholder-portal",
    secondaryLabel: "Express Interest",
    secondaryTo: "/express-interest?role=investigator",
  },
  {
    id: "sponsors",
    label: "Pharma, CROs & Partners",
    eyebrow: "Execution & collaboration",
    heading: "Match promising therapies with capable sites and qualified investigators.",
    summary:
      "Coordinate feasibility, drug-pipeline collaborations, and quality-focused trial execution with blinded, privacy-first enrollment workflows.",
    steps: [
      { num: "01", title: "Join the ecosystem", desc: "Verify your organisation through the Stakeholder Portal." },
      { num: "02", title: "Post pipeline or bid", desc: "Pharma shares approved drugs and trials; CROs submit collaboration requests." },
      { num: "03", title: "Scale recruitment", desc: "Review Admin-approved enrollments through a privacy-blinded acceptance queue." },
    ],
    ctaLabel: "Stakeholder Portal",
    ctaTo: "/stakeholder-portal",
    secondaryLabel: "Partner With Us",
    secondaryTo: "/express-interest?role=industry",
  },
];

const programs = [
  { num: "01", title: "Investigator Development", desc: "Mentoring, buddy systems, PI development and investigator fostering." },
  { num: "02", title: "Research Site Excellence", desc: "Readiness assessments, gap identification, internal audits and research-centre development." },
  { num: "03", title: "Clinical Research Academy", desc: "Practical training in clinical research operations, GCP, regulation and research leadership." },
  { num: "04", title: "Trial Referral Network", desc: "Structured pathways to identify and connect eligible patients with appropriate trials." },
  { num: "05", title: "Precision Oncology", desc: "Support for molecular profiling, precision trials, translational science and MDT collaboration." },
  { num: "06", title: "Biobank & Biospecimens", desc: "Build collaborative capability for high-quality biospecimen collection and translational research." },
  { num: "07", title: "AI & Digital Innovation", desc: "Responsible use of AI, digital tools and data infrastructure to improve research efficiency." },
  { num: "08", title: "Investigator Advocacy", desc: "Give investigators a collective platform to surface barriers and shape solutions." },
];

const governanceBodies = [
  "Governing Council",
  "Scientific Advisory Board",
  "Trial Review & Steering",
  "Regulatory & Ethics",
  "Data & AI",
  "Patient Advisory Board",
  "International Advisory Board",
  "Disease-specific Committees",
];

const patientSafeguards = [
  {
    icon: ShieldCheck,
    title: "Voluntary Informed Consent",
    desc: "Participation is always optional. Every patient receives clear information on risks, benefits, and alternatives, and may withdraw at any time without affecting standard care.",
  },
  {
    icon: Lock,
    title: "DPDP 2023 Data Protection",
    desc: "Medical records live in private, folder-scoped encrypted storage accessible only to you, your explicitly approved treating doctor, and authorised reviewers.",
  },
  {
    icon: Stethoscope,
    title: "Independent Ethics Oversight",
    desc: "Every study stays under its institution’s Ethics Committee (IEC), NDCT Rules 2019, and ICH-GCP principles.",
  },
];

const faqItems = [
  {
    q: "What is a clinical trial?",
    a: "A clinical trial is a carefully regulated medical study that evaluates whether a new treatment, drug combination, or diagnostic approach is safe and effective for patients.",
  },
  {
    q: "Is there any cost for patients to use Shaktipeeth?",
    a: "No. Registration, patient navigation, connecting with verified doctors, and tracking your application status are completely free of charge for patients and families.",
  },
  {
    q: "Why are detailed trial protocols hidden behind login?",
    a: "Clinical study details and patient enrollment workflows involve sensitive medical and institutional information. Signing in protects patient privacy and ensures discussions happen with verified care teams.",
  },
  {
    q: "Can a patient leave a clinical trial after joining?",
    a: "Yes. Participation is strictly voluntary. You can withdraw consent at any point with zero impact on your ongoing standard medical care.",
  },
  {
    q: "How do hospitals retain their independence after joining?",
    a: "Shaktipeeth acts as a collaborative layer rather than replacing institutions. Every hospital keeps its own governance, IEC oversight, and research responsibilities while benefiting from shared expertise and opportunities.",
  },
  {
    q: "How can Pharma companies, CROs, or investigators get involved?",
    a: "Use the Express Interest form to start a conversation, or apply directly for credential verification through the Stakeholder Portal.",
  },
];

export function HowItWorks() {
  const [activePath, setActivePath] = useState<PathId>("patients");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const currentPath = pathTabs.find((p) => p.id === activePath) ?? pathTabs[0];

  return (
    <div className="bg-[#F5F9FC] text-[#172235]">
      {/* Page Hero */}
      <section className="site-hero relative overflow-hidden py-14 text-white sm:py-16">
        <div className="container-page relative z-10 max-w-4xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.08em]">
            Process, Governance & FAQ
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-[-0.03em] text-white sm:text-5xl">
            How Shaktipeeth Works
          </h1>
          <p className="hero-copy mt-3 max-w-2xl text-base leading-relaxed text-white/80">
            Step-by-step pathways for patients, investigators, hospitals, sponsors, and CROs — alongside our workstreams, ethics safeguards, and frequently asked questions.
          </p>
        </div>
      </section>

      {/* 1. Interactive "Choose Your Path" */}
      <section className="border-b border-[#D7E3EC] bg-white py-14 sm:py-16" id="choose-path">
        <div className="container-page">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="text-xs font-extrabold uppercase tracking-[0.13em] text-[#00A7A0]">Choose your path</div>
              <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.03em] text-[#0B2E59] sm:text-4xl">
                Simple steps for every participant.
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Choose your role"
              className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-[#D7E3EC] bg-[#F5F9FC] p-1.5"
            >
              {pathTabs.map((tab) => {
                const selected = tab.id === activePath;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActivePath(tab.id)}
                    className={`focus-ring rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                      selected
                        ? "bg-[#0B2E59] text-white shadow-subtle"
                        : "text-[#42576A] hover:bg-white hover:text-[#0B2E59]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div role="tabpanel" className="mt-8 rounded-3xl border border-[#D7E3EC] bg-[#F5F9FC] p-6 sm:p-8">
            <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#008F8A]">
                  {currentPath.eyebrow}
                </span>
                <h3 className="mt-2 text-xl font-bold leading-snug text-[#0B2E59] sm:text-2xl">
                  {currentPath.heading}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#42576A]">{currentPath.summary}</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    to={currentPath.ctaTo}
                    className="focus-ring inline-flex items-center gap-2 rounded-xl bg-[#00A7A0] px-5 py-3 text-xs font-bold text-white hover:bg-[#008F8A]"
                  >
                    <span>{currentPath.ctaLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    to={currentPath.secondaryTo}
                    className="focus-ring inline-flex items-center rounded-xl border border-[#D7E3EC] bg-white px-5 py-3 text-xs font-bold text-[#0B2E59] hover:bg-[#EEF7F8]"
                  >
                    {currentPath.secondaryLabel}
                  </Link>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {currentPath.steps.map((s) => (
                  <div key={s.num} className="rounded-2xl border border-[#D7E3EC] bg-white p-4 shadow-[0_2px_10px_rgba(11,46,89,0.03)]">
                    <span className="text-xs font-black text-[#00A7A0]">{s.num}</span>
                    <h4 className="mt-2.5 text-sm font-bold text-[#0B2E59]">{s.title}</h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#5B7083]">{s.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Programs & Workstreams */}
      <section className="py-16 sm:py-20" id="programs">
        <div className="container-page">
          <div className="max-w-3xl">
            <div className="text-xs font-extrabold uppercase tracking-[0.13em] text-[#00A7A0]">Programs & Workstreams</div>
            <h2 className="mt-2 text-3xl font-extrabold leading-[1.1] tracking-[-0.03em] text-[#0B2E59] sm:text-4xl">
              From investigator development to digital innovation.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#5B7083]">
              The consortium is built around practical programs that solve the barriers investigators and research centres face every day.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {programs.map((program) => (
              <article
                key={program.num}
                className="flex min-h-[172px] flex-col rounded-2xl border border-[#D7E3EC] bg-white p-5 transition-all duration-200 hover:-translate-y-1 hover:border-[#8ED8D2] hover:shadow-card"
              >
                <span className="text-xs font-black text-[#00A7A0]">{program.num}</span>
                <h3 className="mt-4 text-[17px] font-bold leading-snug text-[#0B2E59]">{program.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-[#5B7083]">{program.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Governance & Patient Safeguards */}
      <section className="bg-[#0B2E59] py-16 text-white sm:py-20" id="governance">
        <div className="container-page">
          <div className="max-w-3xl">
            <div className="text-xs font-extrabold uppercase tracking-[0.13em] text-[#6FE0D5]">Governance & Patient Protection</div>
            <h2 className="mt-2 text-3xl font-extrabold leading-[1.1] tracking-[-0.03em] text-white sm:text-4xl">
              Independent governance. Clear accountability.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-white/75">
              Shaktipeeth is built around transparent scientific, operational, regulatory and patient-facing safeguards.
            </p>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="rounded-3xl border border-white/15 bg-white/5 p-7">
              <h3 className="text-lg font-bold text-white">Core governance structure</h3>
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {governanceBodies.map((body) => (
                  <div key={body} className="rounded-xl bg-white/10 px-3.5 py-3 text-xs font-medium text-white/85">
                    {body}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-white/15 bg-white/5 p-7">
              <h3 className="text-lg font-bold text-white">Operational cores</h3>
              <p className="mt-3 text-sm leading-relaxed text-white/75">
                Shared expertise is organised through dedicated cores for clinical operations, regulatory support, biostatistics, data management, bioinformatics, pathology, molecular research and patient engagement.
              </p>
              <p className="mt-4 text-sm leading-relaxed text-white/75">
                The model is intentionally modular so new capabilities can be added as the consortium grows.
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {patientSafeguards.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="rounded-2xl border border-white/15 bg-white/5 p-5">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#00A7A0]/20 text-[#6FE0D5]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h4 className="text-sm font-bold text-white">{title}</h4>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-white/75">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. FAQ Accordion */}
      <section className="py-16 sm:py-20" id="faq">
        <div className="container-page max-w-4xl">
          <div className="text-center">
            <div className="text-xs font-extrabold uppercase tracking-[0.13em] text-[#00A7A0]">Common Questions</div>
            <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.03em] text-[#0B2E59] sm:text-4xl">
              Quick answers for patients & institutions
            </h2>
          </div>

          <div className="mt-10 divide-y divide-[#D7E3EC] overflow-hidden rounded-3xl border border-[#D7E3EC] bg-white shadow-[0_6px_24px_rgba(20,45,75,0.04)]">
            {faqItems.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="focus-ring flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-[#F5F9FC]"
                  >
                    <span className="text-sm font-bold text-[#0B2E59] sm:text-base">{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#008F8A] transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm leading-relaxed text-[#42576A]">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link
              to="/express-interest"
              className="focus-ring inline-flex items-center gap-2 rounded-xl bg-[#00A7A0] px-6 py-3 text-sm font-bold text-white hover:bg-[#008F8A]"
            >
              <span>Still have a question? Express Interest</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/patient-portal"
              className="focus-ring inline-flex items-center rounded-xl border border-[#D7E3EC] bg-white px-6 py-3 text-sm font-bold text-[#0B2E59] hover:bg-[#EEF7F8]"
            >
              Open Patient Portal
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
