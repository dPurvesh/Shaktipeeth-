import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, CheckCircle2, FileCheck2, Send, UserCheck, Loader2 } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { DataNotice } from "../components/DataNotice";
import { membershipTypes } from "../data";
import { useApp } from "../context/AppContext";

const membershipSchema = z.object({
  name: z.string().min(2, "Please enter your name."),
  organization: z.string().min(2, "Please enter your organization or institution."),
  type: z.string().min(1, "Please select a membership category."),
  email: z.string().email("Please enter a valid email address."),
  message: z.string().min(10, "Please add a brief message (min 10 characters)."),
  consent: z.boolean().refine(Boolean, "Consent is required to submit this application."),
});

type MembershipValues = z.infer<typeof membershipSchema>;

export function Membership() {
  const { submitMembershipApplication } = useApp();
  const [loading, setLoading] = useState(false);
  const [showStickyApply, setShowStickyApply] = useState(false);

  const formRef = useRef<HTMLFormElement>(null);
  const heroRef = useRef<HTMLElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<MembershipValues>({
    resolver: zodResolver(membershipSchema),
    defaultValues: { type: "", consent: false },
    mode: "onTouched",
  });

  const selectedType = watch("type");
  const selectedCategoryHint = membershipTypes.find(t => t.title === selectedType)?.description;

  useEffect(() => {
    const handleScroll = () => {
      if (heroRef.current) {
        const heroBottom = heroRef.current.getBoundingClientRect().bottom;
        setShowStickyApply(heroBottom < 0);
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToForm = () => {
    if (formRef.current) {
      const y = formRef.current.getBoundingClientRect().top + window.scrollY - 100;
      window.scrollTo({ top: y, behavior: "smooth" });
    }
  };

  const onSubmit = async (values: MembershipValues) => {
    setLoading(true);
    const saved = await submitMembershipApplication(values);
    if (saved) {
      reset();
    }
    setLoading(false);
  };

  return (
    <div className="space-y-16 sm:space-y-20 pb-20">
      {/* ── Page Header ── */}
      <section ref={heroRef} className="pt-8 sm:pt-14 border-b border-[#E2DDD3] pb-12">
        <div className="container-page max-w-4xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">
            Research Network Collaboration
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#242522] sm:text-4xl lg:text-5xl leading-tight">
            Partner With Us in Clinical Research
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#55564F] leading-relaxed max-w-2xl">
            Join a growing national network of cancer hospitals, certified oncologists, trial sponsors, and patient advocacy groups working together to make clinical trials accessible across India.
          </p>
        </div>
      </section>

      {/* ── Membership Categories ── */}
      <section className="container-page">
        <div className="max-w-2xl mb-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">Ecosystem Pathways</p>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-[#242522]">
            Membership Categories
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-[#55564F] leading-relaxed">
            Tailored collaborative pathways for every participant in the clinical trial process.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {membershipTypes.map(({ title, description, icon: Icon }) => (
            <article key={title} className="card-warm-hover flex flex-col p-6 sm:p-7">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAEFEA] text-[#52685A] mb-4">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-[#242522]">{title}</h3>
              <p className="mt-2 text-xs sm:text-sm text-[#55564F] leading-relaxed flex-1">{description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ── Benefits & Application Form ── */}
      <section className="container-page">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">Collaborative Advantage</p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#242522]">
              Why Join the Consortium?
            </h2>
            
            <div className="mt-6 space-y-3.5">
              {[
                "Multicenter clinical trial feasibility and validated site readiness network.",
                "Consortium SOPs, checklists, monitoring templates, and GCP training modules.",
                "Patient navigation integration connecting pre-screened patients to your site.",
                "Constructive regulatory dialogue and national research capacity building.",
              ].map((benefit) => (
                <div key={benefit} className="flex gap-3.5 rounded-xl border border-[#DED8CB] bg-[#FCFAF6] p-4 shadow-subtle">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#52685A]" aria-hidden="true" />
                  <p className="text-xs sm:text-sm font-medium text-[#343632] leading-relaxed">{benefit}</p>
                </div>
              ))}
            </div>
          </div>
          
          <form
            ref={formRef}
            onSubmit={handleSubmit(onSubmit)}
            className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-6 sm:p-8 lg:p-10 shadow-subtle"
            noValidate
          >
            <h2 className="text-xl font-bold text-[#242522]">Submit Membership Application</h2>
            <p className="mt-1 text-xs text-[#6F7068]">
              Join our network of healthcare providers, clinical researchers, and trial sponsors.
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label>
                <span className="form-label">Full Name</span>
                <input className="form-field" placeholder="Dr. / Full Name" {...register("name")} />
                {errors.name && <p className="form-error">{errors.name.message}</p>}
              </label>

              <label>
                <span className="form-label">Organization / Hospital</span>
                <input className="form-field" placeholder="Institution or Company" {...register("organization")} />
                {errors.organization && <p className="form-error">{errors.organization.message}</p>}
              </label>

              <label>
                <span className="form-label">Membership Category</span>
                <select className="form-field h-10 text-xs bg-[#FCFAF6]" {...register("type")}>
                  <option value="">Select category</option>
                  {membershipTypes.map((type) => (
                    <option key={type.title} value={type.title}>
                      {type.title}
                    </option>
                  ))}
                </select>
                {errors.type && <p className="form-error">{errors.type.message}</p>}
              </label>

              <label>
                <span className="form-label">Professional Email</span>
                <input className="form-field" type="email" placeholder="name@domain.com" {...register("email")} />
                {errors.email && <p className="form-error">{errors.email.message}</p>}
              </label>
            </div>

            {selectedCategoryHint && (
              <div className="mt-3 rounded-lg border border-[#DED8CB] bg-[#F6F3EC] p-3 text-xs text-[#55564F]">
                <span className="font-semibold text-[#242522]">Scope: </span>
                {selectedCategoryHint}
              </div>
            )}

            <label className="mt-4 block">
              <span className="form-label">Interest & Clinical Capabilities</span>
              <textarea
                className="form-field min-h-28"
                placeholder="Briefly describe your oncology focus, trial facilities, or research interests..."
                {...register("message")}
              />
              {errors.message && <p className="form-error">{errors.message.message}</p>}
            </label>

            <label className="mt-4 flex items-start gap-2.5 text-xs text-[#55564F]">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 rounded border-[#DED8CB] text-[#52685A] focus:ring-[#52685A]/20"
                {...register("consent")}
              />
              <span className="leading-relaxed">
                I confirm this application represents a bona fide institution or investigator and agree to standard consortium review protocols.
              </span>
            </label>
            {errors.consent && <p className="form-error">{errors.consent.message}</p>}

            <div className="mt-5">
              <DataNotice />
            </div>

            <div className="mt-6">
              <button
                type="submit"
                disabled={loading}
                className="focus-ring inline-flex items-center gap-2 rounded-xl bg-[#242522] px-6 py-3.5 text-xs font-semibold tracking-wide text-[#FCFAF6] shadow-subtle transition-all duration-150 hover:bg-[#343632] disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Submitting Application...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>Submit Membership Expression of Interest</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Floating Apply CTA on scroll */}
      {showStickyApply && (
        <div className="fixed bottom-6 right-6 z-40 animate-in fade-in slide-in-from-bottom-4 duration-200">
          <button
            onClick={scrollToForm}
            className="focus-ring inline-flex items-center gap-2 rounded-full bg-[#242522] px-5 py-3 text-xs font-bold text-[#FCFAF6] shadow-lg hover:bg-[#343632]"
          >
            <span>Apply for Membership</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
