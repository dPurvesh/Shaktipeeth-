import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, CheckCircle2, Loader2, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { DataNotice } from "../components/DataNotice";
import { useApp } from "../context/AppContext";

const ROLE_OPTIONS = [
  {
    value: "Doctor / Investigator",
    route: "membership" as const,
    hint: "Connect with mentorship, multi-centre trials, investigator forums, and research training.",
  },
  {
    value: "Hospital / Research Site",
    route: "membership" as const,
    hint: "Strengthen site readiness, SOPs, internal audits, and access collaborative oncology studies.",
  },
  {
    value: "Academic / Scientific Partner",
    route: "membership" as const,
    hint: "Collaborate on investigator-led trials, biostatistics, translational science, and education.",
  },
  {
    value: "Pharma / Biotech",
    route: "membership" as const,
    hint: "Partner with verified investigators and trial-ready centres across India.",
  },
  {
    value: "CRO",
    route: "membership" as const,
    hint: "Coordinate multi-centre feasibility, investigator recruitment, and operational execution.",
  },
  {
    value: "Patient Advocate",
    route: "membership" as const,
    hint: "Support awareness, ethical representation, and patient navigation across the consortium.",
  },
  {
    value: "Patient / Family",
    route: "contact" as const,
    hint: "Ask a question about clinical trials or request free navigator guidance. You can also register directly in the Patient Portal.",
  },
  {
    value: "Media / General",
    route: "contact" as const,
    hint: "Press, policy dialogue, regulatory inquiries, or general consortium questions.",
  },
] as const;

const expressInterestSchema = z.object({
  name: z.string().min(2, "Please enter your full name."),
  email: z.string().email("Please enter a valid email address."),
  organization: z.string().min(2, "Please enter your hospital, organization, or 'Individual'."),
  role: z.string().min(1, "Please select how you'd like to participate."),
  message: z.string().min(10, "Please share a short note (at least 10 characters)."),
  consent: z.boolean().refine(Boolean, "Consent is required to submit this form."),
});

type ExpressInterestValues = z.infer<typeof expressInterestSchema>;

const ROLE_PARAM_MAP: Record<string, string> = {
  doctor: "Doctor / Investigator",
  investigator: "Doctor / Investigator",
  hospital: "Hospital / Research Site",
  academic: "Academic / Scientific Partner",
  pharma: "Pharma / Biotech",
  industry: "Pharma / Biotech",
  cro: "CRO",
  advocate: "Patient Advocate",
  patient: "Patient / Family",
  media: "Media / General",
  general: "Media / General",
};

export function ExpressInterest() {
  const [searchParams] = useSearchParams();
  const { submitContactMessage } = useApp();
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const paramRole = (searchParams.get("role") || "").trim().toLowerCase();
  const initialRole = ROLE_PARAM_MAP[paramRole] || "Doctor / Investigator";

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ExpressInterestValues>({
    resolver: zodResolver(expressInterestSchema),
    defaultValues: { role: initialRole, consent: false },
    mode: "onTouched",
  });

  useEffect(() => {
    if (ROLE_PARAM_MAP[paramRole]) {
      setValue("role", ROLE_PARAM_MAP[paramRole]);
    }
  }, [paramRole, setValue]);

  const selectedRoleValue = watch("role");
  const selectedRole = ROLE_OPTIONS.find((r) => r.value === selectedRoleValue) ?? ROLE_OPTIONS[0];

  const onSubmit = async (values: ExpressInterestValues) => {
    setLoading(true);
    const saved = await submitContactMessage({
      name: values.name,
      email: values.email,
      organization: values.organization,
      queryType: values.role,
      message: values.message,
      consent: values.consent,
    });

    if (saved) {
      setSubmitted(true);
      reset({ role: values.role, consent: false });
    }
    setLoading(false);
  };

  return (
    <div className="bg-[#F5F9FC] pb-20">
      {/* Header */}
      <section className="site-hero relative overflow-hidden py-14 text-white sm:py-20">
        <div className="container-page relative z-10">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em]">
              Shaktipeeth Consortium
            </span>
            <h1 className="mt-5 text-3xl font-extrabold tracking-[-0.03em] text-white sm:text-5xl">
              Express Interest
            </h1>
            <p className="hero-copy mt-4 max-w-2xl text-base leading-relaxed text-white/80">
              One simple form for investigators, hospitals, sponsors, CROs, patient advocates, patients, and general inquiries. Share how you'd like to connect and our secretariat will follow up.
            </p>
          </div>
        </div>
      </section>

      <section className="container-page relative z-10 mt-10 sm:mt-12">
        <div className="grid items-start gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10">
          {/* Form Card */}
          <div className="rounded-3xl border border-[#D7E3EC] bg-white p-6 shadow-card sm:p-9">
            {submitted ? (
              <div className="py-10 text-center">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#E7F7EF] text-[#28B67A]">
                  <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
                </div>
                <h2 className="mt-5 text-2xl font-extrabold text-[#0B2E59]">Thank you for reaching out</h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-[#5B7083]">
                  Your interest has been recorded with the Shaktipeeth Secretariat. Our team will review your note and respond shortly.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="focus-ring rounded-xl border border-[#D7E3EC] bg-white px-5 py-2.5 text-xs font-bold text-[#0B2E59] hover:bg-[#EEF7F8]"
                  >
                    Submit another note
                  </button>
                  <Link
                    to="/"
                    className="focus-ring inline-flex items-center gap-1.5 rounded-xl bg-[#0B2E59] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#173B5D]"
                  >
                    Back to Home
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
                <div>
                  <h2 className="text-xl font-bold text-[#0B2E59]">Let’s start a conversation</h2>
                  <p className="mt-1 text-xs text-[#5B7083]">
                    Choose your role below so we route your message to the right consortium team.
                  </p>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <label className="block">
                    <span className="form-label">Full Name</span>
                    <input
                      className="form-field h-11"
                      placeholder="e.g. Dr. A. Verma or Priya Sharma"
                      {...register("name")}
                    />
                    {errors.name && <p className="form-error">{errors.name.message}</p>}
                  </label>

                  <label className="block">
                    <span className="form-label">Email Address</span>
                    <input
                      className="form-field h-11"
                      type="email"
                      placeholder="you@shaktipeethtrials.org"
                      {...register("email")}
                    />
                    {errors.email && <p className="form-error">{errors.email.message}</p>}
                  </label>

                  <label className="block">
                    <span className="form-label">Organisation / Hospital</span>
                    <input
                      className="form-field h-11"
                      placeholder="Institution name or 'Individual'"
                      {...register("organization")}
                    />
                    {errors.organization && <p className="form-error">{errors.organization.message}</p>}
                  </label>

                  <label className="block">
                    <span className="form-label">I am joining / writing as</span>
                    <select className="form-field h-11" {...register("role")}>
                      {ROLE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.value}
                        </option>
                      ))}
                    </select>
                    {errors.role && <p className="form-error">{errors.role.message}</p>}
                  </label>
                </div>

                <div className="rounded-2xl border border-[#BDE9E4] bg-[#E4F8F6]/60 px-5 py-3.5 text-xs leading-relaxed text-[#006B6E]">
                  <span className="font-bold">{selectedRole.value}:</span> {selectedRole.hint}
                  {selectedRole.value === "Patient / Family" && (
                    <>
                      {" "}
                      <Link to="/patient-portal" className="font-bold underline hover:text-[#0B2E59]">
                        Open Patient Portal
                      </Link>
                    </>
                  )}
                </div>

                <label className="block">
                  <span className="form-label">How would you like to participate or how can we help?</span>
                  <textarea
                    rows={4}
                    className="form-field resize-y"
                    placeholder="Share a brief overview of your research focus, hospital/organisation, or question..."
                    {...register("message")}
                  />
                  {errors.message && <p className="form-error">{errors.message.message}</p>}
                </label>

                <label className="flex items-start gap-2.5 text-xs text-[#42576A]">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 rounded border-[#D7E3EC] text-[#00A7A0] focus:ring-[#00A7A0]/20"
                    {...register("consent")}
                  />
                  <span>
                    I consent to Shaktipeeth storing this submission solely to respond to my inquiry in accordance with the{" "}
                    <Link to="/privacy-policy" className="font-semibold text-[#008F8A] underline">
                      Privacy Policy
                    </Link>
                    .
                  </span>
                </label>
                {errors.consent && <p className="form-error">{errors.consent.message}</p>}

                <button
                  type="submit"
                  disabled={loading}
                  className="focus-ring inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A7A0] px-6 py-3.5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(0,167,160,0.25)] transition-all hover:bg-[#008F8A] disabled:opacity-60 sm:w-auto"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <span>Submit Interest</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          {/* Sidebar Info */}
          <aside className="space-y-6">
            <div className="rounded-3xl border border-[#D7E3EC] bg-white p-6 shadow-subtle sm:p-7">
              <h3 className="text-base font-bold text-[#0B2E59]">Direct Secretariat Contact</h3>
              <address className="mt-4 space-y-3 not-italic text-sm text-[#42576A]">
                <p className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#008F8A]" aria-hidden="true" />
                  <span>National Clinical Research Office, Mumbai, India</span>
                </p>
                <p className="flex items-center gap-3">
                  <Mail className="h-4 w-4 shrink-0 text-[#008F8A]" aria-hidden="true" />
                  <a href="mailto:contact@shaktipeethtrials.org" className="font-semibold text-[#0B2E59] hover:underline">
                    contact@shaktipeethtrials.org
                  </a>
                </p>
                <p className="flex items-center gap-3">
                  <Phone className="h-4 w-4 shrink-0 text-[#008F8A]" aria-hidden="true" />
                  <a href="tel:+912240001800" className="font-semibold text-[#0B2E59] hover:underline">
                    +91 22 4000 1800
                  </a>
                </p>
              </address>
            </div>

            <div className="rounded-3xl border border-[#D7E3EC] bg-white p-6 shadow-subtle sm:p-7">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0B2E59]">
                <ShieldCheck className="h-4 w-4 text-[#008F8A]" aria-hidden="true" />
                <span>Already part of the network?</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#5B7083]">
                Verified investigators, hospitals, Pharma sponsors, CROs, and registered patients can sign in directly to their workspaces.
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <Link
                  to="/stakeholder-portal"
                  className="focus-ring rounded-xl bg-[#0B2E59] px-4 py-2.5 text-center text-xs font-bold text-white hover:bg-[#173B5D]"
                >
                  Stakeholder / Investigator Portal
                </Link>
                <Link
                  to="/patient-portal"
                  className="focus-ring rounded-xl border border-[#D7E3EC] bg-[#F5F9FC] px-4 py-2.5 text-center text-xs font-bold text-[#0B2E59] hover:bg-[#EEF7F8]"
                >
                  Patient Portal
                </Link>
              </div>
            </div>

            <DataNotice />
          </aside>
        </div>
      </section>
    </div>
  );
}
