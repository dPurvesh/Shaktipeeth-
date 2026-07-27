import { Building2, ClipboardCheck, UsersRound, ArrowRight } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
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
      <section className="relative overflow-hidden bg-navy min-h-[85vh] flex items-center">
        <div className="absolute inset-0 bg-gradient-to-br from-navy via-[#0e3a5e] to-teal/20" />
        <div className="absolute top-20 right-1/4 w-96 h-96 bg-gold/10 rounded-full blur-[120px]" />
        
        <div className="container-page relative z-10 grid gap-12 py-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-widest text-gold mb-4">Stakeholder Portal</p>
            <h1 className="text-4xl font-extrabold text-white sm:text-5xl leading-tight">
              Trial Collaboration Workspace
            </h1>
            <p className="mt-6 text-lg text-slate-300 leading-relaxed">
              Submit trial proposals, review recruitment readiness, track operational progress, and coordinate stakeholder responsibilities through a single consortium-facing portal.
            </p>
            
            <div className="mt-10 flex flex-col gap-4 sm:flex-row">
              <Link
                to="/stakeholder-portal/login"
                className="group focus-ring inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal to-emerald-500 px-8 py-4 text-lg font-bold text-white shadow-lg shadow-teal/25 transition-all hover:shadow-xl hover:shadow-teal/30 hover:-translate-y-0.5"
              >
                Login
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
              <Link
                to="/stakeholder-portal/verify"
                className="focus-ring inline-flex items-center justify-center rounded-xl border border-white/20 bg-white/5 backdrop-blur-sm px-8 py-4 text-lg font-bold text-white transition-all hover:bg-white/10 hover:border-white/30"
              >
                Apply for Verification
              </Link>
            </div>
          </div>
          
          <div className="hidden lg:grid grid-cols-2 gap-4">
            <div className="space-y-4">
              <div className="overflow-hidden rounded-3xl shadow-2xl">
                <img src="https://images.unsplash.com/photo-1551076805-e1869033e561?auto=format&fit=crop&w=600&q=80" alt="Laboratory" className="h-64 w-full object-cover opacity-90 transition-transform duration-700 hover:scale-110 hover:opacity-100" loading="lazy" />
              </div>
            </div>
            <div className="mt-12 space-y-4">
              <div className="overflow-hidden rounded-3xl shadow-2xl">
                <img src="https://images.unsplash.com/photo-1581093458791-9f3c3250a8b0?auto=format&fit=crop&w=600&q=80" alt="Medical team" className="h-64 w-full object-cover opacity-90 transition-transform duration-700 hover:scale-110 hover:opacity-100" loading="lazy" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-24 bg-gradient-to-b from-slate-50 to-white">
        <div className="container-page">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <p className="text-sm font-bold uppercase tracking-widest text-teal">Capabilities</p>
            <h2 className="mt-3 text-4xl font-extrabold text-navy">Streamlined Trial Operations</h2>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              { title: "Site readiness", text: "Track SOPs, ethics committee readiness, investigator training, and feasibility inputs.", icon: Building2 },
              { title: "Recruitment planning", text: "Monitor target enrollment, patient awareness activities, and referral pathways.", icon: UsersRound },
              { title: "Progress reporting", text: "Review consortium status, bottlenecks, and next-step actions for trial activation.", icon: ClipboardCheck },
            ].map(({ title, text, icon: Icon }) => (
              <article key={title} className="group rounded-3xl border border-slate-100 bg-white p-8 text-center shadow-sm transition-all duration-300 hover:-translate-y-2 hover:shadow-xl hover:border-teal/30">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-navy to-[#0e3a5e] shadow-md transition-transform group-hover:scale-110 group-hover:from-teal group-hover:to-emerald-500">
                  <Icon className="h-7 w-7 text-gold group-hover:text-white transition-colors" aria-hidden="true" />
                </div>
                <h3 className="mt-6 text-xl font-extrabold text-navy">{title}</h3>
                <p className="mt-3 leading-relaxed text-slate-600">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
