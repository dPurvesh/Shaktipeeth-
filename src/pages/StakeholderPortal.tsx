import { Building2, ClipboardCheck, UsersRound } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { SectionHeader } from "../components/SectionHeader";
import { useApp } from "../context/AppContext";
import { useEffect } from "react";

export function StakeholderPortal() {
  const { user } = useApp();
  const navigate = useNavigate();

  useEffect(() => {
    if (user?.role === "Investigator") {
      navigate("/stakeholder-dashboard", { replace: true });
    }
  }, [user?.role, navigate]);

  return (
    <>
      <section className="bg-mist py-24 contrast-surface">
        <div className="container-page max-w-4xl text-center">
          <SectionHeader
            eyebrow="Stakeholder portal"
            title="Trial collaboration workspace for hospitals, investigators, sponsors, and CROs"
            description="Submit trial proposals, review recruitment readiness, track operational progress, and coordinate stakeholder responsibilities through a single consortium-facing portal."
          />
          
          <div className="mt-12 flex flex-col items-center justify-center gap-6 sm:flex-row">
            <Link
              to="/stakeholder-portal/verify"
              className="focus-ring inline-flex w-full items-center justify-center rounded-md bg-navy px-8 py-4 text-lg font-bold text-white hover:bg-teal sm:w-auto"
            >
              Apply for Verification
            </Link>
            <Link
              to="/stakeholder-portal/login"
              className="focus-ring inline-flex w-full items-center justify-center rounded-md border-2 border-slate-300 bg-white px-8 py-4 text-lg font-bold text-navy hover:border-teal sm:w-auto"
            >
              Already verified? Login &rarr;
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-navy py-20 text-white">
        <div className="container-page grid gap-8 md:grid-cols-3">
          {[
            { title: "Site readiness", text: "Track SOPs, ethics committee readiness, investigator training, and feasibility inputs.", icon: Building2 },
            { title: "Recruitment planning", text: "Monitor target enrollment, patient awareness activities, and referral pathways.", icon: UsersRound },
            { title: "Progress reporting", text: "Review consortium status, bottlenecks, and next-step actions for trial activation.", icon: ClipboardCheck },
          ].map(({ title, text, icon: Icon }) => (
            <article key={title} className="rounded-md border border-white/15 bg-white/8 p-8 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gold/10">
                <Icon className="h-8 w-8 text-gold" aria-hidden="true" />
              </div>
              <h2 className="mt-6 text-xl font-bold">{title}</h2>
              <p className="mt-3 leading-relaxed text-slate-300">{text}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
