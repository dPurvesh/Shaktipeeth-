import { ArrowRight, HeartHandshake, TrendingUp, Users, Building2, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import {
  focusAreas,
  newsItems,
  organization,
  partnerLogos,
  stats,
  whatWeDo,
} from "../data";

const HERO_IMAGES = [
  "https://images.unsplash.com/photo-1631549916768-4119b2e5f926?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1581595220892-b0739db3ba8c?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=800&q=80",
];

const FEATURE_IMAGES = [
  "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=600&q=80",
  "https://images.unsplash.com/photo-1551076805-e1869033e561?auto=format&fit=crop&w=600&q=80",
  "https://images.unsplash.com/photo-1559757175-5700dde675bc?auto=format&fit=crop&w=600&q=80",
  "https://images.unsplash.com/photo-1582560475093-ba66accbc424?auto=format&fit=crop&w=600&q=80",
];

export function Home() {
  return (
    <>
      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-navy min-h-[90vh] flex items-center">
        {/* Animated gradient background */}
        <div className="absolute inset-0 bg-gradient-to-br from-navy via-[#0e3a5e] to-[#0D9488]/30" />
        <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")" }} />
        
        {/* Floating glow orbs */}
        <div className="absolute top-20 right-1/4 w-96 h-96 bg-teal/20 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-10 left-1/4 w-72 h-72 bg-gold/15 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: "2s" }} />

        <div className="container-page relative z-10 grid gap-12 py-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-sm border border-white/15 px-4 py-2 mb-8">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-sm font-semibold text-emerald-300 tracking-wide">India's Clinical Research Network</span>
            </div>
            <h1 className="text-5xl font-extrabold leading-[1.1] text-white sm:text-6xl lg:text-7xl">
              {organization.split(":")[0]}
              <span className="block mt-2 bg-gradient-to-r from-teal to-emerald-300 bg-clip-text text-transparent">
                Clinical Trial Consortium
              </span>
            </h1>
            <p className="mt-6 max-w-lg text-lg text-slate-300 leading-relaxed">
              Accelerating ethical clinical research. Expanding patient access. Transforming cancer care across India.
            </p>
            <div className="mt-10 flex flex-col gap-4 sm:flex-row">
              <Link
                to="/patient-portal"
                className="group focus-ring inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal to-emerald-500 px-8 py-4 text-lg font-bold text-white shadow-lg shadow-teal/25 transition-all hover:shadow-xl hover:shadow-teal/30 hover:-translate-y-0.5"
              >
                Get Started
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
              <Link
                to="/about"
                className="focus-ring inline-flex items-center justify-center rounded-xl border border-white/20 bg-white/5 backdrop-blur-sm px-8 py-4 text-lg font-bold text-white transition-all hover:bg-white/10 hover:border-white/30"
              >
                Learn More
              </Link>
            </div>
          </div>
          
          {/* Image mosaic */}
          <div className="hidden lg:grid grid-cols-2 gap-4">
            <div className="space-y-4">
              <div className="overflow-hidden rounded-2xl shadow-2xl">
                <img src={HERO_IMAGES[0]} alt="Clinical research" className="h-48 w-full object-cover transition-transform duration-700 hover:scale-110" loading="lazy" />
              </div>
              <div className="overflow-hidden rounded-2xl shadow-2xl">
                <img src={HERO_IMAGES[1]} alt="Medical laboratory" className="h-64 w-full object-cover transition-transform duration-700 hover:scale-110" loading="lazy" />
              </div>
            </div>
            <div className="mt-8 space-y-4">
              <div className="overflow-hidden rounded-2xl shadow-2xl">
                <img src={HERO_IMAGES[2]} alt="Patient care" className="h-64 w-full object-cover transition-transform duration-700 hover:scale-110" loading="lazy" />
              </div>
              <div className="grid h-48 place-items-center rounded-2xl bg-gradient-to-br from-teal/20 to-gold/20 border border-white/10 backdrop-blur-sm">
                <div className="text-center">
                  <HeartHandshake className="mx-auto h-10 w-10 text-gold" />
                  <p className="mt-3 px-4 text-lg font-bold text-white">Coordinated Trial Network</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats Counter ── */}
      <section className="relative -mt-16 z-20">
        <div className="container-page">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 rounded-2xl bg-white p-3 shadow-xl shadow-navy/8">
            {stats.map((stat, i) => (
              <div key={stat.label} className={`flex items-center gap-4 rounded-xl p-5 ${i === 0 ? "bg-gradient-to-br from-teal to-emerald-500 text-white" : "bg-slate-50"}`}>
                <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-lg ${i === 0 ? "bg-white/20" : "bg-teal/10"}`}>
                  {i === 0 && <TrendingUp className="h-6 w-6 text-white" />}
                  {i === 1 && <Building2 className="h-6 w-6 text-teal" />}
                  {i === 2 && <Users className="h-6 w-6 text-teal" />}
                  {i === 3 && <ShieldCheck className="h-6 w-6 text-teal" />}
                </div>
                <div>
                  <p className={`text-2xl font-extrabold ${i === 0 ? "text-white" : "text-navy"}`}>{stat.value}</p>
                  <p className={`text-sm font-medium ${i === 0 ? "text-emerald-100" : "text-slate-500"}`}>{stat.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── What We Do ── */}
      <section className="py-24">
        <div className="container-page">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-sm font-bold uppercase tracking-widest text-teal">What we do</p>
            <h2 className="mt-3 text-4xl font-extrabold text-navy">Coordinated platform for ethical trials</h2>
            <p className="mt-4 text-slate-600">Aligning people, processes, and policy around patient access.</p>
          </div>
          <div className="mt-14 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {whatWeDo.map(({ title, description, icon: Icon }, i) => (
              <article key={title} className="group relative overflow-hidden rounded-2xl border border-slate-100 bg-white p-7 shadow-sm transition-all duration-300 hover:-translate-y-2 hover:shadow-xl hover:border-teal/30">
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-teal/5 to-transparent rounded-bl-full transition-all group-hover:from-teal/10" />
                <div className="relative">
                  {FEATURE_IMAGES[i] && (
                    <img src={FEATURE_IMAGES[i]} alt={title} className="h-40 w-full object-cover rounded-xl mb-5" loading="lazy" />
                  )}
                  <div className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-teal to-emerald-500 text-white shadow-md shadow-teal/20">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h3 className="mt-5 text-xl font-bold text-navy">{title}</h3>
                  <p className="mt-3 text-sm text-slate-600 leading-relaxed">{description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── Focus Areas ── */}
      <section className="py-20 bg-gradient-to-b from-slate-50 to-white">
        <div className="container-page">
          <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <p className="text-sm font-bold uppercase tracking-widest text-teal">Research focus</p>
              <h2 className="mt-3 text-4xl font-extrabold text-navy leading-tight">Cancer & rare disease innovation</h2>
              <p className="mt-4 text-slate-600 leading-relaxed">
                High-priority therapeutic areas where coordinated access changes patient outcomes.
              </p>
              <img
                src="https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?auto=format&fit=crop&w=600&q=80"
                alt="Medical research laboratory"
                className="mt-8 rounded-2xl shadow-lg w-full h-56 object-cover"
                loading="lazy"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {focusAreas.map(({ title, icon: Icon }) => (
                <div key={title} className="group flex items-center gap-4 rounded-xl border border-slate-100 bg-white p-5 shadow-sm transition-all hover:border-teal/30 hover:shadow-md hover:-translate-y-1">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-navy text-white shadow-md transition-all group-hover:bg-teal">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="font-bold text-navy">{title}</h3>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── News ── */}
      <section className="py-20">
        <div className="container-page">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end mb-12">
            <div>
              <p className="text-sm font-bold uppercase tracking-widest text-teal">Latest updates</p>
              <h2 className="mt-3 text-4xl font-extrabold text-navy">News & Events</h2>
            </div>
            <Link to="/news-events" className="focus-ring group inline-flex items-center gap-2 font-bold text-teal hover:text-navy transition-colors">
              View all
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {newsItems.map((item) => (
              <article key={item.id} className="group overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm transition-all duration-300 hover:-translate-y-2 hover:shadow-xl">
                <div className="overflow-hidden">
                  <img src={item.image} alt="" className="h-52 w-full object-cover transition-transform duration-500 group-hover:scale-110" loading="lazy" />
                </div>
                <div className="p-6">
                  <div className="flex flex-wrap gap-2 text-sm">
                    <span className="rounded-full bg-teal/10 px-3 py-1 font-semibold text-teal">{item.category}</span>
                    <span className="text-slate-400 font-medium">{item.date}</span>
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-navy leading-snug">{item.title}</h3>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── Partners ── */}
      <section className="py-14 border-t border-slate-100">
        <div className="container-page">
          <p className="text-center text-sm font-bold uppercase tracking-widest text-slate-400 mb-8">Trusted network collaborators</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 lg:grid-cols-10">
            {partnerLogos.map((logo) => (
              <div key={logo} className="grid h-16 place-items-center rounded-xl border border-slate-100 bg-white text-sm font-black text-navy shadow-sm transition-all hover:border-teal/30 hover:shadow-md">
                {logo}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="pb-20">
        <div className="container-page">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-navy via-[#0e3a5e] to-teal p-10 md:p-14 shadow-2xl">
            <div className="absolute top-0 right-0 w-72 h-72 bg-teal/20 rounded-full blur-[80px]" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-gold/15 rounded-full blur-[60px]" />
            <div className="relative grid gap-8 md:grid-cols-[1fr_auto] md:items-center">
              <div>
                <p className="text-sm font-bold uppercase tracking-widest text-gold">Patient Support</p>
                <h2 className="mt-3 text-3xl font-extrabold text-white sm:text-4xl">Looking for treatment options?</h2>
                <p className="mt-3 text-slate-300 max-w-xl">
                  Search recruiting trials, register your interest, and connect with a patient navigation team.
                </p>
              </div>
              <Link to="/patient-portal" className="focus-ring rounded-xl bg-gold px-8 py-4 text-center text-lg font-bold text-navy shadow-lg transition-all hover:bg-white hover:-translate-y-0.5">
                Register Now
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
