import { Building2, ClipboardCheck, UsersRound, ArrowRight, ShieldCheck, Microscope } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { useEffect } from "react";

export function StakeholderPortal() {
  const { user } = useApp();
  const navigate = useNavigate();

  useEffect(() => {
    if (user?.role === "Doctor") {
      navigate("/stakeholder-dashboard", { replace: true });
    }
  }, [user?.role, navigate]);

  return (
    <div className="space-y-16 sm:space-y-20 pb-20">
      {/* ── Page Hero ── */}
      <section className="pt-8 sm:pt-14 border-b border-[#E2DDD3] pb-14">
        <div className="container-page">
          <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#DED8CB] bg-[#FCFAF6] px-3.5 py-1 text-xs font-semibold text-[#52685A] shadow-subtle mb-6">
                <span className="h-1.5 w-1.5 rounded-full bg-[#52685A]" />
                <span>Investigators, CROs & Sponsors</span>
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-[#242522] sm:text-4xl lg:text-5xl leading-tight">
                Stakeholder & Research Collaboration Portal
              </h1>

              <p className="mt-4 text-sm sm:text-base text-[#55564F] leading-relaxed">
                Submit multicenter trial proposals, review institutional recruitment readiness, track operational milestones, and coordinate investigator feasibility.
              </p>
              
              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <Link
                  to="/stakeholder-portal/login"
                  className="focus-ring inline-flex items-center justify-center gap-2 rounded-xl bg-[#242522] px-6 py-3.5 text-xs font-semibold tracking-wide text-[#FCFAF6] shadow-subtle transition-all duration-150 hover:bg-[#343632]"
                >
                  <span>Stakeholder Sign In</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/stakeholder-portal/verify"
                  className="focus-ring inline-flex items-center justify-center rounded-xl border border-[#DED8CB] bg-[#FCFAF6] px-6 py-3.5 text-xs font-semibold tracking-wide text-[#242522] transition-all duration-150 hover:bg-[#EEEAE0]"
                >
                  <span>Apply for Credential Verification</span>
                </Link>
              </div>

              <div className="mt-8 pt-6 border-t border-[#E2DDD3] flex items-center gap-6 text-xs text-[#6F7068]">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#52685A]" />
                  <span>NMR & GCP Verified Access</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Microscope className="h-4 w-4 text-[#52685A]" />
                  <span>CDSCO Aligned Studies</span>
                </div>
              </div>
            </div>

            <div className="hidden lg:grid grid-cols-2 gap-4">
              <div className="overflow-hidden rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-1.5 shadow-subtle">
                <img
                  src="https://images.unsplash.com/photo-1551076805-e1869033e561?auto=format&fit=crop&w=600&q=80"
                  alt="Medical research facility"
                  className="h-64 w-full object-cover rounded-xl"
                  loading="lazy"
                />
              </div>
              <div className="mt-8 overflow-hidden rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-1.5 shadow-subtle">
                <img
                  src="https://images.unsplash.com/photo-1581093458791-9f3c3250a8b0?auto=format&fit=crop&w=600&q=80"
                  alt="Clinical investigator team"
                  className="h-64 w-full object-cover rounded-xl"
                  loading="lazy"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Capabilities Grid ── */}
      <section className="container-page">
        <div className="max-w-2xl mb-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">Consortium Operations</p>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-[#242522]">
            Streamlined Trial Governance
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-[#55564F] leading-relaxed">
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
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAEFEA] text-[#52685A] mb-4">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-bold text-[#242522]">{title}</h3>
                <p className="mt-2 text-xs sm:text-sm text-[#55564F] leading-relaxed">{text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
