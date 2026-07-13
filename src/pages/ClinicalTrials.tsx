import { zodResolver } from "@hookform/resolvers/zod";
import { Search, Send } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { DataNotice } from "../components/DataNotice";
import { EmptyState } from "../components/EmptyState";
import { SectionHeader } from "../components/SectionHeader";
import { TrialCard } from "../components/TrialCard";
import { useApp } from "../context/AppContext";
import { indianStates } from "../constants/indianStates";
import type { SponsorType, TrialPhase, TrialStatus } from "../types";

const contactSchema = z.object({
  name: z.string().min(2, "Please enter your name."),
  email: z.string().email("Please enter a valid email address."),
  diagnosis: z.string().min(2, "Please share the diagnosis or area of interest."),
  city: z.string().min(2, "Please enter your city."),
  consent: z.boolean().refine(Boolean, "Consent is required before we can contact you."),
});

type ContactFormValues = z.infer<typeof contactSchema>;

export function ClinicalTrials() {
  const { trials, submitTrialInquiry } = useApp();
  const [search, setSearch] = useState("");
  const [area, setArea] = useState("All");
  const [phase, setPhase] = useState<TrialPhase | "All">("All");
  const [location, setLocation] = useState("All");
  const [status, setStatus] = useState<TrialStatus | "All">("All");
  const [sponsorType, setSponsorType] = useState<SponsorType | "All">("All");
  const [submitting, setSubmitting] = useState(false);

  const states = indianStates;
  const areas = Array.from(new Set(trials.map((trial) => trial.area)));

  const filteredTrials = useMemo(() => {
    const query = search.trim().toLowerCase();
    return trials.filter((trial) => {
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
  }, [area, location, phase, search, sponsorType, status, trials]);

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
      <section className="bg-mist py-16 contrast-surface">
        <div className="container-page">
          <SectionHeader
            eyebrow="Clinical trials"
            title="Search active cancer and rare disease studies"
            description="Explore trial opportunities across Indian hospitals and research networks. Speak with your treating doctor before making medical decisions."
          />
        </div>
      </section>

      <section className="py-12">
        <div className="container-page">
          <div className="contrast-panel rounded-md border border-slate-200 bg-white p-5 shadow-sm">
            <div className="space-y-4">
              <label className="block">
                <span className="form-label">Search</span>
                <span className="relative block">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    className="form-field h-12 pl-11"
                    placeholder="       Trial title, diagnosis, city"
                    aria-label="Search clinical trials"
                  />
                </span>
              </label>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
                <label>
                  <span className="form-label">Therapeutic area</span>
                  <select value={area} onChange={(event) => setArea(event.target.value)} className="form-field h-12">
                    <option>All</option>
                    {areas.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className="form-label">Phase</span>
                  <select value={phase} onChange={(event) => setPhase(event.target.value as TrialPhase | "All")} className="form-field h-12">
                    {['All', 'Phase I', 'Phase II', 'Phase III', 'Phase IV'].map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className="form-label">Location/State</span>
                  <select value={location} onChange={(event) => setLocation(event.target.value)} className="form-field h-12">
                    <option>All</option>
                    {states.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className="form-label">Status</span>
                  <select value={status} onChange={(event) => setStatus(event.target.value as TrialStatus | "All")} className="form-field h-12">
                    {['All', 'Recruiting', 'Active', 'Completed'].map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className="form-label">Sponsor</span>
                  <select value={sponsorType} onChange={(event) => setSponsorType(event.target.value as SponsorType | "All")} className="form-field h-12">
                    {['All', 'Academic', 'Pharma/Biotech', 'Government', 'CRO'].map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="focus-ring rounded-md border border-slate-300 px-5 py-3 font-bold text-navy hover:border-teal hover:text-teal"
                >
                  Reset filters
                </button>
              </div>
            </div>
          </div>

          <div className="mt-8 flex items-center justify-between gap-4">
            <p className="font-bold text-slate-700">{filteredTrials.length} trial listings found</p>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            {filteredTrials.map((trial) => (
              <TrialCard key={trial.id} trial={trial} />
            ))}
          </div>

          {filteredTrials.length === 0 && (
            <div className="mt-6">
              <EmptyState
                title="No matching trials found"
                message="Try adjusting the filters or share your details below so the patient navigation team can help identify relevant options."
              />
            </div>
          )}
        </div>
      </section>

      <section className="bg-mist py-16 contrast-surface">
        <div className="container-page grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <SectionHeader
              eyebrow="Patient navigation"
              title="Can't find a trial?"
              description="Share a few details and the Shaktipeeth team can guide you toward relevant clinical trial information."
            />
            <div className="mt-6">
              <DataNotice />
            </div>
          </div>
          <form onSubmit={handleSubmit(onSubmit)} className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm" noValidate>
            <div className="grid gap-4 md:grid-cols-2">
              <label>
                <span className="form-label">Name</span>
                <input className="form-field" {...register("name")} />
                {errors.name && <p className="form-error">{errors.name.message}</p>}
              </label>
              <label>
                <span className="form-label">Email</span>
                <input className="form-field" type="email" {...register("email")} />
                {errors.email && <p className="form-error">{errors.email.message}</p>}
              </label>
              <label>
                <span className="form-label">Diagnosis or area of interest</span>
                <input className="form-field" {...register("diagnosis")} />
                {errors.diagnosis && <p className="form-error">{errors.diagnosis.message}</p>}
              </label>
              <label>
                <span className="form-label">City</span>
                <input className="form-field" {...register("city")} />
                {errors.city && <p className="form-error">{errors.city.message}</p>}
              </label>
            </div>
            <label className="mt-5 flex gap-3 text-sm font-medium text-slate-700">
              <input type="checkbox" className="mt-1 h-5 w-5 rounded border-slate-300 text-teal focus:ring-teal" {...register("consent")} />
              <span>I consent to be contacted by Shaktipeeth for clinical trial matching and understand my information will be handled confidentially.</span>
            </label>
            {errors.consent && <p className="form-error">{errors.consent.message}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="focus-ring mt-6 inline-flex items-center gap-2 rounded-md bg-teal px-5 py-3 font-bold text-white hover:bg-navy disabled:cursor-wait disabled:opacity-70"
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
