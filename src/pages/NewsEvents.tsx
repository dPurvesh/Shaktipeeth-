import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarDays, Send, Loader2, Newspaper, ImageOff } from "lucide-react";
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

export function NewsEvents() {
  const { submitEventRegistration } = useApp();
  const [loading, setLoading] = useState(false);
  const [newsItems, setNewsItems] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);

  useEffect(() => {
    import("../lib/supabaseApi").then(({ fetchNewsItems, fetchConsortiumEvents }) => {
      void fetchNewsItems().then(setNewsItems);
      void fetchConsortiumEvents().then(setEvents);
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
            {newsItems.slice(0, 3).map((item) => (
              <article
                key={item.id}
                className="group relative min-h-[18rem] overflow-hidden rounded-2xl border border-[#DED8CB] bg-[#242522] shadow-subtle"
              >
                {item.imageUrl ? (
                  <div className="absolute inset-0">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  </div>
                ) : (
                  <div className="absolute inset-0 grid place-items-center bg-[#EAEFEA] text-[#52685A]">
                    <ImageOff className="h-8 w-8" aria-hidden="true" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#142A47]/95 via-[#142A47]/45 to-[#142A47]/10" />
                <div className="relative flex h-full min-h-[18rem] flex-col justify-end p-5 text-white">
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="rounded-full border border-white/25 bg-white/15 px-2.5 py-1 font-semibold backdrop-blur-sm">{item.category}</span>
                    <span className="font-medium text-white/80">{item.date}</span>
                  </div>
                  <h2 className="mt-3 text-base font-bold leading-snug">{item.title}</h2>
                  <p className="mt-2 text-xs leading-relaxed text-white/90">{item.tagline}</p>
                  <div className="grid grid-rows-[0fr] opacity-0 transition-all duration-300 group-hover:grid-rows-[1fr] group-hover:opacity-100 group-focus-within:grid-rows-[1fr] group-focus-within:opacity-100">
                    <p className="overflow-hidden pt-0 text-xs leading-relaxed text-white/90 group-hover:pt-3 group-focus-within:pt-3">{item.description}</p>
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
              {events.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#DED8CB] bg-[#FCFAF6] p-6 text-sm text-[#55564F]">New educational sessions will be announced soon.</div>
              ) : events.map((event) => (
                <article
                  key={event.id}
                  className="rounded-xl border border-[#DED8CB] bg-[#FCFAF6] p-4 sm:p-5 shadow-subtle"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAEFEA] text-[#52685A]">
                      <CalendarDays className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8C6A3C]">
                        {new Date(event.event_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </span>
                      <h3 className="mt-0.5 text-xs sm:text-sm font-bold text-[#242522] leading-snug">{event.title}</h3>
                      <p className="mt-1 text-xs text-[#55564F] leading-relaxed">
                        {event.tagline}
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
                    <option key={event.id} value={event.title}>
                      {event.title}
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
