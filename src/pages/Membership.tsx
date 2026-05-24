import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, CheckCircle2, FileCheck2, Send, UserCheck } from "lucide-react";
import { useState } from "react";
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
  email: z.string().email("Please enter a valid email."),
  message: z.string().min(10, "Please add a brief message."),
  consent: z.boolean().refine(Boolean, "Consent is required to submit this application."),
});

type MembershipValues = z.infer<typeof membershipSchema>;

export function Membership() {
  const { submitMembershipApplication } = useApp();
  const [loading, setLoading] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<MembershipValues>({
    resolver: zodResolver(membershipSchema),
    defaultValues: { type: "", consent: false },
  });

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
      <section className="bg-mist py-16 contrast-surface">
        <div className="container-page">
          <SectionHeader
            eyebrow="Membership"
            title="Join a national clinical research consortium"
            description="Membership is open to investigators, hospitals, industry partners, CROs, patient advocacy organizations, policy leaders, and public health collaborators."
          />
        </div>
      </section>

      <section className="py-16">
        <div className="container-page">
          <SectionHeader eyebrow="Who can join" title="Membership categories" />
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {membershipTypes.map(({ title, description, icon: Icon }) => (
              <article key={title} className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-soft">
                <Icon className="h-9 w-9 text-teal" aria-hidden="true" />
                <h3 className="mt-5 text-xl font-bold text-navy">{title}</h3>
                <p className="mt-3 text-slate-700">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-mist py-16 contrast-surface">
        <div className="container-page grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <SectionHeader eyebrow="Benefits" title="Why join Shaktipeeth?" />
            <div className="mt-6 space-y-4">
              {[
                "Access to a coordinated clinical trial feasibility and site readiness network.",
                "Shared SOPs, checklists, workshops, and operational guidance.",
                "Patient-centered collaboration with advocacy groups and trial navigation support.",
                "Structured policy dialogue and responsible research ecosystem development.",
              ].map((benefit) => (
                <div key={benefit} className="flex gap-3 rounded-md bg-white p-4 shadow-sm">
                  <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-teal" aria-hidden="true" />
                  <p className="font-semibold text-slate-800">{benefit}</p>
                </div>
              ))}
            </div>
          </div>
          <form onSubmit={handleSubmit(onSubmit)} className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm" noValidate>
            <h2 className="text-2xl font-bold text-navy">Membership Application</h2>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <label>
                <span className="form-label">Name</span>
                <input className="form-field" {...register("name")} />
                {errors.name && <p className="form-error">{errors.name.message}</p>}
              </label>
              <label>
                <span className="form-label">Organization</span>
                <input className="form-field" {...register("organization")} />
                {errors.organization && <p className="form-error">{errors.organization.message}</p>}
              </label>
              <label>
                <span className="form-label">Type</span>
                <select className="form-field" {...register("type")}>
                  <option value="">Select type</option>
                  {membershipTypes.map((item) => (
                    <option key={item.title}>{item.title}</option>
                  ))}
                </select>
                {errors.type && <p className="form-error">{errors.type.message}</p>}
              </label>
              <label>
                <span className="form-label">Email</span>
                <input className="form-field" type="email" {...register("email")} />
                {errors.email && <p className="form-error">{errors.email.message}</p>}
              </label>
            </div>
            <label className="mt-4 block">
              <span className="form-label">Message</span>
              <textarea className="form-field min-h-32" {...register("message")} />
              {errors.message && <p className="form-error">{errors.message.message}</p>}
            </label>
            <label className="mt-5 flex gap-3 text-sm font-medium text-slate-700">
              <input type="checkbox" className="mt-1 h-5 w-5 rounded border-slate-300 text-teal focus:ring-teal" {...register("consent")} />
              <span>I consent to be contacted about consortium membership and understand that submitted information will be used only for application review.</span>
            </label>
            {errors.consent && <p className="form-error">{errors.consent.message}</p>}
            <div className="mt-5">
              <DataNotice />
            </div>
            <button type="submit" disabled={loading} className="focus-ring mt-6 inline-flex items-center gap-2 rounded-md bg-teal px-5 py-3 font-bold text-white hover:bg-navy disabled:cursor-wait disabled:opacity-70">
              <Send className="h-4 w-4" aria-hidden="true" />
              {loading ? "Submitting..." : "Submit Application"}
            </button>
          </form>
        </div>
      </section>

      <section className="py-16">
        <div className="container-page">
          <SectionHeader eyebrow="Approval process" title="Three-step review" align="center" />
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              { title: "Apply", text: "Submit member details, organization profile, and intended collaboration area.", icon: Send },
              { title: "Review", text: "The consortium secretariat verifies fit, ethics alignment, and operational readiness.", icon: FileCheck2 },
              { title: "Onboard", text: "Approved members receive governance documents, access pathways, and working group orientation.", icon: UserCheck },
            ].map(({ title, text, icon: Icon }, index) => (
              <article key={title} className="contrast-panel rounded-md border border-slate-200 bg-white p-6 text-center shadow-sm">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-md bg-navy text-white">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </div>
                <p className="mt-5 text-sm font-bold uppercase tracking-wide text-teal">Step {index + 1}</p>
                <h3 className="mt-1 text-xl font-bold text-navy">{title}</h3>
                <p className="mt-3 text-slate-700">{text}</p>
                {index < 2 && <ArrowRight className="mx-auto mt-5 hidden h-5 w-5 text-gold md:block" aria-hidden="true" />}
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
