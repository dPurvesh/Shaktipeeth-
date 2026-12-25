import { zodResolver } from "@hookform/resolvers/zod";
import { Search, Send, FileSearch, FilterX, Loader2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { DataNotice } from "../components/DataNotice";
import { SearchableSelect } from "../components/SearchableSelect";
import { TrialCard } from "../components/TrialCard";
import { useApp } from "../context/AppContext";
import { indianStates } from "../constants/indianStates";
import { fetchLiveClinicalTrialsFromGov } from "../lib/clinicalTrialsGovApi";
import type { SponsorType, Trial, TrialPhase, TrialStatus } from "../types";
import { citySchema, emailSchema, nameSchema } from "../utils/validation";

const contactSchema = z.object({
  name: nameSchema("Full name"),
  email: emailSchema,
  diagnosis: z.string().trim().min(2, "Please share the diagnosis or area of interest."),
  city: citySchema,
  consent: z.boolean().refine(Boolean, "Consent is required before we can contact you."),
});

type ContactFormValues = z.infer<typeof contactSchema>;

export function ClinicalTrials() {
  const { trials: localTrials, submitTrialInquiry } = useApp();
  const [search, setSearch] = useState("");
  const [area, setArea] = useState("All");
  const [phase, setPhase] = useState<TrialPhase | "All">("All");
  const [location, setLocation] = useState("All");
  const [status, setStatus] = useState<TrialStatus | "All">("All");
  const [sponsorType, setSponsorType] = useState<SponsorType | "All">("All");
  const [submitting, setSubmitting] = useState(false);
  
  const [liveGovTrials, setLiveGovTrials] = useState<Trial[]>([]);
  const [isLiveSearching, setIsLiveSearching] = useState(false);

  // Dynamic live search on ClinicalTrials.gov API when user types a disease keyword
  useEffect(() => {
    const term = search.trim();
    if (term.length < 3) {
      setLiveGovTrials([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsLiveSearching(true);
      try {
        const results = await fetchLiveClinicalTrialsFromGov(term, "India", 15);
        setLiveGovTrials(results);
      } catch (err) {
        console.error("Live disease search error:", err);
      } finally {
        setIsLiveSearching(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  const allTrials = useMemo(() => {
    if (liveGovTrials.length === 0) return localTrials;
    // Merge live search results with local trials
    return [
      ...liveGovTrials,
      ...localTrials.filter((lt) => !liveGovTrials.some((gt) => gt.id === lt.id)),
    ];
  }, [liveGovTrials, localTrials]);

  const states = indianStates;
  const areas = Array.from(new Set(allTrials.map((trial) => trial.area)));

  const filteredTrials = useMemo(() => {
    const query = search.trim().toLowerCase();
    return allTrials.filter((trial) => {
      const matchesQuery =
        query.length === 0 ||
        [trial.title, trial.description, trial.location, trial.state, trial.area].some((value) =>
          value.toLowerCase().includes(query),
        );
      return (
        matchesQuery &&
        (area === "All" || trial.area === area) &&
        (phase === "All" || trial.phase === phase) &&
        (location === "All" || trial.state === location) &&
        (status === "All" || trial.status === status) &&
        (sponsorType === "All" || trial.sponsorType === sponsorType)
      );
    });
  }, [area, location, phase, search, sponsorType, status, allTrials]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    mode: "onTouched",
    defaultValues: { consent: false },
  });

  const onSubmit = async (values: ContactFormValues) => {
    setSubmitting(true);
    const saved = await submitTrialInquiry(values);
    if (saved) {
      reset();
    }
    setSubmitting(false);
  };

  const resetFilters = () => {
    setSearch("");
    setArea("All");
    setPhase("All");
    setLocation("All");
    setStatus("All");
    setSponsorType("All");
  };

  return (
    <div className="space-y-6 sm:space-y-8 pb-16">
      {/* ── Page Header ── */}
      <section className="pt-6 sm:pt-9 border-b border-[#E2DDD3] pb-7">
        <div className="container-page max-w-4xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">
            Research Registry &amp; Discovery
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-[#242522] sm:text-4xl">
            Active Clinical Trials Catalog
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-[#55564F] leading-relaxed">
            Search authorized oncology and rare disease trial protocols recruiting across Indian medical centers, verified under CDSCO and institutional ethics standards.
          </p>
        </div>
      </section>

      {/* ── Search & Filter Controls ── */}
      <section className="container-page">
        <div className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-4 sm:p-6 shadow-subtle">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#242522] mb-1.5">Search registry</label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C9087]"
                  aria-hidden="true"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] pl-10 pr-10 py-2.5 text-xs sm:text-sm text-[#242522] placeholder:text-[#8C9087] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                  placeholder="Filter by drug name, cancer diagnosis, city, or investigator..."
                  aria-label="Search clinical trials"
                />
                {isLiveSearching && (
                  <Loader2 className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[#52685A]" />
                )}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label className="block text-[11px] font-medium text-[#242522] mb-1">Therapeutic Area</label>
                <SearchableSelect
                  options={["All", ...areas]}
                  value={area}
                  onChange={(val) => setArea(val)}
                  placeholder="All areas"
                  searchable={areas.length > 5}
                  ariaLabel="Filter by Therapeutic Area"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#242522] mb-1">Phase</label>
                <SearchableSelect
                  options={["All", "Phase I", "Phase II", "Phase III", "Phase IV"]}
                  value={phase}
                  onChange={(val) => setPhase(val as TrialPhase | "All")}
                  placeholder="All phases"
                  searchable={false}
                  ariaLabel="Filter by Phase"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#242522] mb-1">State</label>
                <SearchableSelect
                  options={["All", ...states]}
                  value={location}
                  onChange={(val) => setLocation(val)}
                  placeholder="All states"
                  searchable={true}
                  ariaLabel="Filter by State"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#242522] mb-1">Recruitment Status</label>
                <SearchableSelect
                  options={["All", "Recruiting", "Active", "Completed"]}
                  value={status}
                  onChange={(val) => setStatus(val as TrialStatus | "All")}
                  placeholder="All statuses"
                  searchable={false}
                  ariaLabel="Filter by Recruitment Status"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#242522] mb-1">Sponsor Type</label>
                <SearchableSelect
                  options={["All", "Academic", "Pharma/Biotech", "Government", "CRO"]}
                  value={sponsorType}
                  onChange={(val) => setSponsorType(val as SponsorType | "All")}
                  placeholder="All sponsors"
                  searchable={false}
                  ariaLabel="Filter by Sponsor Type"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#EEEAE0]">
              <p className="text-xs text-[#6F7068]">
                Displaying <span className="font-semibold text-[#242522]">{filteredTrials.length}</span> matching protocols
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="focus-ring inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-[#6F7068] transition-colors hover:bg-[#EEEAE0] hover:text-[#242522]"
              >
                <FilterX className="h-3.5 w-3.5" />
                <span>Reset Filters</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Results Grid ── */}
      <section className="container-page">
        <div className="grid gap-5 md:grid-cols-2">
          {filteredTrials.map((trial) => (
            <TrialCard key={trial.id} trial={trial} />
          ))}
        </div>

        {filteredTrials.length === 0 && (
          <div className="rounded-2xl border border-dashed border-[#DED8CB] bg-[#FCFAF6] p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#F6F3EC] border border-[#DED8CB]">
              <FileSearch className="h-6 w-6 text-[#8C9087]" />
            </div>
            <h3 className="mt-3.5 text-base font-bold text-[#242522]">No matching protocols found</h3>
            <p className="mt-1 text-xs text-[#6F7068] max-w-md mx-auto">
              No clinical trials matched your specific criteria. Try clearing some filters or register below for patient navigation assistance.
            </p>
          </div>
        )}
      </section>

      {/* ── Patient Navigation Assistance Form ── */}
      <section className="container-page">
        <div className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-6 sm:p-8 shadow-subtle">
          <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">
                Intake & Patient Navigation
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#242522]">
                Need guidance locating a study?
              </h2>
              <p className="mt-3 text-xs sm:text-sm text-[#55564F] leading-relaxed">
                Provide your basic diagnostic details and a Shaktipeeth coordinator will review active trial feasibility and site readiness on your behalf.
              </p>
              <div className="mt-6">
                <DataNotice />
              </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#52685A] mb-3">
                  01 · Contact Information
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#242522] mb-1.5">Full Name</label>
                    <input
                      className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] placeholder:text-[#8C9087] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                      placeholder="e.g. Ramesh Kumar"
                      {...register("name")}
                    />
                    {errors.name && <p className="mt-1 text-[11px] text-[#A64B44]">{errors.name.message}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#242522] mb-1.5">Email Address</label>
                    <input
                      className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] placeholder:text-[#8C9087] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                      type="email"
                      placeholder="ramesh@example.com"
                      {...register("email")}
                    />
                    {errors.email && <p className="mt-1 text-[11px] text-[#A64B44]">{errors.email.message}</p>}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#DED8CB]/60">
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#52685A] mb-3">
                  02 · Trial Interest
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#242522] mb-1.5">Cancer Diagnosis / Area</label>
                    <input
                      className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] placeholder:text-[#8C9087] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                      placeholder="e.g. NSCLC Stage IIIB"
                      {...register("diagnosis")}
                    />
                    {errors.diagnosis && <p className="mt-1 text-[11px] text-[#A64B44]">{errors.diagnosis.message}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#242522] mb-1.5">City of Residence</label>
                    <input
                      className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] placeholder:text-[#8C9087] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                      placeholder="e.g. Bengaluru"
                      {...register("city")}
                    />
                    {errors.city && <p className="mt-1 text-[11px] text-[#A64B44]">{errors.city.message}</p>}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#DED8CB]/70 bg-[#FAF8F5] px-3.5 py-3">
                <label className="flex items-start gap-2.5 text-[11px] text-[#6F7068] cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-[#DED8CB] text-[#52685A] focus:ring-[#52685A]"
                    {...register("consent")}
                  />
                  <span className="leading-relaxed">
                    I consent to confidential communication regarding clinical trial opportunities from Shaktipeeth consortium coordinators.
                  </span>
                </label>
                {errors.consent && <p className="mt-1 pl-6 text-[11px] text-[#A64B44]">{errors.consent.message}</p>}
              </div>

              <div className="pt-4 border-t border-[#DED8CB]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-[11px] text-[#6F7068]">
                  Reviewed by a Shaktipeeth trial coordinator
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#242522] px-6 py-2.5 text-xs font-medium text-[#FCFAF6] transition-colors hover:bg-[#333530] disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#52685A]/30"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Submit Inquiry</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
