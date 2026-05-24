import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, MapPin, Newspaper, Phone, Send, Stethoscope, UsersRound } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { DataNotice } from "../components/DataNotice";
import { SectionHeader } from "../components/SectionHeader";
import { useApp } from "../context/AppContext";

const contactSchema = z.object({
  name: z.string().min(2, "Please enter your name."),
  email: z.string().email("Please enter a valid email."),
  organization: z.string().min(2, "Please enter your organization or write individual."),
  queryType: z.string().min(1, "Please select a query type."),
  message: z.string().min(10, "Please enter a message."),
  consent: z.boolean().refine(Boolean, "Consent is required to submit this form."),
});

type ContactValues = z.infer<typeof contactSchema>;

export function Contact() {
  const { submitContactMessage } = useApp();
  const [loading, setLoading] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: { queryType: "", consent: false },
  });

  const onSubmit = async (values: ContactValues) => {
    setLoading(true);
    const saved = await submitContactMessage(values);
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
            eyebrow="Contact"
            title="Connect with the right Shaktipeeth team"
            description="Patients, investigators, media, and industry partners can use the form or dedicated contact options below."
          />
        </div>
      </section>
      <section className="py-16">
        <div className="container-page grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <form onSubmit={handleSubmit(onSubmit)} className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm" noValidate>
            <h2 className="text-2xl font-bold text-navy">Contact form</h2>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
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
                <span className="form-label">Organization</span>
                <input className="form-field" {...register("organization")} />
                {errors.organization && <p className="form-error">{errors.organization.message}</p>}
              </label>
              <label>
                <span className="form-label">Query type</span>
                <select className="form-field" {...register("queryType")}>
                  <option value="">Select</option>
                  <option>Patients</option>
                  <option>Investigators</option>
                  <option>Media</option>
                  <option>Industry Partners</option>
                  <option>General</option>
                </select>
                {errors.queryType && <p className="form-error">{errors.queryType.message}</p>}
              </label>
            </div>
            <label className="mt-4 block">
              <span className="form-label">Message</span>
              <textarea className="form-field min-h-36" {...register("message")} />
              {errors.message && <p className="form-error">{errors.message.message}</p>}
            </label>
            <label className="mt-5 flex gap-3 text-sm font-medium text-slate-700">
              <input type="checkbox" className="mt-1 h-5 w-5 rounded border-slate-300 text-teal focus:ring-teal" {...register("consent")} />
              <span>I consent to be contacted about my query and understand my information will be used only for responding to this request.</span>
            </label>
            {errors.consent && <p className="form-error">{errors.consent.message}</p>}
            <div className="mt-5">
              <DataNotice />
            </div>
            <button type="submit" disabled={loading} className="focus-ring mt-6 inline-flex items-center gap-2 rounded-md bg-teal px-5 py-3 font-bold text-white hover:bg-navy disabled:cursor-wait disabled:opacity-70">
              <Send className="h-4 w-4" aria-hidden="true" />
              {loading ? "Sending..." : "Send Message"}
            </button>
          </form>

          <aside className="space-y-6">
            <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-2xl font-bold text-navy">Office</h2>
              <address className="mt-5 space-y-4 not-italic text-slate-700">
                <p className="flex gap-3">
                  <MapPin className="mt-1 h-5 w-5 shrink-0 text-teal" aria-hidden="true" />
                  National Clinical Research Coordination Office, Mumbai, India
                </p>
                <p className="flex gap-3">
                  <Mail className="mt-1 h-5 w-5 shrink-0 text-teal" aria-hidden="true" />
                  contact@shaktipeethtrials.org
                </p>
                <p className="flex gap-3">
                  <Phone className="mt-1 h-5 w-5 shrink-0 text-teal" aria-hidden="true" />
                  +91 22 4000 1800
                </p>
              </address>
            </div>
            <div className="contrast-panel overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm">
              <iframe
                title="Map showing Mumbai, India for Shaktipeeth coordination office"
                src="https://www.google.com/maps?q=Mumbai%2C%20India&output=embed"
                className="h-64 w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { title: "Patients", email: "patients@shaktipeethtrials.org", icon: Stethoscope },
                { title: "Investigators", email: "investigators@shaktipeethtrials.org", icon: UsersRound },
                { title: "Media", email: "media@shaktipeethtrials.org", icon: Newspaper },
                { title: "Industry Partners", email: "industry@shaktipeethtrials.org", icon: Mail },
              ].map(({ title, email, icon: Icon }) => (
                <a key={title} href={`mailto:${email}`} className="focus-ring rounded-md border border-slate-200 bg-white p-4 shadow-sm hover:border-teal">
                  <Icon className="h-6 w-6 text-teal" aria-hidden="true" />
                  <h3 className="mt-3 font-bold text-navy">{title}</h3>
                  <p className="mt-1 text-sm text-slate-600">{email}</p>
                </a>
              ))}
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
