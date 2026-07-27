import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarDays, Send } from "lucide-react";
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
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-navy py-20">
        <div className="absolute inset-0 bg-gradient-to-br from-navy via-[#0e3a5e] to-teal/30" />
        <div className="absolute top-10 right-1/3 w-72 h-72 bg-gold/10 rounded-full blur-[100px]" />
        <div className="container-page relative z-10 max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-widest text-emerald-300">News & Events</p>
          <h1 className="mt-4 text-4xl font-extrabold text-white sm:text-5xl leading-tight">Updates & Workshops</h1>
          <p className="mt-4 text-lg text-slate-300">
            Consortium announcements, trainings, and stakeholder workshops.
          </p>
        </div>
      </section>

      {/* News Grid */}
      <section className="py-20">
        <div className="container-page">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-bold uppercase tracking-widest text-teal">News</p>
            <h2 className="mt-3 text-4xl font-extrabold text-navy">Latest Articles</h2>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {newsItems.map((item) => (
              <article key={item.id} className="group overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm transition-all duration-300 hover:-translate-y-2 hover:shadow-xl">
                <div className="overflow-hidden">
                  <img src={item.image} alt="" className="h-52 w-full object-cover transition-transform duration-500 group-hover:scale-110" loading="lazy" />
                </div>
                <div className="p-6">
                  <div className="flex flex-wrap gap-2 text-sm">
                    <span className="rounded-full bg-teal/10 px-3 py-1 font-semibold text-teal">{item.category}</span>
                    <span className="text-slate-400 font-medium">{item.date}</span>
                  </div>
                  <h2 className="mt-3 text-lg font-bold text-navy leading-snug">{item.title}</h2>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Events & Registration */}
      <section className="py-20 bg-gradient-to-b from-slate-50 to-white">
        <div className="container-page grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-teal">Upcoming events</p>
            <h2 className="mt-3 text-3xl font-extrabold text-navy">Calendar</h2>
            <div className="mt-8 grid gap-4">
              {events.map((event, index) => (
                <article key={event} className="group rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md hover:border-teal/30">
                  <div className="flex gap-4">
                    <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-teal to-emerald-500 text-white shadow-md shadow-teal/20">
                      <CalendarDays className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-widest text-gold">{index === 0 ? "28 Jun 2026" : index === 1 ? "12 Jul 2026" : "03 Aug 2026"}</p>
                      <h3 className="mt-1 text-base font-bold text-navy leading-snug">{event}</h3>
                      <p className="mt-1 text-sm text-slate-500">Online & hybrid participation available.</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
          <form onSubmit={handleSubmit(onSubmit)} className="rounded-2xl border border-slate-100 bg-white p-7 shadow-sm" noValidate>
            <h2 className="text-2xl font-extrabold text-navy">Register for an Event</h2>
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
            <button type="submit" disabled={loading} className="focus-ring mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-teal to-emerald-500 px-6 py-3.5 font-bold text-white shadow-md shadow-teal/20 transition-all hover:shadow-lg hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-70">
              <Send className="h-4 w-4" aria-hidden="true" />
              {loading ? "Registering..." : "Register"}
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
