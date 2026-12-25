import { ArrowRight, HeartHandshake, ShieldCheck, Stethoscope, Search, FileCheck2, UserCheck, ImageOff } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext";
import {
  focusAreas,
  newsItems as fallbackNewsItems,
  stats,
  whatWeDo,
} from "../data";

const HERO_IMAGES = [
  "https://images.unsplash.com/photo-1631549916768-4119b2e5f926?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=800&q=80",
];

const FEATURE_IMAGES = [
  "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=600&q=80",
  "https://images.unsplash.com/photo-1551076805-e1869033e561?auto=format&fit=crop&w=600&q=80",
  "https://images.unsplash.com/photo-1559757175-5700dde675bc?auto=format&fit=crop&w=600&q=80",
  "https://images.unsplash.com/photo-1582560475093-ba66accbc424?auto=format&fit=crop&w=600&q=80",
];

export function Home() {
  const { user } = useApp();
  const [liveNews, setLiveNews] = useState<Array<{
    id: string;
    title: string;
    category: string;
    date: string;
    summary: string;
    image?: string;
  }>>([]);

  useEffect(() => {
    let active = true;
    import("../lib/supabaseApi")
      .then(({ fetchNewsItems }) => fetchNewsItems())
      .then((items) => {
        if (!active || !Array.isArray(items) || items.length === 0) return;
        setLiveNews(
          items.slice(0, 3).map((item: any) => ({
            id: item.id,
            title: item.title,
            category: item.category || "Update",
            date: item.date || "",
            summary: item.tagline || item.description || item.excerpt || item.summary || "",
            image: item.imageUrl || item.image || "",
          })),
        );
      })
      .catch(() => {
        // Keep fallback news items if backend is unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  const displayedNews = liveNews.length > 0 ? liveNews : fallbackNewsItems;

  const getDashboardRoute = () => {
    if (!user) return "/patient-portal";
    if (user.role === "Admin") return "/admin";
    if (user.role === "Doctor") return "/doctor-dashboard";
    if (user.role === "Patient Advocate") return "/advocate-dashboard";
    if (user.role === "CRO") return "/cro-dashboard";
    if (user.role === "Pharma Company") return "/pharma-dashboard";
    return "/patient-portal";
  };

  const ctaRoute = getDashboardRoute();

  return (
    <div className="space-y-16 sm:space-y-24 pb-20">
      {/* ── 1. Hero Section ── */}
      <section className="site-hero relative border-b border-white/10 py-12 sm:py-20 lg:py-24">
        <div className="container-page">
          <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <div>
              {/* Main Heading */}
              <h1 className="text-4xl font-bold tracking-tight text-[#242522] sm:text-5xl lg:text-6xl leading-[1.15]">
                Find a clinical trial that could help you or your family —{" "}
                <span className="text-[#52685A] font-serif font-medium italic">close to home</span>
              </h1>

              {/* Subheading */}
              <p className="hero-copy mt-5 max-w-xl text-base leading-relaxed sm:text-lg">
                Clinical trials are medical studies testing promising new treatments. We help patients across India find active cancer and rare disease trials, check if they qualify, and connect with research doctors — completely free of charge.
              </p>

              {/* CTAs with Role-Based Routing */}
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  to={user ? ctaRoute : "/clinical-trials"}
                  className="focus-ring inline-flex items-center justify-center gap-2 rounded-xl bg-teal px-6 py-3.5 text-sm font-semibold text-white shadow-[0_12px_28px_rgba(0,167,160,0.3)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-teal-600"
                >
                  <span>{user ? "Go to Dashboard" : "Search Active Trials Directory"}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to={user ? "/clinical-trials" : "/patient-portal"}
                  className="focus-ring inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-white/15"
                >
                  <span>{user ? "Browse Trials Directory" : "Free Patient Navigator Support"}</span>
                </Link>
              </div>

              {/* Quick credential signal */}
              <div className="mt-8 flex flex-wrap items-center gap-6 border-t border-white/15 pt-6 text-xs text-white/75">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#67DDD1]" />
                  <span>Institutional Ethics Committee (IEC) Reviewed</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Stethoscope className="h-4 w-4 text-[#67DDD1]" />
                  <span>Doctor & Researcher Collaborative Network</span>
                </div>
              </div>

              {/* Professional pathway link */}
              <p className="mt-4 text-xs text-white/75">
                Are you a doctor, researcher, or trial sponsor?{" "}
                <Link to="/membership" className="font-semibold text-[#67DDD1] underline decoration-white/30 underline-offset-4 hover:text-white">
                  Explore investigator & site partnerships &rarr;
                </Link>
              </p>
            </div>

            {/* Right side visual composition */}
            <div className="relative">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-4">
                  <div className="site-hero-card overflow-hidden rounded-2xl border p-1.5">
                    <img
                      src={HERO_IMAGES[0]}
                      alt="Clinical research team at work"
                      className="h-44 sm:h-52 w-full object-cover rounded-xl"
                      loading="lazy"
                    />
                  </div>
                  <div className="site-hero-card rounded-2xl border p-5">
                    <p className="text-xl font-bold text-[#242522] tracking-tight">100% Free</p>
                    <p className="mt-1 text-xs font-medium text-[#6F7068] uppercase tracking-wider">
                      Patient Search & Guidance
                    </p>
                  </div>
                </div>

                <div className="mt-6 space-y-4">
                  <div className="site-hero-card rounded-2xl border p-5">
                    <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-[#67DDD1]">
                      <HeartHandshake className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-bold text-[#242522]">Personal Guidance</p>
                    <p className="mt-1 text-xs text-[#55564F] leading-relaxed">
                      Compassionate help understanding reports and trial eligibility.
                    </p>
                  </div>
                  <div className="site-hero-card overflow-hidden rounded-2xl border p-1.5">
                    <img
                      src={HERO_IMAGES[1]}
                      alt="Medical laboratory testing"
                      className="h-48 sm:h-56 w-full object-cover rounded-xl"
                      loading="lazy"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. How It Works (3-Step Quick Explanation) ── */}
      <section className="container-page">
        <div className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-8 sm:p-12 shadow-subtle">
          <div className="max-w-2xl mb-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">How It Works</p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-[#242522]">
              Finding a trial in 3 simple steps
            </h2>
            <p className="mt-2 text-sm text-[#55564F] leading-relaxed">
              Participating in clinical research is always voluntary. We make it easy to understand your options.
            </p>
          </div>
          
          <div className="grid gap-6 sm:grid-cols-3">
            <div className="rounded-xl border border-[#DED8CB] bg-[#F6F3EC] p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FCFAF6] text-[#52685A] mb-4 border border-[#DED8CB]">
                <Search className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-[#242522]">1. Search your condition</h3>
              <p className="mt-2 text-xs sm:text-sm text-[#55564F] leading-relaxed">
                Type your cancer type or medical diagnosis and your city to see active studies enrolling patients across India.
              </p>
            </div>
            
            <div className="rounded-xl border border-[#DED8CB] bg-[#F6F3EC] p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FCFAF6] text-[#52685A] mb-4 border border-[#DED8CB]">
                <FileCheck2 className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-[#242522]">2. Check if you qualify</h3>
              <p className="mt-2 text-xs sm:text-sm text-[#55564F] leading-relaxed">
                Every trial has specific criteria (like stage or prior treatments). We help you and your doctor check if you are eligible.
              </p>
            </div>
            
            <div className="rounded-xl border border-[#DED8CB] bg-[#F6F3EC] p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FCFAF6] text-[#52685A] mb-4 border border-[#DED8CB]">
                <UserCheck className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-[#242522]">3. Connect with researchers</h3>
              <p className="mt-2 text-xs sm:text-sm text-[#55564F] leading-relaxed">
                Our navigators introduce you directly to the hospital trial team so you can review details and decide with your family.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. Honest Value & Trust Strip ── */}
      <section className="container-page">
        <div className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-6 sm:p-8 shadow-subtle">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-[#EEEAE0]">
            {stats.map((stat, i) => (
              <div key={stat.label} className={i !== 0 ? "lg:pl-8" : ""}>
                <p className="text-xl sm:text-2xl font-bold tracking-tight text-[#242522]">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-[#52685A]">
                  {stat.label}
                </p>
                {stat.description && (
                  <p className="mt-1 text-xs text-[#55564F] leading-relaxed">
                    {stat.description}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 4. What We Do (Clear Audience Pathways) ── */}
      <section className="container-page">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">Our Collaborative Network</p>
          <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#242522]">
            Connecting every part of the clinical trial journey
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#55564F] leading-relaxed">
            Bringing patients, oncologists, research hospitals, and sponsors together to advance ethical cancer care in India.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {whatWeDo.map(({ title, description, icon: Icon }, i) => (
            <article
              key={title}
              className="card-warm-hover flex flex-col p-6"
            >
              {FEATURE_IMAGES[i] && (
                <div className="overflow-hidden rounded-xl border border-[#DED8CB]/60 mb-5">
                  <img
                    src={FEATURE_IMAGES[i]}
                    alt={title}
                    className="h-36 w-full object-cover"
                    loading="lazy"
                  />
                </div>
              )}
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAEFEA] text-[#52685A] mb-4">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-[#242522] tracking-tight">{title}</h3>
              <p className="mt-2 text-xs text-[#55564F] leading-relaxed flex-1">{description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ── 5. Focus Areas ── */}
      <section className="container-page">
        <div className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-8 sm:p-12 shadow-subtle">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">Research Focus</p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#242522]">
                Areas of active research & trial support
              </h2>
              <p className="mt-3 text-sm text-[#55564F] leading-relaxed">
                Prioritizing high-burden oncology conditions and rare diseases where access to clinical trials can offer new hope when standard treatments are limited.
              </p>
              <div className="mt-6">
                <Link
                  to="/clinical-trials"
                  className="focus-ring inline-flex items-center gap-1.5 text-xs font-semibold text-[#52685A] hover:text-[#242522] transition-colors"
                >
                  <span>Explore research protocols by area</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {focusAreas.map(({ title, icon: Icon }) => (
                <div
                  key={title}
                  className="flex items-center gap-3.5 rounded-xl border border-[#DED8CB] bg-[#F6F3EC] p-4 transition-all duration-150 hover:bg-[#EEEAE0] hover:border-[#CFC7B7]"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FCFAF6] border border-[#DED8CB] text-[#52685A]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h3 className="text-xs font-bold text-[#242522] tracking-tight">{title}</h3>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── 6. News & Events ── */}
      <section className="container-page">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">Consortium Updates</p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#242522]">
              News & scientific events
            </h2>
          </div>
          <Link
            to="/news-events"
            className="focus-ring inline-flex items-center gap-1.5 text-xs font-semibold text-[#52685A] hover:text-[#242522] transition-colors"
          >
            <span>View all updates</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {displayedNews.map((item) => (
            <article
              key={item.id}
              className="card-warm-hover overflow-hidden flex flex-col"
            >
              <div className="overflow-hidden border-b border-[#EEEAE0]">
                {item.image ? (
                  <img
                    src={item.image}
                    alt={item.title}
                    className="h-44 w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="h-44 w-full grid place-items-center bg-[#EAEFEA] text-[#52685A]">
                    <ImageOff className="h-7 w-7" aria-hidden="true" />
                  </div>
                )}
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="rounded-full border border-[#C8D6CC] bg-[#EAEFEA] px-2.5 py-0.5 font-semibold text-[#3B4F42]">
                      {item.category}
                    </span>
                    <span className="text-[#8C9087] font-medium">{item.date}</span>
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-[#242522] leading-snug">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs text-[#6F7068] line-clamp-2 leading-relaxed">
                    {item.summary}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#EEEAE0]">
                  <Link
                    to="/news-events"
                    className="focus-ring inline-flex items-center gap-1 text-xs font-semibold text-[#52685A] hover:text-[#242522]"
                  >
                    <span>Read briefing</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ── 7. Institutional Network Collaboration ── */}
      <section className="container-page">
        <div className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-8 shadow-subtle text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A] mb-2">
            Collaborative Research Network
          </p>
          <h2 className="text-xl sm:text-2xl font-bold text-[#242522] max-w-xl mx-auto">
            Building India's network of research-ready cancer centers
          </h2>
          <p className="mt-3 text-xs sm:text-sm text-[#55564F] max-w-2xl mx-auto leading-relaxed">
            We work with academic medical centers, regional cancer hospitals, clinical research organizations, and patient advocacy foundations across India to make ethical research accessible.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/membership" className="focus-ring rounded-xl bg-[#242522] px-5 py-2.5 text-xs font-semibold text-[#FCFAF6] hover:bg-[#343632]">
              Join as a Research Hospital or Sponsor
            </Link>
            <Link to="/partners" className="focus-ring rounded-xl border border-[#DED8CB] bg-[#F6F3EC] px-5 py-2.5 text-xs font-semibold text-[#242522] hover:bg-[#EEEAE0]">
              Learn About Our Network Model
            </Link>
          </div>
        </div>
      </section>

      {/* ── 8. Patient Navigation CTA ── */}
      <section className="container-page">
        <div className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-8 sm:p-12 shadow-subtle">
          <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">Patient Support & Discovery</p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#242522]">
                Not sure where to start? We are here to help.
              </h2>
              <p className="mt-2 max-w-xl text-sm text-[#55564F] leading-relaxed">
                Facing a serious medical condition is overwhelming. Our patient navigators can explain how clinical trials work, help you understand eligibility criteria, and check if any open study in India matches your diagnosis.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                to="/patient-portal"
                className="focus-ring inline-flex items-center justify-center rounded-xl bg-[#242522] px-6 py-3.5 text-xs font-semibold tracking-wide text-[#FCFAF6] shadow-subtle transition-all duration-150 hover:bg-[#343632]"
              >
                Start Patient Registration
              </Link>
              <Link
                to="/clinical-trials"
                className="focus-ring inline-flex items-center justify-center rounded-xl border border-[#DED8CB] bg-[#F6F3EC] px-6 py-3.5 text-xs font-semibold tracking-wide text-[#242522] transition-all duration-150 hover:bg-[#EEEAE0]"
              >
                Search Active Trials
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
