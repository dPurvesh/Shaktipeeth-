import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarDays, Send } from "lucide-react";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { SectionHeader } from "../components/SectionHeader";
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
        // Fallback to empty array and filter to published items only if you want, but for demo we can show them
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
    <>
      <section className="bg-mist py-16 contrast-surface">
        <div className="container-page">
          <SectionHeader
            eyebrow="News & events"
            title="Updates, workshops, and learning programs"
            description="Follow consortium announcements, upcoming trainings, patient education sessions, and stakeholder workshops."
          />
        </div>
      </section>

      <section className="py-16">
        <div className="container-page">
          <SectionHeader eyebrow="News" title="Latest articles" />
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {newsItems.map((item) => (
              <article key={item.id} className="contrast-panel overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm">
                <img src={item.image} alt="" className="h-52 w-full object-cover" loading="lazy" />
                <div className="p-5">
                  <div className="flex flex-wrap gap-2 text-sm font-bold">
                    <span className="rounded-full bg-teal/10 px-3 py-1 text-teal">{item.category}</span>
                    <span className="text-slate-500">{item.date}</span>
                  </div>
                  <h2 className="mt-4 text-xl font-bold text-navy">{item.title}</h2>
                  <p className="mt-3 text-slate-700">{item.summary}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-mist py-16 contrast-surface">
        <div className="container-page grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <SectionHeader eyebrow="Upcoming events" title="Calendar and registration" />
            <div className="mt-6 grid gap-4">
              {events.map((event, index) => (
                <article key={event} className="contrast-panel rounded-md border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex gap-3">
                    <CalendarDays className="mt-1 h-6 w-6 shrink-0 text-teal" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-bold uppercase tracking-wide text-gold">{index === 0 ? "28 Jun 2026" : index === 1 ? "12 Jul 2026" : "03 Aug 2026"}</p>
                      <h3 className="text-lg font-bold text-navy">{event}</h3>
                      <p className="mt-1 text-slate-700">Online and hybrid participation options for registered attendees.</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
          <form onSubmit={handleSubmit(onSubmit)} className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm" noValidate>
            <h2 className="text-2xl font-bold text-navy">Webinar / workshop registration</h2>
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
                <span className="form-label">Event</span>
                <select className="form-field" {...register("event")}>
                  <option value="">Select event</option>
                  {events.map((event) => (
                    <option key={event}>{event}</option>
                  ))}
                </select>
                {errors.event && <p className="form-error">{errors.event.message}</p>}
              </label>
            </div>
            <label className="mt-5 flex gap-3 text-sm font-medium text-slate-700">
              <input type="checkbox" className="mt-1 h-5 w-5 rounded border-slate-300 text-teal focus:ring-teal" {...register("consent")} />
              <span>I consent to receive event communication from Shaktipeeth.</span>
            </label>
            {errors.consent && <p className="form-error">{errors.consent.message}</p>}
            <button type="submit" disabled={loading} className="focus-ring mt-6 inline-flex items-center gap-2 rounded-md bg-teal px-5 py-3 font-bold text-white hover:bg-navy disabled:cursor-wait disabled:opacity-70">
              <Send className="h-4 w-4" aria-hidden="true" />
              {loading ? "Registering..." : "Register"}
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
