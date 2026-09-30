import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, MapPin, Phone, Send, Loader2, HeartHandshake, ShieldCheck, HelpCircle } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { DataNotice } from "../components/DataNotice";
import { useApp } from "../context/AppContext";

const contactSchema = z.object({
  name: z.string().min(2, "Please enter your name."),
  email: z.string().email("Please enter a valid email address."),
  organization: z.string().min(2, "Please enter your organization or write individual."),
  queryType: z.string().min(1, "Please select an inquiry category."),
  message: z.string().min(10, "Please enter a message (at least 10 characters)."),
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
    <div className="space-y-12 sm:space-y-16 pb-20">
      {/* ── Page Header ── */}
      <section className="pt-8 sm:pt-14 border-b border-[#E2DDD3] pb-10">
        <div className="container-page max-w-4xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">
            We Are Here to Help
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#242522] sm:text-4xl">
            Contact Us
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#55564F] leading-relaxed max-w-2xl">
            Whether you are a patient seeking trial options, an oncologist exploring research protocols, or an institution interested in joining our network, we welcome your inquiry.
          </p>
        </div>
      </section>

      {/* ── Contact Content ── */}
      <section className="container-page">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          {/* Inquiry Form */}
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-6 sm:p-8 shadow-subtle"
            noValidate
          >
            <h2 className="text-xl font-bold text-[#242522]">Send us a message</h2>
            <p className="mt-1 text-xs text-[#6F7068]">Our team responds promptly to help guide you or your organization.</p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label>
                <span className="form-label">Your Name</span>
                <input className="form-field" placeholder="e.g. Priya Sharma or Dr. A. Verma" {...register("name")} />
                {errors.name && <p className="form-error">{errors.name.message}</p>}
              </label>

              <label>
                <span className="form-label">Email Address</span>
                <input className="form-field" type="email" placeholder="yourname@example.com" {...register("email")} />
                {errors.email && <p className="form-error">{errors.email.message}</p>}
              </label>

              <label>
                <span className="form-label">Hospital, Organization, or Individual</span>
                <input className="form-field" placeholder="Your hospital, company, or 'Individual'" {...register("organization")} />
                {errors.organization && <p className="form-error">{errors.organization.message}</p>}
              </label>

              <label>
                <span className="form-label">How can we help you?</span>
                <select className="form-field h-10 text-xs bg-[#FCFAF6]" {...register("queryType")}>
                  <option value="">Select your inquiry type</option>
                  <option value="Patients & Caregivers">Patient or Family Member: Help Finding a Trial</option>
                  <option value="Investigators & Clinical Sites">Doctor or Researcher: Join Research Network</option>
                  <option value="Sponsors & Industry Partners">Hospital, Pharma Sponsor or CRO: Feasibility Inquiry</option>
                  <option value="General Governance">General Inquiry</option>
                </select>
                {errors.queryType && <p className="form-error">{errors.queryType.message}</p>}
              </label>
            </div>

            <label className="mt-4 block">
              <span className="form-label">Message Details</span>
              <textarea
                className="form-field min-h-32"
                placeholder="Tell us about your diagnosis, city, questions about trials, or partnership ideas..."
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
                I consent to communication regarding this inquiry. Your medical information is confidential and will never be shared without your permission.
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
                    <span>Sending message...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>Send Message</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Right side contact information */}
          <div className="space-y-6">
            <div className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-6 sm:p-8 shadow-subtle">
              <h2 className="text-lg font-bold text-[#242522]">Consortium Secretariat</h2>
              <p className="mt-1 text-xs text-[#6F7068]">General communications & coordination hub</p>

              <div className="mt-6 space-y-4 text-xs text-[#55564F]">
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAEFEA] text-[#52685A]">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-semibold text-[#242522]">National Office</p>
                    <p className="mt-0.5 leading-relaxed">Medical Research District, Mumbai, Maharashtra, India</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAEFEA] text-[#52685A]">
                    <Mail className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-semibold text-[#242522]">Direct Email</p>
                    <a href="mailto:contact@shaktipeethtrials.org" className="mt-0.5 text-[#52685A] hover:underline">
                      contact@shaktipeethtrials.org
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAEFEA] text-[#52685A]">
                    <Phone className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-semibold text-[#242522]">Telephone</p>
                    <a href="tel:+912240001800" className="mt-0.5 text-[#52685A] hover:underline">
                      +91 22 4000 1800
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#DED8CB] bg-[#EEEAE0] p-6 shadow-subtle">
              <div className="flex items-center gap-2 text-xs font-bold text-[#52685A] uppercase tracking-wider mb-2">
                <HeartHandshake className="h-4 w-4" />
                <span>Patient Navigation Service</span>
              </div>
              <p className="text-xs text-[#55564F] leading-relaxed">
                If you are a patient or family member looking for trial matching, you can also register directly through our <a href="/patient-portal" className="text-[#52685A] font-semibold underline">Patient Portal</a> to share your diagnosis and review open studies.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
