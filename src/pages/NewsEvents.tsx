import { zodResolver } from "@hookform/resolvers/zod";
import {
  CalendarDays,
  CheckCircle2,
  ImageOff,
  Loader2,
  Lock,
  MapPin,
  Newspaper,
  Send,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { z } from "zod";
import {
  formatAudienceLabel,
  formatWorkshopDateTime,
  isWorkshopPast,
  type WorkshopMemberRole,
} from "../constants/workshops";
import { useApp } from "../context/AppContext";
import {
  fetchCurrentMemberRole,
  fetchMyRegisteredEventIds,
  fetchNewsItems,
  fetchPublicWorkshops,
  registerForWorkshop,
  type WorkshopRecord,
} from "../lib/supabaseApi";

const registrationSchema = z.object({
  name: z.string().min(2, "Please enter your full name."),
  organization: z.string().optional(),
  eventId: z.string().min(1, "Please select an upcoming workshop."),
  consent: z.boolean().refine(Boolean, "Consent is required for registration."),
});

type RegistrationValues = z.infer<typeof registrationSchema>;

export function NewsEvents() {
  const { user, showToast } = useApp();
  const [loading, setLoading] = useState(false);
  const [newsItems, setNewsItems] = useState<any[]>([]);
  const [workshops, setWorkshops] = useState<WorkshopRecord[]>([]);
  const [memberRole, setMemberRole] = useState<WorkshopMemberRole | null>(null);
  const [registeredIds, setRegisteredIds] = useState<string[]>([]);

  const loadData = useCallback(async () => {
    const [news, ws, role, myIds] = await Promise.all([
      fetchNewsItems().catch(() => []),
      fetchPublicWorkshops().catch(() => []),
      fetchCurrentMemberRole().catch(() => null),
      fetchMyRegisteredEventIds().catch(() => []),
    ]);
    setNewsItems(news);
    setWorkshops(ws);
    setMemberRole(role);
    setRegisteredIds(myIds);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData, user?.email]);

  const upcomingWorkshops = useMemo(
    () =>
      workshops.filter(
        (w) => w.status === "published" && !isWorkshopPast(w.event_date, w.duration_minutes),
      ),
    [workshops],
  );

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<RegistrationValues>({
    resolver: zodResolver(registrationSchema),
    defaultValues: {
      name: user?.name || "",
      organization: "",
      eventId: "",
      consent: false,
    },
  });

  useEffect(() => {
    if (user?.name) {
      setValue("name", user.name);
    }
  }, [user?.name, setValue]);

  const selectedEventId = watch("eventId");
  const selectedWorkshop = upcomingWorkshops.find((w) => w.id === selectedEventId) ?? null;
  const isAlreadyRegistered = selectedWorkshop ? registeredIds.includes(selectedWorkshop.id) : false;
  const isSelectedFull =
    selectedWorkshop &&
    selectedWorkshop.max_participants !== null &&
    (selectedWorkshop.registered_count ?? 0) >= selectedWorkshop.max_participants;
  const isEligibleRole =
    selectedWorkshop && memberRole ? selectedWorkshop.allowed_roles.includes(memberRole) : false;

  const onSubmit = async (values: RegistrationValues) => {
    if (!user) {
      showToast("Please sign in as a Doctor, Patient, or Patient Advocate to register.", "info");
      return;
    }
    const orgValue = memberRole === "Patient" ? "" : (values.organization || "").trim();
    if (memberRole !== "Patient" && orgValue.length < 2) {
      showToast(
        memberRole === "Doctor"
          ? "Please enter your hospital or institution."
          : "Please enter your organization or affiliation.",
        "error",
      );
      return;
    }
    setLoading(true);
    try {
      await registerForWorkshop({
        eventId: values.eventId,
        name: values.name,
        organization: orgValue,
        consent: values.consent,
      });
      showToast("Registration confirmed! A confirmation notification has been added to your portal.", "success");
      reset({ name: user.name || "", organization: "", eventId: values.eventId, consent: false });
      await loadData();
    } catch (err: any) {
      showToast(err?.message || "Could not complete registration.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-16 pb-20 sm:space-y-20">
      {/* ── Page Header ── */}
      <section className="border-b border-[#D7E3EC] pb-10 pt-8 sm:pt-14">
        <div className="container-page max-w-4xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#008F8A]">
            Announcements &amp; Scientific Sessions
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#0B2E59] sm:text-4xl">
            News, Updates &amp; Workshops
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#42576A] sm:text-base">
            Consortium progress reports, regulatory briefings, hospital-led clinical trial readiness workshops, and patient education sessions.
          </p>
        </div>
      </section>

      {/* ── News Grid ── */}
      <section className="container-page">
        <div className="mb-8 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#008F8A]">Consortium Press</p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#0B2E59]">
            Latest Briefings &amp; Releases
          </h2>
        </div>

        {newsItems.length === 0 ? (
          <div className="mx-auto mb-10 max-w-xl rounded-2xl border border-dashed border-[#D7E3EC] bg-white p-10 text-center shadow-subtle">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#E4F8F6] text-[#008F8A]">
              <Newspaper className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="text-base font-bold text-[#0B2E59]">New updates are coming soon</h3>
            <p className="mt-2 text-xs leading-relaxed text-[#42576A] sm:text-sm">
              We are currently curating upcoming research briefings, trial milestone reports, and investigator announcements. Check back shortly, or explore our upcoming workshops below.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
            {newsItems.slice(0, 3).map((item) => (
              <article
                key={item.id}
                className="group relative min-h-[18rem] overflow-hidden rounded-2xl border border-[#D7E3EC] bg-[#0B2E59] shadow-subtle"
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
                  <div className="absolute inset-0 grid place-items-center bg-[#E4F8F6] text-[#008F8A]">
                    <ImageOff className="h-8 w-8" aria-hidden="true" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#142A47]/95 via-[#142A47]/45 to-[#142A47]/10" />
                <div className="relative flex h-full min-h-[18rem] flex-col justify-end p-5 text-white">
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="rounded-full border border-white/25 bg-white/15 px-2.5 py-1 font-semibold backdrop-blur-sm">
                      {item.category}
                    </span>
                    <span className="font-medium text-white/80">{item.date}</span>
                  </div>
                  <h2 className="mt-3 text-base font-bold leading-snug">{item.title}</h2>
                  <p className="mt-2 text-xs leading-relaxed text-white/90">{item.tagline}</p>
                  <div className="grid grid-rows-[0fr] opacity-0 transition-all duration-300 group-hover:grid-rows-[1fr] group-hover:opacity-100 group-focus-within:grid-rows-[1fr] group-focus-within:opacity-100">
                    <p className="overflow-hidden pt-0 text-xs leading-relaxed text-white/90 group-hover:pt-3 group-focus-within:pt-3">
                      {item.description}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* ── Workshops Calendar & Registration ── */}
      <section className="container-page" id="workshops">
        <div className="grid items-start gap-10 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#008F8A]">Schedule</p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#0B2E59]">Upcoming Workshops</h2>
            <p className="mt-1 text-xs text-[#5B7083]">
              Approved educational sessions hosted by consortium hospitals. Click any session to select it for registration.
            </p>

            <div className="mt-6 space-y-4">
              {upcomingWorkshops.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#D7E3EC] bg-white p-8 text-center text-sm text-[#42576A]">
                  New educational sessions will be announced soon.
                </div>
              ) : (
                upcomingWorkshops.map((ev) => {
                  const isSelected = selectedEventId === ev.id;
                  const registered = registeredIds.includes(ev.id);
                  const count = ev.registered_count ?? 0;
                  const seatsLeft =
                    ev.max_participants !== null ? Math.max(0, ev.max_participants - count) : null;
                  const isFull = seatsLeft !== null && seatsLeft === 0;
                  return (
                    <button
                      type="button"
                      key={ev.id}
                      onClick={() => setValue("eventId", ev.id, { shouldValidate: true })}
                      className={`focus-ring w-full rounded-2xl border bg-white p-5 text-left transition-all ${
                        isSelected
                          ? "border-[#00A7A0] shadow-card ring-2 ring-[#00A7A0]/20"
                          : "border-[#D7E3EC] shadow-subtle hover:border-[#8ED8D2]"
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E4F8F6] text-[#008F8A]">
                          <CalendarDays className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#A86408]">
                              {formatWorkshopDateTime(ev.event_date)} · {ev.duration_minutes} mins
                            </span>
                            <span className="rounded-full bg-[#E4F8F6] px-2 py-0.5 text-[10px] font-bold text-[#006B6E]">
                              {formatAudienceLabel(ev.allowed_roles)}
                            </span>
                            <span className="rounded-full bg-[#EEF4F8] px-2 py-0.5 text-[10px] font-semibold text-[#0B2E59]">
                              {ev.mode}
                            </span>
                            {registered && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                Registered
                              </span>
                            )}
                          </div>

                          <h3 className="mt-1.5 text-sm font-bold leading-snug text-[#0B2E59] sm:text-base">
                            {ev.title}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-[#42576A]">{ev.tagline}</p>

                          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#5B7083]">
                            {ev.hospital_name && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3 w-3 text-[#008F8A]" aria-hidden="true" />
                                {ev.hospital_name}
                                {ev.venue ? ` · ${ev.venue}` : ""}
                              </span>
                            )}
                            {ev.host_speaker && (
                              <span className="inline-flex items-center gap-1">
                                <Users className="h-3 w-3 text-[#008F8A]" aria-hidden="true" />
                                {ev.host_speaker}
                              </span>
                            )}
                            <span className={`font-semibold ${isFull ? "text-red-700" : "text-[#0B2E59]"}`}>
                              {seatsLeft !== null
                                ? isFull
                                  ? "Session full"
                                  : `${seatsLeft} of ${ev.max_participants} seats left`
                                : `${count} registered`}
                            </span>
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="rounded-2xl border border-[#D7E3EC] bg-white p-6 shadow-subtle sm:p-8"
            noValidate
          >
            <h2 className="text-xl font-bold text-[#0B2E59]">Register for a Workshop</h2>
            <p className="mt-1 text-xs text-[#5B7083]">
              Open to verified Doctors, registered Patients, and verified Patient Advocates based on each session's target audience.
            </p>

            {!user ? (
              <div className="mt-6 rounded-xl border border-[#D7E3EC] bg-[#F5F9FC] p-5">
                <div className="flex items-start gap-3">
                  <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#008F8A]" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-bold text-[#0B2E59]">Sign in to reserve your seat</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#42576A]">
                      Workshop registration requires a verified member account so we can confirm eligibility and send session updates to your portal.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2.5">
                      <Link
                        to="/patient-portal"
                        className="focus-ring rounded-xl bg-[#0B2E59] px-4 py-2 text-xs font-bold text-white hover:bg-[#173B5D]"
                      >
                        Patient Portal
                      </Link>
                      <Link
                        to="/stakeholder-portal"
                        className="focus-ring rounded-xl border border-[#D7E3EC] bg-white px-4 py-2 text-xs font-bold text-[#0B2E59] hover:bg-[#EEF4F8]"
                      >
                        Doctor / Advocate Login
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ) : !memberRole ? (
              <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-5 text-xs leading-relaxed text-amber-900">
                <p className="font-bold">Eligible members only</p>
                <p className="mt-1">
                  Workshops are currently open to <strong>verified Doctors</strong>, <strong>registered Patients</strong>, and <strong>verified Patient Advocates</strong>. Your current account ({user.role}) does not have member registration access.
                </p>
              </div>
            ) : (
              <div className="mt-6 space-y-4">
                <div className="rounded-xl border border-[#BDE9E4] bg-[#E4F8F6]/60 px-4 py-2.5 text-xs text-[#006B6E]">
                  Signing up as <strong>{memberRole}</strong> ({user.email})
                </div>

                <label className="block">
                  <span className="form-label">Select Workshop</span>
                  <select className="form-field h-11 bg-white text-xs" {...register("eventId")}>
                    <option value="">Choose an upcoming workshop</option>
                    {upcomingWorkshops.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.title} — {formatAudienceLabel(ev.allowed_roles)}
                      </option>
                    ))}
                  </select>
                  {errors.eventId && <p className="form-error">{errors.eventId.message}</p>}
                </label>

                {selectedWorkshop && isAlreadyRegistered && (
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    You are already registered for this workshop. Dial-in details will be shared before the session.
                  </div>
                )}

                {selectedWorkshop && !isAlreadyRegistered && !isEligibleRole && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                    This session is restricted to <strong>{formatAudienceLabel(selectedWorkshop.allowed_roles)}</strong>.
                  </div>
                )}

                {selectedWorkshop && !isAlreadyRegistered && isEligibleRole && isSelectedFull && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">
                    This workshop has reached its maximum seat limit.
                  </div>
                )}

                <label className="block">
                  <span className="form-label">Full Name</span>
                  <input className="form-field h-11" placeholder="Dr. / Full Name" {...register("name")} />
                  {errors.name && <p className="form-error">{errors.name.message}</p>}
                </label>

                {memberRole !== "Patient" && (
                  <label className="block">
                    <span className="form-label">
                      {memberRole === "Doctor" ? "Hospital / Institution" : "Organization / Affiliation"}
                    </span>
                    <input
                      className="form-field h-11"
                      placeholder={
                        memberRole === "Doctor"
                          ? "e.g. Tata Memorial Centre"
                          : "Organization name or 'Independent'"
                      }
                      {...register("organization")}
                    />
                    {errors.organization && <p className="form-error">{errors.organization.message}</p>}
                  </label>
                )}

                <label className="flex items-start gap-2.5 text-xs text-[#42576A]">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 rounded border-[#D7E3EC] text-[#00A7A0] focus:ring-[#00A7A0]/20"
                    {...register("consent")}
                  />
                  <span className="leading-relaxed">
                    I agree to receive event access links, reminders, and session study materials. My contact details remain private with Admin unless approved for sharing with the host.
                  </span>
                </label>
                {errors.consent && <p className="form-error">{errors.consent.message}</p>}

                <button
                  type="submit"
                  disabled={
                    loading ||
                    (Boolean(selectedWorkshop) && (isAlreadyRegistered || !isEligibleRole || Boolean(isSelectedFull)))
                  }
                  className="focus-ring inline-flex items-center gap-2 rounded-xl bg-[#0B2E59] px-6 py-3 text-xs font-semibold tracking-wide text-white shadow-subtle transition-all hover:bg-[#173B5D] disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Confirming seat...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" aria-hidden="true" />
                      <span>Confirm Workshop Registration</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </form>
        </div>
      </section>
    </div>
  );
}
