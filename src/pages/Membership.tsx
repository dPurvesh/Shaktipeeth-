import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, CheckCircle2, FileCheck2, Send, UserCheck, Loader2 } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { DataNotice } from "../components/DataNotice";
import { SectionHeader } from "../components/SectionHeader";
import { membershipTypes } from "../data";
import { useApp } from "../context/AppContext";

const membershipSchema = z.object({
  name: z.string().min(2, "Please enter your name."),
  organization: z.string().min(2, "Please enter your organization."),
  type: z.string().min(1, "Please select a membership type."),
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
    <>
      <section ref={heroRef} className="relative overflow-hidden bg-navy py-20">
        <div className="absolute inset-0 bg-gradient-to-br from-navy via-[#0e3a5e] to-teal/30" />
        <div className="absolute top-10 left-1/3 w-72 h-72 bg-teal/15 rounded-full blur-[100px]" />
        <div className="container-page relative z-10 max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-widest text-emerald-300">Membership</p>
          <h1 className="mt-4 text-4xl font-extrabold text-white sm:text-5xl leading-tight">Join the Consortium</h1>
          <p className="mt-4 text-lg text-slate-300">Open to investigators, hospitals, industry partners, CROs, and advocacy organizations.</p>
        </div>
      </section>

      <section className="py-20">
        <div className="container-page">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-bold uppercase tracking-widest text-teal">Who can join</p>
            <h2 className="mt-3 text-4xl font-extrabold text-navy">Membership Categories</h2>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {membershipTypes.map(({ title, description, icon: Icon }) => (
              <article key={title} className="group flex flex-col h-full rounded-2xl border border-slate-100 bg-white p-8 shadow-sm transition-all duration-300 hover:-translate-y-2 hover:shadow-xl hover:border-teal/30">
                <div className="grid h-14 w-14 place-items-center rounded-xl bg-gradient-to-br from-teal to-emerald-500 text-white shadow-md shadow-teal/20 transition-transform group-hover:scale-110">
                  <Icon className="h-7 w-7" aria-hidden="true" />
                </div>
                <h3 className="mt-6 text-xl font-bold text-navy">{title}</h3>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed flex-grow">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 bg-gradient-to-b from-slate-50 to-white">
        <div className="container-page grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-teal">Benefits</p>
            <h2 className="mt-3 text-3xl font-extrabold text-navy">Why Join?</h2>
            <div className="mt-8 space-y-5">
              {[
                "Coordinated clinical trial feasibility & site readiness network.",
                "Shared SOPs, checklists, workshops, and operational guidance.",
                "Patient-centered collaboration with advocacy groups.",
                "Structured policy dialogue and research ecosystem development.",
              ].map((benefit) => (
                <div key={benefit} className="flex gap-4 rounded-xl border border-slate-100 bg-white p-5 shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5">
                  <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-teal" aria-hidden="true" />
                  <p className="font-semibold text-slate-800 leading-relaxed">{benefit}</p>
                </div>
              ))}
            </div>
          </div>
          
          <form ref={formRef} onSubmit={handleSubmit(onSubmit)} className="rounded-2xl border border-slate-100 bg-white p-6 md:p-8 lg:p-10 shadow-sm" noValidate>
            <h2 className="text-2xl font-extrabold text-navy">Apply Now</h2>
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              <label className="block">
                <span className="form-label">Name</span>
                <input className={`form-field w-full h-12 ${errors.name ? 'border-red-300 focus:border-red-500 focus:ring-red-200' : ''}`} {...register("name")} />
                {errors.name && <p className="form-error mt-1">{errors.name.message}</p>}
              </label>
              <label className="block">
                <span className="form-label">Organization</span>
                <input className={`form-field w-full h-12 ${errors.organization ? 'border-red-300 focus:border-red-500 focus:ring-red-200' : ''}`} {...register("organization")} />
                {errors.organization && <p className="form-error mt-1">{errors.organization.message}</p>}
              </label>
              <label className="block md:col-span-2">
                <span className="form-label">Type</span>
                <select className={`form-field w-full h-12 ${errors.type ? 'border-red-300 focus:border-red-500 focus:ring-red-200' : ''}`} {...register("type")}>
                  <option value="">Select type</option>
                  {membershipTypes.map((item) => (
                    <option key={item.title} value={item.title}>{item.title}</option>
                  ))}
                </select>
                {selectedCategoryHint && (
                  <div className="mt-3 flex items-start gap-2 rounded-lg bg-teal/5 border border-teal/10 p-4 text-sm text-teal font-medium animate-in fade-in slide-in-from-top-1">
                    <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{selectedCategoryHint}</span>
                  </div>
                )}
                {errors.type && <p className="form-error mt-1">{errors.type.message}</p>}
              </label>
              <label className="block md:col-span-2">
                <span className="form-label">Email</span>
                <input className={`form-field w-full h-12 ${errors.email ? 'border-red-300 focus:border-red-500 focus:ring-red-200' : ''}`} type="email" {...register("email")} />
                {errors.email && <p className="form-error mt-1">{errors.email.message}</p>}
              </label>
            </div>
            <label className="mt-6 block">
              <span className="form-label">Message</span>
              <textarea className={`form-field w-full min-h-[8rem] ${errors.message ? 'border-red-300 focus:border-red-500 focus:ring-red-200' : ''}`} {...register("message")} />
              {errors.message && <p className="form-error mt-1">{errors.message.message}</p>}
            </label>
            <label className="mt-6 flex items-start gap-3 text-sm font-medium text-slate-700 cursor-pointer group">
              <div className="relative flex items-start pt-0.5">
                <input type="checkbox" className="peer mt-0 h-5 w-5 cursor-pointer rounded border-slate-300 text-teal focus:ring-teal" {...register("consent")} />
              </div>
              <span className="group-hover:text-navy transition-colors leading-relaxed">
                I consent to be contacted about consortium membership and understand that submitted information will be used only for application review.
              </span>
            </label>
            {errors.consent && <p className="form-error mt-2">{errors.consent.message}</p>}
            <div className="mt-6">
              <DataNotice />
            </div>
            <button type="submit" disabled={loading} className="focus-ring mt-8 inline-flex w-full md:w-auto justify-center items-center gap-2 rounded-xl bg-gradient-to-r from-teal to-emerald-500 px-8 py-4 font-bold text-white shadow-md shadow-teal/20 transition-all hover:shadow-lg hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-70">
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="h-5 w-5" aria-hidden="true" />
                  Submit Application
                </>
              )}
            </button>
          </form>
        </div>
      </section>

      <section className="py-20">
        <div className="container-page">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-sm font-bold uppercase tracking-widest text-teal">Approval process</p>
            <h2 className="mt-3 text-4xl font-extrabold text-navy">Three-Step Review</h2>
          </div>
          <div className="relative mt-16 grid gap-10 md:grid-cols-3 md:gap-6">
            {/* Connecting line for desktop */}
            <div className="absolute top-8 left-[16.66%] right-[16.66%] hidden h-1 rounded-full bg-slate-100 md:block" aria-hidden="true">
              <div className="h-full w-1/3 rounded-full bg-gradient-to-r from-teal to-teal/30" />
            </div>

            {[
              { title: "Apply", text: "Submit member details, organization profile, and intended collaboration area.", icon: Send },
              { title: "Review", text: "The consortium secretariat verifies fit, ethics alignment, and operational readiness.", icon: FileCheck2 },
              { title: "Onboard", text: "Approved members receive governance documents, access pathways, and working group orientation.", icon: UserCheck },
            ].map(({ title, text, icon: Icon }, index) => {
              const isCurrent = index === 0;
              return (
                <article key={title} className="relative flex flex-col items-center text-center">
                  <div className={`z-10 grid h-16 w-16 place-items-center rounded-full border-4 border-white shadow-md transition-colors ${isCurrent ? 'bg-teal text-white ring-4 ring-teal/10' : 'bg-white text-slate-400 border-slate-100'}`}>
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <div className={`mt-6 rounded-xl border p-6 md:p-8 w-full h-full transition-colors ${isCurrent ? 'bg-teal/5 border-teal/20 shadow-sm' : 'bg-white border-slate-200'}`}>
                    <p className={`text-xs font-bold uppercase tracking-wider ${isCurrent ? 'text-teal' : 'text-slate-400'}`}>Step {index + 1}</p>
                    <h3 className={`mt-2 text-xl font-bold ${isCurrent ? 'text-navy' : 'text-slate-700'}`}>{title}</h3>
                    <p className="mt-3 text-sm text-slate-600 leading-relaxed">{text}</p>
                  </div>
                  {/* Mobile connecting line */}
                  {index < 2 && <div className="absolute -bottom-8 left-1/2 h-8 w-0.5 -translate-x-1/2 bg-slate-200 md:hidden" aria-hidden="true" />}
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Sticky Apply Now Button */}
      <div 
        className={`fixed bottom-6 right-6 z-40 transition-all duration-500 ease-in-out ${
          showStickyApply ? 'translate-y-0 opacity-100 visible' : 'translate-y-10 opacity-0 invisible'
        }`}
      >
        <button 
          onClick={scrollToForm} 
          className="focus-ring flex items-center gap-2 rounded-full bg-gradient-to-r from-teal to-emerald-500 px-6 py-4 font-bold text-white shadow-xl shadow-teal/25 hover:-translate-y-1 transition-all"
          aria-label="Scroll to application form"
        >
          Apply Now
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </>
  );
}
