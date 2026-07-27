import { zodResolver } from "@hookform/resolvers/zod";
import { Search, Send, FileSearch, FilterX } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { DataNotice } from "../components/DataNotice";
import { EmptyState } from "../components/EmptyState";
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
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-navy py-20">
        <div className="absolute inset-0 bg-gradient-to-br from-navy via-[#0e3a5e] to-teal/30" />
        <div className="absolute top-10 right-1/4 w-80 h-80 bg-teal/15 rounded-full blur-[100px]" />
        <div className="container-page relative z-10 max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-widest text-emerald-300">Clinical Trials</p>
          <h1 className="mt-4 text-4xl font-extrabold text-white sm:text-5xl leading-tight">Search Active Studies</h1>
          <p className="mt-4 text-lg text-slate-300">
            Explore trial opportunities across Indian hospitals and research networks.
          </p>
        </div>
      </section>

      {/* Search & Filters */}
      <section className="py-12 bg-slate-50 border-b border-slate-100">
        <div className="container-page">
          <div className="rounded-3xl border border-slate-100 bg-white p-6 md:p-8 shadow-xl shadow-navy/5">
            <div className="space-y-6">
              <label className="block">
                <span className="form-label text-slate-700">Search keywords</span>
                <span className="relative block mt-2">
                  <Search
                    className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    className="form-field h-14 pl-12 rounded-xl border-slate-200 bg-slate-50 focus:bg-white text-lg transition-colors"
                    placeholder="Trial title, diagnosis, or city"
                    aria-label="Search clinical trials"
                  />
                </span>
              </label>
              
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
                <label>
                  <span className="form-label text-xs uppercase tracking-wider text-slate-500 mb-1 block">Therapeutic Area</span>
                  <select value={area} onChange={(event) => setArea(event.target.value)} className="form-field h-12 rounded-lg bg-slate-50 focus:bg-white transition-colors">
                    <option>All</option>
                    {areas.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className="form-label text-xs uppercase tracking-wider text-slate-500 mb-1 block">Phase</span>
                  <select value={phase} onChange={(event) => setPhase(event.target.value as TrialPhase | "All")} className="form-field h-12 rounded-lg bg-slate-50 focus:bg-white transition-colors">
                    {['All', 'Phase I', 'Phase II', 'Phase III', 'Phase IV'].map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className="form-label text-xs uppercase tracking-wider text-slate-500 mb-1 block">State</span>
                  <select value={location} onChange={(event) => setLocation(event.target.value)} className="form-field h-12 rounded-lg bg-slate-50 focus:bg-white transition-colors">
                    <option>All</option>
                    {states.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className="form-label text-xs uppercase tracking-wider text-slate-500 mb-1 block">Status</span>
                  <select value={status} onChange={(event) => setStatus(event.target.value as TrialStatus | "All")} className="form-field h-12 rounded-lg bg-slate-50 focus:bg-white transition-colors">
                    {['All', 'Recruiting', 'Active', 'Completed'].map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className="form-label text-xs uppercase tracking-wider text-slate-500 mb-1 block">Sponsor</span>
                  <select value={sponsorType} onChange={(event) => setSponsorType(event.target.value as SponsorType | "All")} className="form-field h-12 rounded-lg bg-slate-50 focus:bg-white transition-colors">
                    {['All', 'Academic', 'Pharma/Biotech', 'Government', 'CRO'].map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>
              </div>
              
              <div className="flex justify-end pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="focus-ring flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-navy"
                >
                  <FilterX className="h-4 w-4" />
                  Reset Filters
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Results */}
      <section className="py-12 bg-white">
        <div className="container-page">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-bold text-navy flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal/10 text-teal">
                {filteredTrials.length}
              </span>
              Trials Found
            </h2>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {filteredTrials.map((trial) => (
              <TrialCard key={trial.id} trial={trial} />
            ))}
          </div>

          {filteredTrials.length === 0 && (
            <div className="mt-8 rounded-2xl border-2 border-dashed border-slate-200 p-12 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-50">
                <FileSearch className="h-8 w-8 text-slate-400" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-navy">No matching trials found</h3>
              <p className="mt-2 text-slate-500">
                Try adjusting the filters or share your details below so our navigation team can help.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Navigation Help */}
      <section className="py-20 bg-slate-50 border-t border-slate-100">
        <div className="container-page grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-teal">Patient Navigation</p>
            <h2 className="mt-3 text-3xl font-extrabold text-navy">Need Help Finding a Trial?</h2>
            <p className="mt-4 text-slate-600 leading-relaxed">
              Share a few details and the Shaktipeeth patient navigation team can guide you toward relevant clinical trial information.
            </p>
            <div className="mt-8">
              <DataNotice />
            </div>
          </div>
          <form onSubmit={handleSubmit(onSubmit)} className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm" noValidate>
            <div className="grid gap-5 md:grid-cols-2">
              <label>
                <span className="form-label">Name</span>
                <input className="form-field rounded-xl" {...register("name")} />
                {errors.name && <p className="form-error">{errors.name.message}</p>}
              </label>
              <label>
                <span className="form-label">Email</span>
                <input className="form-field rounded-xl" type="email" {...register("email")} />
                {errors.email && <p className="form-error">{errors.email.message}</p>}
              </label>
              <label>
                <span className="form-label">Diagnosis or area of interest</span>
                <input className="form-field rounded-xl" {...register("diagnosis")} />
                {errors.diagnosis && <p className="form-error">{errors.diagnosis.message}</p>}
              </label>
              <label>
                <span className="form-label">City</span>
                <input className="form-field rounded-xl" {...register("city")} />
                {errors.city && <p className="form-error">{errors.city.message}</p>}
              </label>
            </div>
            <label className="mt-6 flex gap-3 text-sm font-medium text-slate-700">
              <input type="checkbox" className="mt-1 h-5 w-5 rounded border-slate-300 text-teal focus:ring-teal" {...register("consent")} />
              <span className="leading-relaxed">I consent to be contacted by Shaktipeeth for clinical trial matching and understand my information will be handled confidentially.</span>
            </label>
            {errors.consent && <p className="form-error">{errors.consent.message}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="focus-ring mt-8 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-teal to-emerald-500 px-6 py-3.5 font-bold text-white shadow-md shadow-teal/20 transition-all hover:shadow-lg hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-70"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {submitting ? "Submitting..." : "Contact Patient Navigation"}
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
