import { zodResolver } from "@hookform/resolvers/zod";
import { Search, Send, FileSearch, FilterX, Loader2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { DataNotice } from "../components/DataNotice";
import { TrialCard } from "../components/TrialCard";
import { useApp } from "../context/AppContext";
import { indianStates } from "../constants/indianStates";
import { fetchLiveClinicalTrialsFromGov } from "../lib/clinicalTrialsGovApi";
import type { SponsorType, Trial, TrialPhase, TrialStatus } from "../types";

const contactSchema = z.object({
  name: z.string().min(2, "Please enter your name."),
  email: z.string().email("Please enter a valid email address."),
  diagnosis: z.string().min(2, "Please share the diagnosis or area of interest."),
  city: z.string().min(2, "Please enter your city."),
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

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsLiveSearching(true);
      try {
        const results = await fetchLiveClinicalTrialsFromGov(term, "India", 15, controller.signal);
        if (!controller.signal.aborted) {
          setLiveGovTrials(results);
        }
      } catch (err) {
        if ((err as Error)?.name !== "AbortError") {
          console.error("Live disease search error:", err);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLiveSearching(false);
        }
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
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
    <div className="space-y-12 sm:space-y-16 pb-20">
      {/* ── Page Header ── */}
      <section className="pt-8 sm:pt-12 border-b border-[#D7E3EC] pb-10">
        <div className="container-page max-w-4xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#008F8A]">
            Research Registry & Discovery
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#0B2E59] sm:text-4xl">
            Active Clinical Trials Catalog
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#42576A] leading-relaxed">
            Search authorized oncology and rare disease trial protocols recruiting across Indian medical centers, verified under CDSCO and institutional ethics standards.
          </p>
        </div>
      </section>

      {/* ── Search & Filter Controls ── */}
      <section className="container-page">
        <div className="rounded-2xl border border-[#D7E3EC] bg-white p-6 sm:p-8 shadow-subtle">
          <div className="space-y-6">
            <label className="block">
              <span className="form-label">Search registry</span>
              <div className="relative mt-1.5">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8DA1B2]"
                  aria-hidden="true"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="form-field pl-10 h-11 text-sm bg-white"
                  placeholder="Filter by drug name, cancer diagnosis, city, or investigator..."
                  aria-label="Search clinical trials"
                />
                {isLiveSearching && (
                  <Loader2 className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[#008F8A]" />
                )}
              </div>
            </label>
            
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
              <label>
                <span className="form-label">Therapeutic Area</span>
                <select
                  value={area}
                  onChange={(event) => setArea(event.target.value)}
                  className="form-field h-10 text-xs bg-white"
                >
                  <option>All</option>
                  {areas.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>

              <label>
                <span className="form-label">Phase</span>
                <select
                  value={phase}
                  onChange={(event) => setPhase(event.target.value as TrialPhase | "All")}
                  className="form-field h-10 text-xs bg-white"
                >
                  {['All', 'Phase I', 'Phase II', 'Phase III', 'Phase IV'].map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>

              <label>
                <span className="form-label">State</span>
                <select
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  className="form-field h-10 text-xs bg-white"
                >
                  <option>All</option>
                  {states.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>

              <label>
                <span className="form-label">Recruitment Status</span>
                <select
                  value={status}
                  onChange={(event) => setStatus(event.target.value as TrialStatus | "All")}
                  className="form-field h-10 text-xs bg-white"
                >
                  {['All', 'Recruiting', 'Active', 'Completed'].map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>

              <label>
                <span className="form-label">Sponsor Type</span>
                <select
                  value={sponsorType}
                  onChange={(event) => setSponsorType(event.target.value as SponsorType | "All")}
                  className="form-field h-10 text-xs bg-white"
                >
                  {['All', 'Academic', 'Pharma/Biotech', 'Government', 'CRO'].map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
            </div>
            
            <div className="flex items-center justify-between pt-4 border-t border-[#E5EEF4]">
              <p className="text-xs text-[#5B7083]">
                Displaying <span className="font-semibold text-[#0B2E59]">{filteredTrials.length}</span> matching protocols
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="focus-ring inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-[#5B7083] transition-colors hover:bg-[#EEF7F8] hover:text-[#0B2E59]"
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
          <div className="rounded-2xl border border-dashed border-[#D7E3EC] bg-white p-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#F5F9FC] border border-[#D7E3EC]">
              <FileSearch className="h-6 w-6 text-[#8DA1B2]" />
            </div>
            <h3 className="mt-3.5 text-base font-bold text-[#0B2E59]">No matching protocols found</h3>
            <p className="mt-1 text-xs text-[#5B7083] max-w-md mx-auto">
              No clinical trials matched your specific criteria. Try clearing some filters or register below for patient navigation assistance.
            </p>
          </div>
        )}
      </section>

      {/* ── Patient Navigation Assistance Form ── */}
      <section className="container-page">
        <div className="rounded-2xl border border-[#D7E3EC] bg-white p-8 sm:p-10 shadow-subtle">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#008F8A]">
                Intake & Patient Navigation
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0B2E59]">
                Need guidance locating a study?
              </h2>
              <p className="mt-3 text-xs sm:text-sm text-[#42576A] leading-relaxed">
                Provide your basic diagnostic details and a Shaktipeeth coordinator will review active trial feasibility and site readiness on your behalf.
              </p>
              <div className="mt-6">
                <DataNotice />
              </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <label>
                  <span className="form-label">Full Name</span>
                  <input className="form-field" placeholder="e.g. Ramesh Kumar" {...register("name")} />
                  {errors.name && <p className="form-error">{errors.name.message}</p>}
                </label>
                <label>
                  <span className="form-label">Email Address</span>
                  <input className="form-field" type="email" placeholder="patient@shaktipeethtrials.org" {...register("email")} />
                  {errors.email && <p className="form-error">{errors.email.message}</p>}
                </label>
                <label>
                  <span className="form-label">Cancer Diagnosis / Area</span>
                  <input className="form-field" placeholder="e.g. NSCLC Stage IIIB" {...register("diagnosis")} />
                  {errors.diagnosis && <p className="form-error">{errors.diagnosis.message}</p>}
                </label>
                <label>
                  <span className="form-label">City of Residence</span>
                  <input className="form-field" placeholder="e.g. Bengaluru" {...register("city")} />
                  {errors.city && <p className="form-error">{errors.city.message}</p>}
                </label>
              </div>

              <label className="flex items-start gap-2.5 pt-2 text-xs text-[#42576A]">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded border-[#D7E3EC] text-[#008F8A] focus:ring-[#008F8A]/20"
                  {...register("consent")}
                />
                <span className="leading-relaxed">
                  I consent to confidential communication regarding clinical trial opportunities from Shaktipeeth consortium coordinators.
                </span>
              </label>
              {errors.consent && <p className="form-error">{errors.consent.message}</p>}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="focus-ring inline-flex items-center gap-2 rounded-xl bg-[#0B2E59] px-6 py-3 text-xs font-semibold tracking-wide text-[#FFFFFF] shadow-subtle transition-all duration-150 hover:bg-[#173B5D] disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{submitting ? "Submitting Inquiry..." : "Submit Inquiry"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
