import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarDays, ImageOff, Loader2, Newspaper, Send } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { SearchableSelect } from "../components/SearchableSelect";
import { useApp } from "../context/AppContext";
import { emailSchema, nameSchema } from "../utils/validation";

const webinarSchema = z.object({
  name: nameSchema("Full name"),
  email: emailSchema,
  organization: z.string().trim().min(2, "Please enter your organization."),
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
    watch,
    setValue,
    trigger,
    formState: { errors },
  } = useForm<WebinarValues>({
    resolver: zodResolver(webinarSchema),
    mode: "onTouched",
    defaultValues: { event: "", consent: false },
  });

  const selectedEvent = watch("event");
  const eventTitles = events.map((event) => event.title);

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
            className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-5 sm:p-8 shadow-sm"
            noValidate
          >
            <div className="pb-4 mb-5 border-b border-[#DED8CB]/60">
              <h2 className="font-serif text-xl font-medium tracking-tight text-[#242522]">
                Register for an Educational Session
              </h2>
              <p className="mt-0.5 text-xs text-[#6F7068]">
                Free participation for healthcare professionals, patients, and researchers.
              </p>
            </div>

            {/* Section 01: Participant Details */}
            <div className="pb-5 border-b border-[#DED8CB]/60">
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#52685A] mb-3.5">
                01 · Participant Details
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
                  <label className="block text-xs font-medium text-[#242522] mb-1.5">Email Address</label>
                  <input
                    className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] placeholder:text-[#8C9087] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                    type="email"
                    placeholder="name@domain.com"
                    {...register("email")}
                  />
                  {errors.email && <p className="mt-1 text-[11px] text-[#A64B44]">{errors.email.message}</p>}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#242522] mb-1.5">
                    Organization, Hospital or Affiliation
                  </label>
                  <input
                    className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] placeholder:text-[#8C9087] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                    placeholder="Institution or write 'Independent'"
                    {...register("organization")}
                  />
                  {errors.organization && <p className="mt-1 text-[11px] text-[#A64B44]">{errors.organization.message}</p>}
                </div>
              </div>
            </div>

            {/* Section 02: Session Selection */}
            <div className="pt-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#52685A] mb-3">
                02 · Session Selection
              </p>
              <div>
                <label className="block text-xs font-medium text-[#242522] mb-1.5">Select Session</label>
                <SearchableSelect
                  options={eventTitles}
                  value={selectedEvent || ""}
                  onChange={(val) =>
                    setValue("event", val, {
                      shouldValidate: true,
                      shouldDirty: true,
                      shouldTouch: true,
                    })
                  }
                  onBlur={() => void trigger("event")}
                  placeholder={eventTitles.length === 0 ? "No upcoming sessions available" : "Choose an upcoming event"}
                  searchable={eventTitles.length > 6}
                  ariaLabel="Select Educational Session"
                />
                {errors.event && <p className="mt-1 text-[11px] text-[#A64B44]">{errors.event.message}</p>}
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
                  I agree to receive event access links, dial-in credentials, and session study materials.
                </span>
              </label>
              {errors.consent && <p className="mt-1 pl-6 text-[11px] text-[#A64B44]">{errors.consent.message}</p>}
            </div>

            {/* Submit Bar */}
            <div className="mt-6 pt-5 border-t border-[#DED8CB]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-[11px] text-[#6F7068]">
                Access links are emailed prior to the session
              </p>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#242522] px-6 py-2.5 text-xs font-medium text-[#FCFAF6] transition-colors hover:bg-[#333530] disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#52685A]/30"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Confirm Registration</span>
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
