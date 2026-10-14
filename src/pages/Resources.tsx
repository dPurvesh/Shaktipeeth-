import { Download, FileText, Filter, Mail } from "lucide-react";
import { useMemo, useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";

type AudienceKey = "patients" | "investigators" | "organizations";

const audienceResources: Record<AudienceKey, {
  label: string;
  eyebrow: string;
  title: string;
  description: string;
  topics: { title: string; description: string }[];
}> = {
  patients: {
    label: "Patients & Families",
    eyebrow: "Patient & family guidance",
    title: "Take part in research with clarity and confidence",
    description: "Plain-language information to help you understand clinical trials, ask informed questions, and prepare for each step of the process.",
    topics: [
      { title: "Understanding clinical trials", description: "Learn what a clinical trial is, why studies are conducted, and what participation may involve." },
      { title: "Your rights, consent & privacy", description: "Participation is voluntary. Review informed consent, safety oversight, privacy, and your right to withdraw at any time." },
      { title: "Preparing for screening", description: "Bring relevant medical summaries, treatment history, test reports, and questions for the study team. Screening does not guarantee enrolment." },
    ],
  },
  investigators: {
    label: "Doctors & Investigators",
    eyebrow: "Investigator toolkit",
    title: "Deliver high-quality, patient-centred research",
    description: "Practical reference material for study teams planning, opening, and conducting trials responsibly at their sites.",
    topics: [
      { title: "GCP & protocol delivery", description: "Use protocol, delegation, training, source-documentation, and participant-protection checklists to support consistent study conduct." },
      { title: "Safety & adverse-event reporting", description: "Keep safety assessment, documentation, escalation, and sponsor or IEC reporting processes timely and traceable." },
      { title: "Site readiness & feasibility", description: "Assess facilities, recruitment pathways, staffing, patient availability, and operational feasibility before study activation." },
    ],
  },
  organizations: {
    label: "Hospitals, Sponsors & CROs",
    eyebrow: "Organization & partnership guidance",
    title: "Build capable, compliant research partnerships",
    description: "Guidance for institutions and study partners working together on ethical oversight, quality systems, data practices, and site collaboration.",
    topics: [
      { title: "Regulatory & ethics readiness", description: "Review applicable CDSCO, IEC, and institutional requirements before activation. Always confirm the current requirements with qualified teams." },
      { title: "Quality systems & data management", description: "Strengthen SOPs, data integrity, privacy safeguards, monitoring readiness, and clear accountability across study partners." },
      { title: "Partnership & site collaboration", description: "Prepare capability profiles, multidisciplinary contacts, and practical operating expectations for effective research partnerships." },
    ],
  },
};

const audienceOrder: AudienceKey[] = ["patients", "investigators", "organizations"];

function isAudienceKey(value: string | null): value is AudienceKey {
  return value === "patients" || value === "investigators" || value === "organizations";
}

export function Resources() {
  const [category, setCategory] = useState("All");
  const [resources, setResources] = useState<any[]>([]);
  const [searchParams] = useSearchParams();
  const requestedAudience = searchParams.get("audience");
  const activeAudience = isAudienceKey(requestedAudience) ? requestedAudience : null;
  const audience = activeAudience ? audienceResources[activeAudience] : null;

  useEffect(() => {
    import("../lib/supabaseApi").then(({ fetchResources }) => {
      fetchResources().then((items) => {
        setResources(items);
      });
    });
  }, []);

  const categories = ["All", ...Array.from(new Set(resources.map((item) => item.category)))];
  const filtered = useMemo(() => resources.filter((item) => category === "All" || item.category === category), [category, resources]);

  return (
    <div className="space-y-12 sm:space-y-16 pb-20">
      {/* ── Page Header ── */}
      <section className="pt-8 sm:pt-14 border-b border-[#E2DDD3] pb-10">
        <div className="container-page max-w-4xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">
            {audience?.eyebrow ?? "Knowledge Base & SOPs"}
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#242522] sm:text-4xl">
            {audience?.title ?? "Publications, SOPs & Training"}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#55564F] leading-relaxed max-w-2xl">
            {audience?.description ?? "Consortium standard operating procedures, patient education guides, feasibility templates, and regulatory compliance materials."}
          </p>
        </div>
      </section>

      {/* ── Resources Directory ── */}
      <section className="container-page">
        <div className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-5 shadow-subtle sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">Browse by audience</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {audienceOrder.map((key) => (
              <Link
                key={key}
                to={`/resources?audience=${key}`}
                className={`focus-ring rounded-xl border px-4 py-2.5 text-xs font-semibold transition-all ${
                  activeAudience === key
                    ? "border-[#242522] bg-[#242522] text-[#FCFAF6]"
                    : "border-[#DED8CB] bg-[#F6F3EC] text-[#242522] hover:border-[#52685A] hover:bg-[#EAEFEA]"
                }`}
              >
                {audienceResources[key].label}
              </Link>
            ))}
            <Link
              to="/resources"
              className={`focus-ring rounded-xl border px-4 py-2.5 text-xs font-semibold transition-all ${
                !activeAudience
                  ? "border-[#242522] bg-[#242522] text-[#FCFAF6]"
                  : "border-[#DED8CB] bg-[#F6F3EC] text-[#242522] hover:border-[#52685A] hover:bg-[#EAEFEA]"
              }`}
            >
              All resources
            </Link>
          </div>
        </div>
      </section>

      {audience && (
        <section className="container-page">
          <div className="rounded-2xl border border-[#D3E1DF] bg-[#F1F7F6] p-6 sm:p-8">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#177A7A]">Start here</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#242522]">Essential information for {audience.label}</h2>
              <p className="mt-3 text-sm leading-relaxed text-[#55564F]">These summaries are a helpful starting point. Use the shared library below for published documents, and contact the Secretariat for material that is not yet available.</p>
            </div>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {audience.topics.map((topic, index) => (
                <article key={topic.title} className="rounded-xl border border-[#D3E1DF] bg-[#FCFAF6] p-5">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#D9EFEC] text-xs font-bold text-[#177A7A]">{index + 1}</span>
                  <h3 className="mt-4 text-sm font-bold text-[#242522]">{topic.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#55564F]">{topic.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="container-page">
        <div className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-6 shadow-subtle mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#6F7068]">
            <Filter className="h-4 w-4 text-[#52685A]" aria-hidden="true" />
            <span>Filter by Category</span>
          </div>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="form-field sm:max-w-xs h-10 text-xs bg-[#FCFAF6]"
            aria-label="Filter resources by category"
          >
            {categories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DED8CB] bg-[#FCFAF6] p-10 text-center max-w-xl mx-auto shadow-subtle">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EAEFEA] text-[#52685A] mx-auto mb-4">
              <FileText className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="text-base font-bold text-[#242522]">We're building out this resource library</h3>
            <p className="mt-2 text-xs sm:text-sm text-[#55564F] leading-relaxed">
              Our collection of downloadable SOPs, GCP checklists, and plain-language patient guides is being prepared for publication. If you need a specific trial feasibility template or guidance document today, please reach out via our Contact page.
            </p>
            <div className="mt-6">
              <Link
                to="/contact"
                className="focus-ring inline-flex items-center gap-2 rounded-xl bg-[#242522] px-5 py-2.5 text-xs font-semibold text-[#FCFAF6] hover:bg-[#343632]"
              >
                <Mail className="h-3.5 w-3.5" />
                <span>Request Document from Secretariat</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((resource) => (
              <article
                key={resource.title}
                className="card-warm-hover flex flex-col p-6 sm:p-7 justify-between"
              >
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAEFEA] text-[#52685A] mb-4">
                    <FileText className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8C6A3C]">
                    {resource.category}
                  </span>
                  <h2 className="mt-1.5 text-base font-bold text-[#242522]">{resource.title}</h2>
                  <p className="mt-2 text-xs sm:text-sm text-[#55564F] leading-relaxed">{resource.description}</p>
                </div>

                <div className="mt-6 pt-4 border-t border-[#EEEAE0]">
                  <button
                    type="button"
                    className="focus-ring inline-flex items-center gap-2 rounded-xl border border-[#DED8CB] bg-[#F6F3EC] px-4 py-2 text-xs font-semibold text-[#242522] transition-all hover:bg-[#242522] hover:text-[#FCFAF6] hover:border-[#242522]"
                    onClick={() => {
                      const blob = new Blob([`Shaktipeeth Consortium Resource: ${resource.title}\nCategory: ${resource.category}\nDescription: ${resource.description}`], { type: "text/plain" });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `${resource.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.txt`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Download {resource.format}</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
