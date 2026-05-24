import { ArrowRight, HeartHandshake } from "lucide-react";
import { Link } from "react-router-dom";
import {
  ecosystemNodes,
  focusAreas,
  newsItems,
  organization,
  partnerLogos,
  stats,
  tagline,
  whatWeDo,
} from "../data";
import { SectionHeader } from "../components/SectionHeader";

function EcosystemVisual() {
  return (
    <div className="contrast-panel relative overflow-hidden rounded-md border border-slate-200 bg-white p-6 shadow-sm">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(13,148,136,0.12),transparent_58%)]" aria-hidden="true" />
      <div className="relative grid gap-4 lg:grid-cols-[1fr_220px_1fr]">
        <div className="grid gap-3">
          {ecosystemNodes.slice(0, 5).map(({ label, icon: Icon }) => (
            <div key={label} className="flex items-center gap-3 rounded-md border border-slate-200 bg-white p-3">
              <span className="grid h-10 w-10 place-items-center rounded-md bg-teal/10 text-teal">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="font-bold text-navy">{label}</span>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-center">
          <div className="grid h-52 w-52 place-items-center rounded-full border-8 border-teal/20 bg-navy text-center text-white shadow-soft">
            <div>
              <HeartHandshake className="mx-auto h-10 w-10 text-gold" aria-hidden="true" />
              <p className="mt-3 px-6 text-lg font-bold leading-tight">Coordinated Trial Access Network</p>
            </div>
          </div>
        </div>
        <div className="grid gap-3">
          {ecosystemNodes.slice(5).map(({ label, icon: Icon }) => (
            <div key={label} className="flex items-center gap-3 rounded-md border border-slate-200 bg-white p-3">
              <span className="grid h-10 w-10 place-items-center rounded-md bg-gold/15 text-amber-700">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="font-bold text-navy">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Home() {
  return (
    <>
      <section className="bg-medical-hero bg-cover bg-center text-white">
        <div className="container-page grid min-h-[680px] items-center py-20 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="max-w-4xl">
            <p className="mb-4 inline-flex rounded-full bg-white/12 px-4 py-2 text-sm font-bold uppercase tracking-wide text-gold ring-1 ring-white/20">
              Multi-stakeholder clinical research platform
            </p>
            <h1 className="text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">{organization}</h1>
            <p className="mt-6 max-w-3xl text-xl leading-relaxed text-slate-100 sm:text-2xl">{tagline}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/clinical-trials"
                className="focus-ring inline-flex items-center justify-center gap-2 rounded-md bg-teal px-6 py-4 text-lg font-bold text-white shadow-soft transition hover:bg-teal/90"
              >
                Find a Clinical Trial
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
              <Link
                to="/membership"
                className="focus-ring inline-flex items-center justify-center rounded-md border border-white/60 bg-white/10 px-6 py-4 text-lg font-bold text-white transition hover:bg-white hover:text-navy"
              >
                Join the Consortium
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-slate-200 bg-white py-6 contrast-surface">
        <div className="container-page grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-md border border-slate-200 bg-mist p-5 text-center">
              <p className="text-3xl font-bold text-navy">{stat.value}</p>
              <p className="mt-1 font-semibold text-slate-700">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="py-16">
        <div className="container-page">
          <SectionHeader
            eyebrow="What we do"
            title="A coordinated platform for ethical, efficient trials"
            description="Shaktipeeth strengthens the clinical research ecosystem by aligning people, processes, knowledge, and policy dialogue around patient access."
          />
          <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {whatWeDo.map(({ title, description, icon: Icon }) => (
              <article key={title} className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-soft">
                <div className="grid h-12 w-12 place-items-center rounded-md bg-teal/10 text-teal">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="mt-5 text-xl font-bold text-navy">{title}</h3>
                <p className="mt-3 text-slate-700">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-mist py-16 contrast-surface">
        <div className="container-page">
          <SectionHeader
            eyebrow="Research focus"
            title="Built for cancer and rare disease innovation"
            description="The consortium supports high-priority therapeutic areas where coordinated trial access can change patient outcomes."
          />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {focusAreas.map(({ title, icon: Icon }) => (
              <div key={title} className="contrast-panel flex min-h-28 items-center gap-4 rounded-md border border-slate-200 bg-white p-5">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-md bg-navy text-white">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="text-lg font-bold text-navy">{title}</h3>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="container-page grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
          <SectionHeader
            eyebrow="Stakeholder ecosystem"
            title="One network, many accountable partners"
            description="Patients, investigators, hospitals, sponsors, operational partners, regulators, and advocacy groups work from a shared foundation of trust, ethics, and scientific quality."
          />
          <EcosystemVisual />
        </div>
      </section>

      <section className="bg-mist py-16 contrast-surface">
        <div className="container-page">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <SectionHeader eyebrow="Latest news" title="News and events" />
            <Link to="/news-events" className="focus-ring inline-flex items-center gap-2 rounded-md text-base font-bold text-teal hover:text-navy">
              View all updates
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {newsItems.map((item) => (
              <article key={item.id} className="contrast-panel overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm">
                <img src={item.image} alt="" className="h-48 w-full object-cover" loading="lazy" />
                <div className="p-5">
                  <div className="flex flex-wrap gap-2 text-sm font-bold">
                    <span className="rounded-full bg-teal/10 px-3 py-1 text-teal">{item.category}</span>
                    <span className="text-slate-500">{item.date}</span>
                  </div>
                  <h3 className="mt-4 text-xl font-bold text-navy">{item.title}</h3>
                  <p className="mt-3 text-slate-700">{item.summary}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="py-12">
        <div className="container-page">
          <p className="text-center text-sm font-bold uppercase tracking-wide text-slate-500">Selected network collaborators</p>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5 lg:grid-cols-10">
            {partnerLogos.map((logo) => (
              <div key={logo} className="contrast-panel grid h-20 place-items-center rounded-md border border-slate-200 bg-white text-sm font-black text-navy shadow-sm">
                {logo}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="pb-16">
        <div className="container-page">
          <div className="rounded-md bg-navy p-8 text-white shadow-soft md:p-10">
            <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
              <div>
                <p className="text-sm font-bold uppercase tracking-wide text-gold">Patient support</p>
                <h2 className="mt-2 text-3xl font-bold">Are you a patient looking for treatment options?</h2>
                <p className="mt-3 max-w-3xl text-slate-200">
                  Search recruiting trials, register your interest, and connect with a patient navigation team that can help you
                  discuss options with your treating doctor.
                </p>
              </div>
              <Link to="/patient-portal" className="focus-ring rounded-md bg-gold px-6 py-4 text-center text-lg font-bold text-navy hover:bg-white">
                Start Patient Registration
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
