import { ArrowRight, ShieldCheck, HeartHandshake, Microscope, UsersRound, Building2, Hospital, ClipboardCheck, BadgeCheck, Landmark } from "lucide-react";
import { Link } from "react-router-dom";
import { stakeholders } from "../data";

const ABOUT_IMAGES = {
  hero: "https://images.unsplash.com/photo-1504813184591-01572f98c85f?auto=format&fit=crop&w=1200&q=80",
  mission: "https://images.unsplash.com/photo-1551601651-2a8555f1a136?auto=format&fit=crop&w=600&q=80",
  vision: "https://images.unsplash.com/photo-1576671081837-49000212a370?auto=format&fit=crop&w=600&q=80",
};

export function About() {
  return (
    <div className="space-y-16 sm:space-y-20 pb-20">
      {/* ── Page Header ── */}
      <section className="pt-8 sm:pt-14 border-b border-[#E2DDD3] pb-12">
        <div className="container-page">
          <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">
                Why Shaktipeeth Exists
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#242522] sm:text-4xl lg:text-5xl leading-[1.15]">
                Making life-changing clinical trials <span className="font-serif italic font-medium text-[#52685A]">accessible across India</span>
              </h1>
              <p className="mt-4 text-sm sm:text-base text-[#55564F] leading-relaxed max-w-xl">
                India faces a significant and growing cancer and chronic disease burden, yet remains substantially underrepresented in international clinical trial activity. As a result, patients often miss out on promising treatments simply because trials are hard to find and navigate. We exist to change that.
              </p>
            </div>
            <div className="overflow-hidden rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-1.5 shadow-subtle">
              <img
                src={ABOUT_IMAGES.hero}
                alt="Clinical research collaboration in oncology"
                className="rounded-xl w-full h-64 object-cover"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ── Mission & Vision ── */}
      <section className="container-page">
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Mission */}
          <article className="card-warm overflow-hidden flex flex-col">
            <div className="overflow-hidden border-b border-[#EEEAE0]">
              <img src={ABOUT_IMAGES.mission} alt="Medical mission" className="h-44 w-full object-cover" loading="lazy" />
            </div>
            <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">Our Mission</span>
                <h2 className="mt-1.5 text-xl font-bold text-[#242522]">The right treatment for the right patient, close to home</h2>
                <p className="mt-3 text-xs sm:text-sm text-[#55564F] leading-relaxed">
                  To ensure that any patient in India who needs advanced therapy can easily find, understand, and safely access an ethical clinical trial without financial or informational barriers.
                </p>
              </div>
            </div>
          </article>

          {/* Vision */}
          <article className="card-warm overflow-hidden flex flex-col">
            <div className="overflow-hidden border-b border-[#EEEAE0]">
              <img src={ABOUT_IMAGES.vision} alt="Clinical vision" className="h-44 w-full object-cover" loading="lazy" />
            </div>
            <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">Our Vision</span>
                <h2 className="mt-1.5 text-xl font-bold text-[#242522]">India as a trusted global center for ethical clinical medicine</h2>
                <p className="mt-3 text-xs sm:text-sm text-[#55564F] leading-relaxed">
                  A future where Indian patients are among the first to benefit from life-saving medical discoveries, conducted with scientific rigor, complete transparency, and dignity.
                </p>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* ── Stakeholders Ecosystem ── */}
      <section className="container-page">
        <div className="max-w-2xl mb-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">Our Community</p>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-[#242522]">
            Supporting everyone in the clinical research journey
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-[#55564F] leading-relaxed">
            Clinical trials succeed when patients, doctors, hospitals, and researchers collaborate with transparency.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {stakeholders.map(({ title, description, icon: Icon }) => (
            <article key={title} className="card-warm-hover p-6 flex flex-col">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAEFEA] text-[#52685A] mb-4">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-[#242522]">{title}</h3>
              <p className="mt-2 text-xs text-[#55564F] leading-relaxed flex-1">{description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ── Ethical & Regulatory Safeguards ── */}
      <section className="container-page">
        <div className="max-w-2xl mb-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">Patient Safety & Ethics</p>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-[#242522]">
            Rigorous standards protecting every participant
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <article className="card-warm p-6 flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#52685A]">Patient Autonomy</span>
              <h3 className="mt-1 text-base font-bold text-[#242522]">Voluntary Informed Consent</h3>
              <p className="mt-2 text-xs sm:text-sm text-[#55564F] leading-relaxed">
                Joining a clinical trial is always your choice. You receive written information in your language outlining study goals, potential benefits, risks, and alternatives. You may leave at any time with no impact on your standard medical care.
              </p>
            </div>
          </article>
          <article className="card-warm p-6 flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#52685A]">National Oversight</span>
              <h3 className="mt-1 text-base font-bold text-[#242522]">CDSCO & ICMR Alignment</h3>
              <p className="mt-2 text-xs sm:text-sm text-[#55564F] leading-relaxed">
                All trial protocols listed on Shaktipeeth follow regulations set by the Central Drugs Standard Control Organisation (CDSCO) and ethical research guidelines from the Indian Council of Medical Research (ICMR).
              </p>
            </div>
          </article>
          <article className="card-warm p-6 flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#52685A]">Data Privacy</span>
              <h3 className="mt-1 text-base font-bold text-[#242522]">DPDP Act 2023 Compliance</h3>
              <p className="mt-2 text-xs sm:text-sm text-[#55564F] leading-relaxed">
                Your medical records, diagnostic reports, and contact information are encrypted with bank-level security. We never sell your data; it is shared only with certified medical teams you explicitly approve.
              </p>
            </div>
          </article>
        </div>
      </section>

      {/* ── Roadmap (Only True Current State) ── */}
      <section className="container-page">
        <div className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-8 sm:p-10 shadow-subtle">
          <div className="max-w-2xl mb-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">Our Progress</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#242522]">
              How the platform is growing
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <article className="rounded-xl border border-[#DED8CB] bg-[#F6F3EC] p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#52685A]">Phase 1 • Built</p>
              <h3 className="mt-2 text-sm font-bold text-[#242522]">Open Trial Directory & Patient Intake</h3>
              <p className="mt-1.5 text-xs text-[#55564F] leading-relaxed">
                Delivered a public clinical trial search engine with multi-center filters, secure patient inquiry intake, and site readiness criteria.
              </p>
            </article>
            <article className="rounded-xl border border-[#DED8CB] bg-[#F6F3EC] p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#52685A]">Phase 2 • In Progress</p>
              <h3 className="mt-2 text-sm font-bold text-[#242522]">Investigator Network & Navigator Support</h3>
              <p className="mt-1.5 text-xs text-[#55564F] leading-relaxed">
                Expanding oncologist registrations, verifying recruiting hospital trial sites, and providing one-on-one patient navigation assistance.
              </p>
            </article>
            <article className="rounded-xl border border-[#DED8CB] bg-[#F6F3EC] p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#52685A]">Phase 3 • Next Steps</p>
              <h3 className="mt-2 text-sm font-bold text-[#242522]">Multi-Lingual Guides & Regional Feasibility</h3>
              <p className="mt-1.5 text-xs text-[#55564F] leading-relaxed">
                Launching community webinars, multi-lingual patient education, and trial feasibility partnerships across non-metro hospitals.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* ── Membership CTA ── */}
      <section className="container-page">
        <div className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-8 sm:p-12 shadow-subtle text-center max-w-3xl mx-auto">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">Get Involved</p>
          <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#242522]">
            Join India's Clinical Research Community
          </h2>
          <p className="mt-3 text-xs sm:text-sm text-[#55564F] max-w-md mx-auto leading-relaxed">
            Whether you are a patient seeking options, a doctor with a trial protocol, or a hospital looking to build clinical trial readiness, we welcome your participation.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/membership"
              className="focus-ring inline-flex items-center gap-2 rounded-xl bg-[#242522] px-6 py-3.5 text-xs font-semibold tracking-wide text-[#FCFAF6] shadow-subtle transition-all duration-150 hover:bg-[#343632]"
            >
              <span>Explore Membership</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/contact"
              className="focus-ring inline-flex items-center gap-2 rounded-xl border border-[#DED8CB] bg-[#F6F3EC] px-6 py-3.5 text-xs font-semibold tracking-wide text-[#242522] transition-all duration-150 hover:bg-[#EEEAE0]"
            >
              <span>Contact the Secretariat</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
