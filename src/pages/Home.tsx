import { useEffect, useState } from "react";
import { ArrowRight, CalendarDays, Check, Lock, Newspaper, ShieldCheck, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { formatAudienceLabel, isWorkshopPast } from "../constants/workshops";
import { useApp } from "../context/AppContext";
import { fetchNewsItems, fetchPublicWorkshops } from "../lib/supabaseApi";

const pillars = [
  {
    num: "01",
    title: "Connect",
    desc: "Bring hospitals, investigators, academic centres, laboratories, industry and patient stakeholders into a coordinated national network.",
  },
  {
    num: "02",
    title: "Strengthen",
    desc: "Identify operational gaps, improve site readiness, support quality systems and help investigators build sustainable research capability.",
  },
  {
    num: "03",
    title: "Accelerate",
    desc: "Enable efficient multi-centre trials, investigator-led research, precision oncology and translational research with patient access at the centre.",
  },
];

const missionChecks = [
  "Expand access to high-quality clinical trials and innovative therapies.",
  "Strengthen investigator-led and academic research.",
  "Build capacity in operations, regulation, data, biostatistics and translational science.",
  "Standardise quality while respecting institutional governance and IEC oversight.",
];

const networkItems = [
  {
    title: "Trial collaboration",
    desc: "Match research opportunities with capable sites and investigators for multi-centre studies.",
  },
  {
    title: "Investigator voice",
    desc: "Create a structured forum for investigators to raise barriers, share solutions and influence research priorities.",
  },
  {
    title: "Site excellence",
    desc: "Use gap assessment, internal audit support, SOP development and mentoring to improve research readiness.",
  },
  {
    title: "Patient participation",
    desc: "Keep patient access, navigation and representation embedded in the research ecosystem.",
  },
];

type PreviewNewsItem = {
  id: string;
  title: string;
  tagline?: string;
  date?: string;
  category?: string;
};

type PreviewEventItem = {
  id: string;
  title: string;
  tagline?: string;
  event_date?: string;
  hospital_name?: string | null;
  allowed_roles?: string[];
};

export function Home() {
  const { user } = useApp();
  const [latestNews, setLatestNews] = useState<PreviewNewsItem[]>([]);
  const [upcomingEvents, setUpcomingEvents] = useState<PreviewEventItem[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchNewsItems().catch(() => []),
      fetchPublicWorkshops().catch(() => []),
    ]).then(([news, events]) => {
      if (!active) return;
      setLatestNews((news || []).slice(0, 2));
      const upcoming = (events || []).filter(
        (ev) => ev.status === "published" && !isWorkshopPast(ev.event_date, ev.duration_minutes),
      );
      setUpcomingEvents(upcoming.slice(0, 1));
    });
    return () => {
      active = false;
    };
  }, []);

  const getDashboardRoute = () => {
    if (!user) return "/express-interest";
    if (user.role === "Admin") return "/admin";
    if (user.role === "Doctor") return "/doctor-dashboard";
    if (user.role === "Patient Advocate") return "/advocate-dashboard";
    if (user.role === "CRO") return "/cro-dashboard";
    if (user.role === "Pharma Company") return "/pharma-dashboard";
    return "/patient-portal";
  };

  const primaryHref = user ? getDashboardRoute() : "/express-interest";
  const primaryLabel = user ? "Go to Dashboard" : "Express Interest";
  const hasUpdates = latestNews.length > 0 || upcomingEvents.length > 0;

  return (
    <div className="bg-[#F5F9FC] text-[#172235]">
      {/* ── 1. Hero Section + Assurance Strip ── */}
      <section className="site-hero relative overflow-hidden text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-40 -top-48 h-[520px] w-[520px] rounded-full bg-[#00A7A0]/20 blur-xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-44 -left-36 h-[320px] w-[320px] rounded-full bg-[#28B67A]/15 blur-xl"
        />

        <div className="container-page relative z-10 py-14 sm:py-20 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:gap-16">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-white">
                <span className="h-2 w-2 rounded-full bg-[#5CE0BD] shadow-[0_0_0_5px_rgba(92,224,189,0.16)]" />
                India’s collaborative clinical research ecosystem
              </span>

              <h1 className="mt-6 max-w-2xl text-4xl font-extrabold leading-[1.03] tracking-[-0.04em] text-white sm:text-5xl lg:text-[64px]">
                Better trials.
                <br />
                <span className="text-[#67DDD1]">Stronger investigators.</span>
                <br />
                Faster access.
              </h1>

              <p className="hero-copy mt-5 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
                Shaktipeeth connects patients, hospitals, investigators, academic institutions, laboratories, industry and advocacy voices to accelerate ethical cancer and rare disease research in India.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to={primaryHref}
                  className="focus-ring inline-flex items-center justify-center gap-2 rounded-xl bg-[#00A7A0] px-5 py-3.5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(0,167,160,0.28)] transition-all hover:-translate-y-0.5 hover:bg-[#008F8A]"
                >
                  <span>{primaryLabel}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/how-it-works"
                  className="focus-ring inline-flex items-center justify-center rounded-xl border border-white/25 bg-white/5 px-5 py-3.5 text-sm font-bold text-white transition-colors hover:bg-white/15"
                >
                  How it works
                </Link>
                {!user && (
                  <Link
                    to="/patient-portal"
                    className="focus-ring inline-flex items-center justify-center rounded-xl px-3 py-3.5 text-sm font-semibold text-[#8EE8DE] transition-colors hover:text-white"
                  >
                    Patient Portal →
                  </Link>
                )}
              </div>

              {/* Assurance Strip */}
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 border-t border-white/15 pt-6 text-xs font-medium text-white/80">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#67DDD1]" aria-hidden="true" />
                  IEC Reviewed
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-4 w-4 text-[#67DDD1]" aria-hidden="true" />
                  DPDP 2023 Protected
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-[#67DDD1]" aria-hidden="true" />
                  Zero Cost for Patients
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-[#67DDD1]" aria-hidden="true" />
                  NDCT Rules 2019
                </span>
              </div>
            </div>

            <aside className="site-hero-card rounded-3xl border border-white/15 bg-white/10 p-6 shadow-[0_25px_70px_rgba(0,0,0,0.2)] backdrop-blur-lg">
              <div className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#8EE8DE]">
                What Shaktipeeth brings together
              </div>
              <h3 className="mt-2.5 text-xl font-bold leading-snug text-white sm:text-2xl">
                One network. Shared standards. More research opportunities.
              </h3>
              <div className="mt-5 grid grid-cols-2 gap-2.5">
                {[
                  { title: "Multi-centre", sub: "Trial collaboration" },
                  { title: "Investigator", sub: "Development & mentorship" },
                  { title: "Quality", sub: "Standardised operations" },
                  { title: "Patients", sub: "Access & representation" },
                ].map((m) => (
                  <div key={m.title} className="rounded-2xl border border-white/10 bg-white/10 p-4">
                    <strong className="block text-lg font-extrabold text-white sm:text-xl">{m.title}</strong>
                    <span className="mt-0.5 block text-xs text-white/70">{m.sub}</span>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* ── 2. Why Shaktipeeth ── */}
      <section className="py-16 sm:py-20" id="about">
        <div className="container-page">
          <div className="max-w-3xl">
            <div className="text-xs font-extrabold uppercase tracking-[0.13em] text-[#00A7A0]">Why Shaktipeeth</div>
            <h2 className="mt-2 text-3xl font-extrabold leading-[1.1] tracking-[-0.03em] text-[#0B2E59] sm:text-4xl lg:text-[42px]">
              Build the ecosystem, not another isolated research centre.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#5B7083] sm:text-lg">
              Shaktipeeth strengthens existing institutional capabilities through collaboration, shared expertise, common operating standards and practical support.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {pillars.map((item) => (
              <article
                key={item.num}
                className="rounded-2xl border border-[#D7E3EC] bg-white p-6 shadow-[0_6px_24px_rgba(20,45,75,0.04)] transition-all hover:border-[#B7D0DD] hover:shadow-card"
              >
                <div className="grid h-11 w-11 place-items-center rounded-xl bg-[#E4F8F6] text-sm font-black text-[#00A7A0]">
                  {item.num}
                </div>
                <h3 className="mt-4 text-xl font-bold text-[#0B2E59]">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5B7083]">{item.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── 3. Vision & Mission ── */}
      <section className="border-y border-[#D7E3EC] bg-white py-16 sm:py-20">
        <div className="container-page">
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div>
              <div className="text-xs font-extrabold uppercase tracking-[0.13em] text-[#00A7A0]">Vision & Mission</div>
              <h2 className="mt-2 text-3xl font-extrabold leading-[1.1] tracking-[-0.03em] text-[#0B2E59] sm:text-4xl">
                Make India a globally recognised force in clinical research.
              </h2>
              <blockquote className="my-6 border-l-4 border-[#00A7A0] py-1.5 pl-5 text-xl font-bold leading-snug text-[#0B2E59] sm:text-2xl">
                “Collaboration should make good research easier to start, easier to execute and easier for patients to access.”
              </blockquote>
              <div className="grid gap-3">
                {missionChecks.map((text) => (
                  <div key={text} className="flex items-start gap-3 text-sm text-[#42576A] sm:text-[15px]">
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#E7F7EF] text-[#28B67A]">
                      <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
                    </span>
                    <span>{text}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-[#D7E3EC] bg-[#F5F9FC] p-7 shadow-[0_6px_24px_rgba(20,45,75,0.04)] sm:p-8">
              <div className="text-xs font-extrabold uppercase tracking-[0.13em] text-[#00A7A0]">Our operating principle</div>
              <h3 className="mt-2 text-2xl font-extrabold tracking-[-0.02em] text-[#0B2E59] sm:text-3xl">
                Strengthen—not replace—institutions.
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#5B7083] sm:text-[15px]">
                Each participating centre retains its own governance and IEC oversight while benefiting from shared expertise, SOPs, mentoring, trial opportunities, and patient navigation.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D7E3EC] bg-white p-5">
                <div>
                  <strong className="block text-sm font-bold text-[#0B2E59]">Research quality framework</strong>
                  <p className="mt-1 text-xs text-[#5B7083]">NDCT Rules 2019 · IEC Oversight · ICH-GCP</p>
                </div>
                <Link
                  to="/how-it-works#governance"
                  className="focus-ring text-xs font-bold text-[#008F8A] hover:text-[#0B2E59]"
                >
                  Governance & FAQ →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 4. Consortium Network ── */}
      <section className="bg-gradient-to-b from-[#F5F9FC] to-white py-16 sm:py-20" id="network">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-3xl">
              <div className="text-xs font-extrabold uppercase tracking-[0.13em] text-[#00A7A0]">The Consortium Network</div>
              <h2 className="mt-2 text-3xl font-extrabold leading-[1.1] tracking-[-0.03em] text-[#0B2E59] sm:text-4xl">
                A connected national research network.
              </h2>
            </div>
            <Link
              to="/how-it-works#programs"
              className="focus-ring inline-flex items-center gap-1.5 text-sm font-bold text-[#008F8A] hover:text-[#0B2E59]"
            >
              <span>Explore 8 programs</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
            <div
              className="relative min-h-[380px] overflow-hidden rounded-[26px] border border-white/10 bg-[#0B2E59] sm:min-h-[430px]"
              style={{
                backgroundImage: "radial-gradient(circle at 50% 50%, rgba(0, 167, 160, 0.22), transparent 45%)",
              }}
              aria-label="Illustration of the Shaktipeeth consortium network"
            >
              <div className="pointer-events-none absolute inset-8 rounded-full border border-dashed border-white/15 sm:inset-10" />
              <div className="pointer-events-none absolute inset-20 rounded-full border border-dashed border-white/10 sm:inset-24" />

              <div className="absolute left-1/2 top-1/2 w-36 -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-[#00A7A0] px-3 py-4 text-center text-xs font-extrabold leading-tight text-white shadow-[0_0_0_12px_rgba(0,167,160,0.16),0_20px_45px_rgba(0,0,0,0.25)] sm:w-40">
                SHAKTIPEETH
                <br />
                CONSORTIUM
              </div>

              <div className="absolute left-1/2 top-6 w-28 -translate-x-1/2 rounded-xl border border-white/20 bg-white/10 px-2.5 py-2.5 text-center text-[11px] font-bold leading-tight text-white backdrop-blur-md sm:w-32">
                Academic &<br />Scientific Partners
              </div>
              <div className="absolute left-4 top-[22%] w-24 rounded-xl border border-white/20 bg-white/10 px-2 py-2.5 text-center text-[10px] font-bold leading-tight text-white backdrop-blur-md sm:left-8 sm:w-28 sm:text-[11px]">
                Hospitals &<br />Cancer Centres
              </div>
              <div className="absolute right-4 top-[22%] w-24 rounded-xl border border-white/20 bg-white/10 px-2 py-2.5 text-center text-[10px] font-bold leading-tight text-white backdrop-blur-md sm:right-8 sm:w-28 sm:text-[11px]">
                Investigators &<br />Research Teams
              </div>
              <div className="absolute bottom-[22%] left-4 w-24 rounded-xl border border-white/20 bg-white/10 px-2 py-2.5 text-center text-[10px] font-bold leading-tight text-white backdrop-blur-md sm:left-7 sm:w-28 sm:text-[11px]">
                Labs &<br />Biobanks
              </div>
              <div className="absolute bottom-[22%] right-4 w-24 rounded-xl border border-white/20 bg-white/10 px-2 py-2.5 text-center text-[10px] font-bold leading-tight text-white backdrop-blur-md sm:right-7 sm:w-28 sm:text-[11px]">
                Industry &<br />Biotech
              </div>
              <div className="absolute bottom-6 left-1/2 w-28 -translate-x-1/2 rounded-xl border border-white/20 bg-white/10 px-2.5 py-2.5 text-center text-[11px] font-bold leading-tight text-white backdrop-blur-md sm:w-32">
                Patients &<br />Advocacy
              </div>
            </div>

            <div className="grid gap-3.5">
              {networkItems.map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[#D7E3EC] bg-white px-5 py-4 shadow-[0_2px_10px_rgba(11,46,89,0.03)]"
                >
                  <strong className="block text-sm font-bold text-[#0B2E59]">{item.title}</strong>
                  <p className="mt-1 text-sm text-[#5B7083]">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── 5. Live Latest News & Events Teaser (auto-hides if empty) ── */}
      {hasUpdates && (
        <section className="border-t border-[#D7E3EC] bg-white py-16 sm:py-20" id="updates">
          <div className="container-page">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-[0.13em] text-[#00A7A0]">From the Consortium</div>
                <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.03em] text-[#0B2E59] sm:text-4xl">
                  Latest news & upcoming events
                </h2>
              </div>
              <Link
                to="/news-events"
                className="focus-ring inline-flex items-center gap-1.5 text-sm font-bold text-[#008F8A] hover:text-[#0B2E59]"
              >
                <span>View all updates</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {latestNews.map((item) => (
                <Link
                  key={item.id}
                  to="/news-events"
                  className="group rounded-2xl border border-[#D7E3EC] bg-[#F5F9FC] p-6 transition-all hover:border-[#8ED8D2] hover:bg-white hover:shadow-card"
                >
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#008F8A]">
                    <Newspaper className="h-3.5 w-3.5" aria-hidden="true" />
                    {item.category || "Update"}
                  </span>
                  <h3 className="mt-3 text-base font-bold leading-snug text-[#0B2E59] group-hover:text-[#008F8A]">
                    {item.title}
                  </h3>
                  {item.tagline && <p className="mt-2 line-clamp-2 text-xs text-[#5B7083]">{item.tagline}</p>}
                  {item.date && <p className="mt-4 text-[11px] font-semibold text-[#8DA1B2]">{item.date}</p>}
                </Link>
              ))}
              {upcomingEvents.map((ev) => (
                <Link
                  key={ev.id}
                  to="/news-events"
                  className="group rounded-2xl border border-[#BDE9E4] bg-[#E4F8F6]/60 p-6 transition-all hover:bg-[#E4F8F6] hover:shadow-card"
                >
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#006B6E]">
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                    Upcoming Workshop · {formatAudienceLabel(ev.allowed_roles)}
                  </span>
                  <h3 className="mt-3 text-base font-bold leading-snug text-[#0B2E59] group-hover:text-[#006B6E]">
                    {ev.title}
                  </h3>
                  {ev.tagline && <p className="mt-2 line-clamp-2 text-xs text-[#42576A]">{ev.tagline}</p>}
                  {ev.event_date && (
                    <p className="mt-4 text-[11px] font-semibold text-[#006B6E]">
                      {ev.hospital_name ? `${ev.hospital_name} · ` : ""}
                      {new Date(ev.event_date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                    </p>
                  )}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── 6. Bottom Gradient CTA Banner ── */}
      <section className="py-16 sm:py-20" id="join">
        <div className="container-page">
          <div className="flex flex-col items-start justify-between gap-8 rounded-[28px] bg-gradient-to-br from-[#00A7A0] to-[#0B2E59] p-8 text-white shadow-modal sm:p-12 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="text-xs font-extrabold uppercase tracking-[0.13em] text-[#8CEBE2]">Join the movement</div>
              <h2 className="mt-2 text-2xl font-extrabold leading-[1.12] tracking-[-0.03em] text-white sm:text-4xl">
                Help build the next generation of clinical research in India.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/85 sm:text-base">
                Have questions first? Visit How It Works for step-by-step pathways, ethics safeguards, and FAQs — or jump straight in.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                to={primaryHref}
                className="focus-ring inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-[#0B2E59] shadow-subtle transition-all hover:-translate-y-0.5 hover:bg-[#EEF7F8]"
              >
                <span>{primaryLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/how-it-works#faq"
                className="focus-ring inline-flex shrink-0 items-center whitespace-nowrap rounded-xl border border-white/30 bg-white/10 px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-white/20"
              >
                Read FAQs
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
