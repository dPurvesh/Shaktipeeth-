import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, CheckCircle2, Loader2, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { DataNotice } from "../components/DataNotice";
import { SearchableSelect } from "../components/SearchableSelect";
import { useApp } from "../context/AppContext";
import { membershipTypes } from "../data";
import { emailSchema, nameSchema } from "../utils/validation";

const membershipSchema = z.object({
  name: nameSchema("Full name"),
  organization: z.string().trim().min(2, "Please enter your organization or institution."),
  type: z.string().min(1, "Please select a membership category."),
  email: emailSchema,
  message: z.string().trim().min(10, "Please add a brief message (min 10 characters)."),
  consent: z.boolean().refine(Boolean, "Consent is required to submit this application."),
});

type MembershipValues = z.infer<typeof membershipSchema>;

const membershipCategoryTitles = membershipTypes.map((item) => item.title);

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
    setValue,
    trigger,
    formState: { errors },
  } = useForm<MembershipValues>({
    resolver: zodResolver(membershipSchema),
    defaultValues: { type: "", consent: false },
    mode: "onTouched",
  });

  const selectedType = watch("type");
  const selectedCategoryHint = membershipTypes.find((t) => t.title === selectedType)?.description;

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
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5 space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">Collaborative Advantage</p>
              <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#242522]">
                Why Join the Consortium?
              </h2>
            </div>

            <div className="space-y-3">
              {[
                "Multicenter clinical trial feasibility and validated site readiness network.",
                "Consortium SOPs, checklists, monitoring templates, and GCP training modules.",
                "Patient navigation integration connecting pre-screened patients to your site.",
                "Constructive regulatory dialogue and national research capacity building.",
              ].map((benefit) => (
                <div key={benefit} className="flex gap-3 rounded-xl border border-[#DED8CB] bg-[#FCFAF6] p-3.5 shadow-xs">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#52685A]" aria-hidden="true" />
                  <p className="text-xs font-medium text-[#343632] leading-relaxed">{benefit}</p>
                </div>
              ))}
            </div>

            <DataNotice />
          </div>

          <div className="lg:col-span-7">
            <form
              ref={formRef}
              onSubmit={handleSubmit(onSubmit)}
              className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-5 sm:p-8 shadow-sm"
              noValidate
            >
              <div className="pb-4 mb-5 border-b border-[#DED8CB]/60">
                <h2 className="font-serif text-xl font-medium tracking-tight text-[#242522]">
                  Submit Membership Application
                </h2>
                <p className="mt-0.5 text-xs text-[#6F7068]">
                  Join our network of healthcare providers, clinical researchers, and trial sponsors.
                </p>
              </div>

              {/* Section 01: Applicant & Organization */}
              <div className="pb-5 border-b border-[#DED8CB]/60">
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#52685A] mb-3.5">
                  01 · Applicant &amp; Organization
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#242522] mb-1.5">Full Name</label>
                    <input
                      className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] placeholder:text-[#8C9087] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                      placeholder="Dr. / Full Name"
                      {...register("name")}
                    />
                    {errors.name && <p className="mt-1 text-[11px] text-[#A64B44]">{errors.name.message}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#242522] mb-1.5">Organization / Hospital</label>
                    <input
                      className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] placeholder:text-[#8C9087] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                      placeholder="Institution or Company"
                      {...register("organization")}
                    />
                    {errors.organization && <p className="mt-1 text-[11px] text-[#A64B44]">{errors.organization.message}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#242522] mb-1.5">Membership Category</label>
                    <SearchableSelect
                      options={membershipCategoryTitles}
                      value={selectedType || ""}
                      onChange={(val) =>
                        setValue("type", val, {
                          shouldValidate: true,
                          shouldDirty: true,
                          shouldTouch: true,
                        })
                      }
                      onBlur={() => void trigger("type")}
                      placeholder="Select category"
                      searchable={false}
                      ariaLabel="Membership Category"
                    />
                    {errors.type && <p className="mt-1 text-[11px] text-[#A64B44]">{errors.type.message}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#242522] mb-1.5">Professional Email</label>
                    <input
                      className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] placeholder:text-[#8C9087] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                      type="email"
                      placeholder="name@domain.com"
                      {...register("email")}
                    />
                    {errors.email && <p className="mt-1 text-[11px] text-[#A64B44]">{errors.email.message}</p>}
                  </div>
                </div>

                {selectedCategoryHint && (
                  <div className="mt-3.5 rounded-lg border border-[#DED8CB] bg-[#F6F3EC] px-3.5 py-2.5 text-xs text-[#55564F]">
                    <span className="font-semibold text-[#242522]">Scope: </span>
                    {selectedCategoryHint}
                  </div>
                )}
              </div>

              {/* Section 02: Clinical Focus */}
              <div className="pt-5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#52685A] mb-3">
                  02 · Clinical Focus &amp; Capabilities
                </p>
                <label className="block text-xs font-medium text-[#242522] mb-1.5">
                  Interest &amp; Clinical Capabilities
                </label>
                <textarea
                  rows={3}
                  className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] placeholder:text-[#8C9087] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all resize-y"
                  placeholder="Briefly describe your oncology focus, trial facilities, or research interests..."
                  {...register("message")}
                />
                {errors.message && <p className="mt-1 text-[11px] text-[#A64B44]">{errors.message.message}</p>}
              </div>

              {/* Consent */}
              <div className="mt-5 rounded-xl border border-[#DED8CB]/70 bg-[#FAF8F5] px-3.5 py-3">
                <label className="flex items-start gap-2.5 text-[11px] text-[#6F7068] cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-[#DED8CB] text-[#52685A] focus:ring-[#52685A]"
                    {...register("consent")}
                  />
                  <span className="leading-relaxed">
                    I confirm this application represents a bona fide institution or investigator and agree to standard consortium review protocols.
                  </span>
                </label>
                {errors.consent && <p className="mt-1 pl-6 text-[11px] text-[#A64B44]">{errors.consent.message}</p>}
              </div>

              {/* Submit Bar */}
              <div className="mt-6 pt-5 border-t border-[#DED8CB]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-[11px] text-[#6F7068]">
                  Reviewed by the Consortium Secretariat
                </p>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#242522] px-6 py-2.5 text-xs font-medium text-[#FCFAF6] transition-colors hover:bg-[#333530] disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#52685A]/30"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Submit Expression of Interest</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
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
