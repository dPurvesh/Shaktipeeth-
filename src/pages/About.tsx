import { timeline, mission, stakeholders, vision } from "../data";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const ABOUT_IMAGES = {
  hero: "https://images.unsplash.com/photo-1504813184591-01572f98c85f?auto=format&fit=crop&w=1200&q=80",
  mission: "https://images.unsplash.com/photo-1551601651-2a8555f1a136?auto=format&fit=crop&w=600&q=80",
  vision: "https://images.unsplash.com/photo-1576671081837-49000212a370?auto=format&fit=crop&w=600&q=80",
  governance: [
    "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1559757148-5c350d0d3c56?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1581093458791-9f3c3250a8b0?auto=format&fit=crop&w=400&q=80",
  ],
};

export function About() {
  return (
    <>
      {/* ── Hero Banner ── */}
      <section className="relative overflow-hidden bg-navy py-24">
        <div className="absolute inset-0 bg-gradient-to-br from-navy via-[#0e3a5e] to-teal/30" />
        <div className="absolute top-10 right-1/4 w-80 h-80 bg-teal/15 rounded-full blur-[100px]" />
        <div className="container-page relative z-10 grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-emerald-300">About Shaktipeeth</p>
            <h1 className="mt-4 text-4xl font-extrabold text-white sm:text-5xl leading-tight">
              A national consortium for <span className="bg-gradient-to-r from-teal to-emerald-300 bg-clip-text text-transparent">equitable clinical research</span>
            </h1>
            <p className="mt-5 text-lg text-slate-300 leading-relaxed max-w-lg">
              Connecting hospitals, investigators, sponsors, and patient advocacy groups within one coordinated network.
            </p>
          </div>
          <div className="hidden lg:block">
            <img src={ABOUT_IMAGES.hero} alt="Clinical research collaboration" className="rounded-2xl shadow-2xl w-full h-72 object-cover" loading="lazy" />
          </div>
        </div>
      </section>

      {/* ── Mission & Vision ── */}
      <section className="py-20">
        <div className="container-page grid gap-6 lg:grid-cols-2">
          <article className="group relative overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm transition-all hover:shadow-xl hover:-translate-y-1">
            <img src={ABOUT_IMAGES.mission} alt="Medical mission" className="h-48 w-full object-cover" loading="lazy" />
            <div className="p-7">
              <p className="text-sm font-bold uppercase tracking-widest text-teal">Mission</p>
              <h2 className="mt-2 text-2xl font-extrabold text-navy">Right treatment, right patient, right time</h2>
              <p className="mt-4 text-slate-600 leading-relaxed">{mission}</p>
            </div>
          </article>
          <article className="group relative overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm transition-all hover:shadow-xl hover:-translate-y-1">
            <img src={ABOUT_IMAGES.vision} alt="Clinical vision" className="h-48 w-full object-cover" loading="lazy" />
            <div className="p-7">
              <p className="text-sm font-bold uppercase tracking-widest text-teal">Vision</p>
              <h2 className="mt-2 text-2xl font-extrabold text-navy">India as a global trial hub</h2>
              <p className="mt-4 text-slate-600 leading-relaxed">{vision}</p>
            </div>
          </article>
        </div>
      </section>

      {/* ── Stakeholders ── */}
      <section className="py-20 bg-gradient-to-b from-slate-50 to-white">
        <div className="container-page">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-sm font-bold uppercase tracking-widest text-teal">Key stakeholders</p>
            <h2 className="mt-3 text-4xl font-extrabold text-navy">Built for the full ecosystem</h2>
            <p className="mt-4 text-slate-600">Diverse stakeholders working together for ethical, accessible clinical trials.</p>
          </div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {stakeholders.map(({ title, description, icon: Icon }) => (
              <article key={title} className="group rounded-2xl border border-slate-100 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-2 hover:shadow-xl hover:border-teal/30">
                <div className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-teal to-emerald-500 text-white shadow-md shadow-teal/20">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="mt-5 text-xl font-bold text-navy">{title}</h3>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── Governance ── */}
      <section className="py-20">
        <div className="container-page">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-bold uppercase tracking-widest text-teal">Governance</p>
            <h2 className="mt-3 text-4xl font-extrabold text-navy">Leadership & Governing Body</h2>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {["Clinical Advisory Council", "Patient Access & Ethics Forum", "Operations & Quality Board"].map((group, i) => (
              <article key={group} className="group overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm transition-all duration-300 hover:-translate-y-2 hover:shadow-xl">
                <div className="overflow-hidden">
                  <img src={ABOUT_IMAGES.governance[i]} alt={group} className="h-48 w-full object-cover transition-transform duration-500 group-hover:scale-110" loading="lazy" />
                </div>
                <div className="p-6">
                  <h3 className="text-xl font-bold text-navy">{group}</h3>
                  <p className="mt-2 text-sm text-slate-600">Consortium leaders, institutional representatives, and patient advisors.</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── Timeline ── */}
      <section className="relative overflow-hidden bg-navy py-20 text-white">
        <div className="absolute inset-0 bg-gradient-to-br from-navy via-[#0e3a5e] to-teal/20" />
        <div className="absolute top-0 left-1/3 w-64 h-64 bg-teal/10 rounded-full blur-[80px]" />
        <div className="container-page relative z-10">
          <p className="text-sm font-bold uppercase tracking-widest text-gold">Milestones</p>
          <h2 className="mt-3 text-4xl font-extrabold text-white">Consortium Timeline</h2>
          <div className="mt-12 grid gap-5 md:grid-cols-4">
            {timeline.map((item) => (
              <article key={item.year} className="group rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm p-6 transition-all hover:bg-white/10 hover:border-teal/40">
                <p className="text-4xl font-extrabold text-gold">{item.year}</p>
                <h3 className="mt-4 text-lg font-bold">{item.title}</h3>
                <p className="mt-3 text-sm text-slate-300 leading-relaxed">{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-20">
        <div className="container-page">
          <div className="flex flex-col items-center text-center gap-6 rounded-3xl bg-gradient-to-r from-slate-50 to-teal/5 border border-slate-100 p-12 md:p-16">
            <h2 className="text-3xl font-extrabold text-navy">Ready to join the consortium?</h2>
            <p className="text-slate-600 max-w-md">Become a part of India's largest clinical research network.</p>
            <Link to="/membership" className="group focus-ring inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-teal to-emerald-500 px-8 py-4 text-lg font-bold text-white shadow-lg shadow-teal/25 transition-all hover:shadow-xl hover:-translate-y-0.5">
              Apply for Membership
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
