import { timeline, mission, stakeholders, vision } from "../data";
import { SectionHeader } from "../components/SectionHeader";

export function About() {
  return (
    <>
      <section className="bg-mist py-16 contrast-surface">
        <div className="container-page">
          <SectionHeader
            eyebrow="About Shaktipeeth"
            title="A national consortium for stronger, more equitable clinical research"
            description="Shaktipeeth is a collaborative, multi-stakeholder initiative established to strengthen the clinical research ecosystem in India by connecting hospitals, investigators, sponsors, CROs, SMOs, regulators, patient advocacy groups, and policy makers within a coordinated network."
          />
          <p className="mt-6 max-w-4xl text-lg text-slate-700">
            The consortium supports institutions with standard guidelines, SOPs, checklists, workshops, training, operational
            guidance, and research collaboration so trial capabilities can expand across the country with consistency and trust.
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="container-page grid gap-6 lg:grid-cols-2">
          <article className="contrast-panel rounded-md border border-slate-200 bg-white p-8 shadow-sm">
            <p className="text-sm font-bold uppercase tracking-wide text-teal">Mission</p>
            <h2 className="mt-2 text-2xl font-bold text-navy">Right treatment, right patient, right time</h2>
            <p className="mt-4 text-lg text-slate-700">{mission}</p>
          </article>
          <article className="contrast-panel rounded-md border border-slate-200 bg-white p-8 shadow-sm">
            <p className="text-sm font-bold uppercase tracking-wide text-teal">Vision</p>
            <h2 className="mt-2 text-2xl font-bold text-navy">India as a global trial hub</h2>
            <p className="mt-4 text-lg text-slate-700">{vision}</p>
          </article>
        </div>
      </section>

      <section className="bg-mist py-16 contrast-surface">
        <div className="container-page">
          <SectionHeader
            eyebrow="Key stakeholders"
            title="Designed for the full research ecosystem"
            description="The consortium brings together diverse stakeholders whose coordinated work determines whether clinical trials are ethical, feasible, high quality, and accessible."
          />
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {stakeholders.map(({ title, description, icon: Icon }) => (
              <article key={title} className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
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

      <section className="py-16">
        <div className="container-page">
          <SectionHeader eyebrow="Governance" title="Leadership and governing body" />
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {["Clinical Advisory Council", "Patient Access and Ethics Forum", "Operations and Quality Board"].map((group) => (
              <article key={group} className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
                <div className="h-24 rounded-md bg-gradient-to-br from-navy via-teal to-gold opacity-90" aria-hidden="true" />
                <h3 className="mt-5 text-xl font-bold text-navy">{group}</h3>
                <p className="mt-3 text-slate-700">
                  Placeholder profiles for consortium leaders, institutional representatives, and patient advisors.
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-navy py-16 text-white">
        <div className="container-page">
          <p className="text-sm font-bold uppercase tracking-wide text-gold">Milestones</p>
          <h2 className="mt-2 text-3xl font-bold leading-tight text-white sm:text-4xl">Consortium timeline</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-4">
            {timeline.map((item) => (
              <article key={item.year} className="rounded-md border border-white/15 bg-white/8 p-5">
                <p className="text-3xl font-bold text-gold">{item.year}</p>
                <h3 className="mt-3 text-xl font-bold">{item.title}</h3>
                <p className="mt-3 text-slate-200">{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
