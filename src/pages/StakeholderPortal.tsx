import { Building2, ClipboardCheck, UsersRound, ArrowRight, ShieldCheck, Microscope } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { useEffect } from "react";

export function StakeholderPortal() {
  const { user, authLoading } = useApp();
  const navigate = useNavigate();

  useEffect(() => {
    if (authLoading || !user) return;
    if (
      user.role === "Doctor" ||
      user.role === "Patient Advocate" ||
      user.role === "CRO" ||
      user.role === "Pharma Company"
    ) {
      navigate("/stakeholder-dashboard", { replace: true });
    }
  }, [user, authLoading, navigate]);

  return (
    <div className="space-y-16 sm:space-y-20 pb-20">
      {/* ── Page Hero ── */}
      <section className="pt-8 sm:pt-14 border-b border-[#D7E3EC] pb-14">
        <div className="container-page">
          <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D7E3EC] bg-white px-3.5 py-1 text-xs font-semibold text-[#008F8A] shadow-subtle mb-6">
                <span className="h-1.5 w-1.5 rounded-full bg-[#00A7A0]" />
                <span>Investigators, CROs & Sponsors</span>
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-[#0B2E59] sm:text-4xl lg:text-5xl leading-tight">
                Stakeholder & Research Collaboration Portal
              </h1>

              <p className="mt-4 text-sm sm:text-base text-[#42576A] leading-relaxed">
                Submit multicenter trial proposals, review institutional recruitment readiness, track operational milestones, and coordinate investigator feasibility.
              </p>
              
              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <Link
                  to="/stakeholder-portal/login"
                  className="focus-ring inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B2E59] px-6 py-3.5 text-xs font-semibold tracking-wide text-[#FFFFFF] shadow-subtle transition-all duration-150 hover:bg-[#173B5D]"
                >
                  <span>Stakeholder Sign In</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/stakeholder-portal/verify"
                  className="focus-ring inline-flex items-center justify-center rounded-xl border border-[#D7E3EC] bg-white px-6 py-3.5 text-xs font-semibold tracking-wide text-[#0B2E59] transition-all duration-150 hover:bg-[#EEF7F8]"
                >
                  <span>Apply for Credential Verification</span>
                </Link>
              </div>

              <div className="mt-8 pt-6 border-t border-[#D7E3EC] flex items-center gap-6 text-xs text-[#5B7083]">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#008F8A]" />
                  <span>NMR & GCP Verified Access</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Microscope className="h-4 w-4 text-[#008F8A]" />
                  <span>CDSCO Aligned Studies</span>
                </div>
              </div>
            </div>

            <div className="hidden lg:grid grid-cols-2 items-start gap-4">
              <div className="overflow-hidden rounded-2xl border border-[#D7E3EC] bg-white p-1.5 shadow-subtle">
                <img
                  src="/images/stakeholder-investigator.jpg"
                  alt="Clinical investigator reviewing trial documentation on a laptop with a stethoscope"
                  className="h-72 w-full object-cover object-center rounded-xl"
                />
              </div>
              <div className="mt-8 overflow-hidden rounded-2xl border border-[#D7E3EC] bg-white p-1.5 shadow-subtle">
                <img
                  src="/images/stakeholder-research.jpg"
                  alt="Biomedical researcher analyzing clinical samples with a microscope in a laboratory"
                  className="h-72 w-full object-cover object-center rounded-xl"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Capabilities Grid ── */}
      <section className="container-page">
        <div className="max-w-2xl mb-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#008F8A]">Consortium Operations</p>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-[#0B2E59]">
            Streamlined Trial Governance
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-[#42576A] leading-relaxed">
            Essential operational capabilities available to verified investigators, clinical sites, and industry partners.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              title: "Site Readiness & GCP SOPs",
              text: "Track ethics review board approvals, site readiness metrics, investigator training certifications, and protocol feasibility data.",
              icon: Building2,
            },
            {
              title: "Recruitment Coordination",
              text: "Monitor target recruitment curves, patient navigation referrals, site onboarding, and enrollment pacing across states.",
              icon: UsersRound,
            },
            {
              title: "Regulatory Progress Tracking",
              text: "Review milestone reviews, interim progress reports, safety monitoring escalation, and CDSCO compliance documentation.",
              icon: ClipboardCheck,
            },
          ].map(({ title, text, icon: Icon }) => (
            <article key={title} className="card-warm-hover p-6 sm:p-7 flex flex-col justify-between">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E4F8F6] text-[#008F8A] mb-4">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-bold text-[#0B2E59]">{title}</h3>
                <p className="mt-2 text-xs sm:text-sm text-[#42576A] leading-relaxed">{text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
