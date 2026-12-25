import { zodResolver } from "@hookform/resolvers/zod";
import { HeartHandshake, Loader2, Mail, MapPin, Phone, Send } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { z } from "zod";
import { DataNotice } from "../components/DataNotice";
import { SearchableSelect } from "../components/SearchableSelect";
import { useApp } from "../context/AppContext";
import { emailSchema, nameSchema } from "../utils/validation";

const QUERY_OPTIONS = [
  { label: "Patient or Family Member: Help Finding a Trial", value: "Patients & Caregivers" },
  { label: "Doctor or Researcher: Join Research Network", value: "Investigators & Clinical Sites" },
  { label: "Hospital, Pharma Sponsor or CRO: Feasibility Inquiry", value: "Sponsors & Industry Partners" },
  { label: "General Inquiry", value: "General Governance" },
] as const;

const QUERY_LABELS = QUERY_OPTIONS.map((item) => item.label);
const LABEL_TO_VALUE = Object.fromEntries(QUERY_OPTIONS.map((item) => [item.label, item.value]));
const VALUE_TO_LABEL = Object.fromEntries(QUERY_OPTIONS.map((item) => [item.value, item.label]));

const contactSchema = z.object({
  name: nameSchema("Your name"),
  email: emailSchema,
  organization: z.string().trim().min(2, "Please enter your organization or write 'Individual'."),
  queryType: z.string().min(1, "Please select an inquiry category."),
  message: z.string().trim().min(10, "Please enter a message (at least 10 characters)."),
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
    watch,
    setValue,
    trigger,
    formState: { errors },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    mode: "onTouched",
    defaultValues: { queryType: "", consent: false },
  });

  const selectedQueryValue = watch("queryType");
  const selectedQueryLabel = VALUE_TO_LABEL[selectedQueryValue] || "";

  const onSubmit = async (values: ContactValues) => {
    setLoading(true);
    const saved = await submitContactMessage(values);
    if (saved) {
      reset();
    }
    setLoading(false);
  };

  return (
    <div className="space-y-6 sm:space-y-8 pb-16">
      {/* ── Page Header ── */}
      <section className="pt-6 sm:pt-9 border-b border-[#E2DDD3] pb-7">
        <div className="container-page max-w-4xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">
            We Are Here to Help
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-[#242522] sm:text-4xl">
            Contact Us
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-[#55564F] leading-relaxed max-w-2xl">
            Whether you are a patient seeking trial options, an oncologist exploring research protocols, or an institution interested in joining our network, we welcome your inquiry.
          </p>
        </div>
      </section>

      {/* ── Contact Content ── */}
      <section className="container-page">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Rail: Secretariat Contact Info */}
          <aside className="lg:col-span-5 order-2 lg:order-1 space-y-4">
            <div className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-5 sm:p-6 shadow-sm">
              <h2 className="font-serif text-lg font-medium text-[#242522]">Consortium Secretariat</h2>
              <p className="mt-0.5 text-xs text-[#6F7068]">General communications &amp; coordination hub</p>

              <div className="mt-5 space-y-4 text-xs text-[#55564F]">
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAEFEA] text-[#52685A]">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-semibold text-[#242522]">National Office</p>
                    <p className="mt-0.5 leading-relaxed">Medical Research District, Mumbai, Maharashtra, India</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAEFEA] text-[#52685A]">
                    <Mail className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-semibold text-[#242522]">Direct Email</p>
                    <a href="mailto:contact@shaktipeethtrials.org" className="mt-0.5 inline-block text-[#52685A] hover:underline">
                      contact@shaktipeethtrials.org
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAEFEA] text-[#52685A]">
                    <Phone className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-semibold text-[#242522]">Telephone</p>
                    <a href="tel:+912240001800" className="mt-0.5 inline-block text-[#52685A] hover:underline">
                      +91 22 4000 1800
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#DED8CB] bg-[#EEEAE0] p-5 shadow-xs">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-[#52685A] uppercase tracking-wider mb-1.5">
                <HeartHandshake className="h-4 w-4" aria-hidden="true" />
                <span>Patient Navigation Service</span>
              </div>
              <p className="text-xs text-[#55564F] leading-relaxed">
                If you are a patient or family member looking for trial matching, register directly through our{" "}
                <Link to="/patient-portal" className="text-[#52685A] font-semibold hover:underline">
                  Patient Portal
                </Link>{" "}
                to share your diagnosis and explore open studies.
              </p>
            </div>

            <DataNotice />
          </aside>

          {/* Right Column: Structured Inquiry Form */}
          <div className="lg:col-span-7 order-1 lg:order-2">
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-5 sm:p-8 shadow-sm"
              noValidate
            >
              <div className="pb-4 mb-5 border-b border-[#DED8CB]/60">
                <h2 className="font-serif text-xl font-medium tracking-tight text-[#242522]">
                  Send us a message
                </h2>
                <p className="mt-0.5 text-xs text-[#6F7068]">
                  Our team responds promptly to help guide you or your organization.
                </p>
              </div>

              {/* Section 01: Your Details */}
              <div className="pb-5 border-b border-[#DED8CB]/60">
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#52685A] mb-3.5">
                  01 · Your Details
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#242522] mb-1.5">Your Name</label>
                    <input
                      className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] placeholder:text-[#8C9087] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                      placeholder="e.g. Priya Sharma or Dr. A. Verma"
                      {...register("name")}
                    />
                    {errors.name && <p className="mt-1 text-[11px] text-[#A64B44]">{errors.name.message}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#242522] mb-1.5">Email Address</label>
                    <input
                      className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] placeholder:text-[#8C9087] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                      type="email"
                      placeholder="yourname@example.com"
                      {...register("email")}
                    />
                    {errors.email && <p className="mt-1 text-[11px] text-[#A64B44]">{errors.email.message}</p>}
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#242522] mb-1.5">
                      Hospital, Organization, or Individual
                    </label>
                    <input
                      className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] placeholder:text-[#8C9087] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                      placeholder="Your hospital, company, or 'Individual'"
                      {...register("organization")}
                    />
                    {errors.organization && <p className="mt-1 text-[11px] text-[#A64B44]">{errors.organization.message}</p>}
                  </div>
                </div>
              </div>

              {/* Section 02: Inquiry Details */}
              <div className="pt-5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#52685A] mb-3.5">
                  02 · Inquiry Details
                </p>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-[#242522] mb-1.5">How can we help you?</label>
                    <SearchableSelect
                      options={QUERY_LABELS}
                      value={selectedQueryLabel}
                      onChange={(label) =>
                        setValue("queryType", LABEL_TO_VALUE[label] || "", {
                          shouldValidate: true,
                          shouldDirty: true,
                          shouldTouch: true,
                        })
                      }
                      onBlur={() => void trigger("queryType")}
                      placeholder="Select your inquiry type"
                      searchable={false}
                      ariaLabel="Inquiry Category"
                    />
                    {errors.queryType && <p className="mt-1 text-[11px] text-[#A64B44]">{errors.queryType.message}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#242522] mb-1.5">Message Details</label>
                    <textarea
                      rows={3}
                      className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] placeholder:text-[#8C9087] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all resize-y"
                      placeholder="Tell us about your diagnosis, city, questions about trials, or partnership ideas..."
                      {...register("message")}
                    />
                    {errors.message && <p className="mt-1 text-[11px] text-[#A64B44]">{errors.message.message}</p>}
                  </div>
                </div>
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
                    I consent to communication regarding this inquiry. Your medical information is confidential and will never be shared without your permission.
                  </span>
                </label>
                {errors.consent && <p className="mt-1 pl-6 text-[11px] text-[#A64B44]">{errors.consent.message}</p>}
              </div>

              {/* Submit Bar */}
              <div className="mt-6 pt-5 border-t border-[#DED8CB]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-[11px] text-[#6F7068]">
                  Typical response: <span className="font-medium text-[#242522]">1–2 business days</span>
                </p>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#242522] px-6 py-2.5 text-xs font-medium text-[#FCFAF6] transition-colors hover:bg-[#333530] disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#52685A]/30"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Send Message</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
