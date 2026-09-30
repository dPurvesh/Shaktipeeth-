import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarDays, Send, Loader2, Newspaper } from "lucide-react";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useApp } from "../context/AppContext";

const webinarSchema = z.object({
  name: z.string().min(2, "Please enter your name."),
  email: z.string().email("Please enter a valid email."),
  organization: z.string().min(2, "Please enter your organization."),
  event: z.string().min(1, "Please select an event."),
  consent: z.boolean().refine(Boolean, "Consent is required for registration."),
});

type WebinarValues = z.infer<typeof webinarSchema>;

const events = [
  "Rare cancer and rare disease trial design workshop",
  "Patient awareness webinar: understanding clinical trials",
  "Clinical trial site readiness bootcamp",
];

export function NewsEvents() {
  const { submitEventRegistration } = useApp();
  const [loading, setLoading] = useState(false);
  const [newsItems, setNewsItems] = useState<any[]>([]);

  useEffect(() => {
    import("../lib/supabaseApi").then(({ fetchNewsItems }) => {
      fetchNewsItems().then((items) => {
        setNewsItems(items);
      });
    });
  }, []);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<WebinarValues>({
    resolver: zodResolver(webinarSchema),
    defaultValues: { event: "", consent: false },
  });

  const onSubmit = async (values: WebinarValues) => {
    setLoading(true);
    const saved = await submitEventRegistration(values);
    if (saved) {
      reset();
    }
    setLoading(false);
  };

  return (
    <div className="space-y-16 sm:space-y-20 pb-20">
      {/* ── Page Header ── */}
      <section className="pt-8 sm:pt-14 border-b border-[#E2DDD3] pb-10">
        <div className="container-page max-w-4xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">
            Announcements & Scientific Sessions
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#242522] sm:text-4xl">
            News, Updates & Events
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#55564F] leading-relaxed max-w-2xl">
            Consortium progress reports, regulatory briefings, clinical trial readiness workshops, and patient education webinars.
          </p>
        </div>
      </section>

      {/* ── News Grid ── */}
      <section className="container-page">
        <div className="max-w-2xl mb-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">Consortium Press</p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#242522]">
            Latest Briefings & Releases
          </h2>
        </div>

        {newsItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DED8CB] bg-[#FCFAF6] p-10 text-center max-w-xl mx-auto shadow-subtle mb-10">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EAEFEA] text-[#52685A] mx-auto mb-4">
              <Newspaper className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="text-base font-bold text-[#242522]">New updates are coming soon</h3>
            <p className="mt-2 text-xs sm:text-sm text-[#55564F] leading-relaxed">
              We are currently curating upcoming research briefings, trial milestone reports, and investigator announcements. Check back shortly, or register below for our upcoming educational webinars.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
            {newsItems.map((item) => (
              <article
                key={item.id}
                className="card-warm-hover overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="overflow-hidden border-b border-[#EEEAE0]">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="h-44 w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-5">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="rounded-full border border-[#C8D6CC] bg-[#EAEFEA] px-2.5 py-0.5 font-semibold text-[#3B4F42]">
                        {item.category}
                      </span>
                      <span className="text-[#8C9087] font-medium">{item.date}</span>
                    </div>
                    <h2 className="mt-2.5 text-sm font-bold text-[#242522] leading-snug">
                      {item.title}
                    </h2>
                    {item.summary && (
                      <p className="mt-2 text-xs text-[#55564F] leading-relaxed line-clamp-3">
                        {item.summary}
                      </p>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* ── Events Calendar & Registration ── */}
      <section className="container-page">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">Schedule</p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#242522]">Upcoming Workshops</h2>
            
            <div className="mt-6 space-y-3.5">
              {events.map((event, index) => (
                <article
                  key={event}
                  className="rounded-xl border border-[#DED8CB] bg-[#FCFAF6] p-4 sm:p-5 shadow-subtle"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAEFEA] text-[#52685A]">
                      <CalendarDays className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8C6A3C]">
                        {index === 0 ? "Upcoming Workshop" : index === 1 ? "Upcoming Webinar" : "Upcoming Bootcamp"}
                      </span>
                      <h3 className="mt-0.5 text-xs sm:text-sm font-bold text-[#242522] leading-snug">{event}</h3>
                      <p className="mt-1 text-xs text-[#55564F] leading-relaxed">
                        Online clinical research session with interactive Q&A and practical guidance.
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-6 sm:p-8 lg:p-10 shadow-subtle"
            noValidate
          >
            <h2 className="text-xl font-bold text-[#242522]">Register for an Educational Session</h2>
            <p className="mt-1 text-xs text-[#6F7068]">Free participation for healthcare professionals, patients, and researchers.</p>

            <div className="mt-6 space-y-4">
              <label className="block">
                <span className="form-label">Full Name</span>
                <input className="form-field" placeholder="Dr. / Full Name" {...register("name")} />
                {errors.name && <p className="form-error">{errors.name.message}</p>}
              </label>

              <label className="block">
                <span className="form-label">Email Address</span>
                <input className="form-field" type="email" placeholder="name@domain.com" {...register("email")} />
                {errors.email && <p className="form-error">{errors.email.message}</p>}
              </label>

              <label className="block">
                <span className="form-label">Organization, Hospital or Affiliation</span>
                <input className="form-field" placeholder="Institution or write 'Independent'" {...register("organization")} />
                {errors.organization && <p className="form-error">{errors.organization.message}</p>}
              </label>

              <label className="block">
                <span className="form-label">Select Session</span>
                <select className="form-field h-10 text-xs bg-[#FCFAF6]" {...register("event")}>
                  <option value="">Choose an upcoming event</option>
                  {events.map((event) => (
                    <option key={event} value={event}>
                      {event}
                    </option>
                  ))}
                </select>
                {errors.event && <p className="form-error">{errors.event.message}</p>}
              </label>

              <label className="flex items-start gap-2.5 text-xs text-[#55564F]">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded border-[#DED8CB] text-[#52685A] focus:ring-[#52685A]/20"
                  {...register("consent")}
                />
                <span className="leading-relaxed">
                  I agree to receive event access links, dial-in credentials, and session study materials.
                </span>
              </label>
              {errors.consent && <p className="form-error">{errors.consent.message}</p>}

              <button
                type="submit"
                disabled={loading}
                className="focus-ring inline-flex items-center gap-2 rounded-xl bg-[#242522] px-6 py-3.5 text-xs font-semibold tracking-wide text-[#FCFAF6] shadow-subtle transition-all duration-150 hover:bg-[#343632] disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Processing registration...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>Confirm Session Registration</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
