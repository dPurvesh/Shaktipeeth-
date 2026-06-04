import { zodResolver } from "@hookform/resolvers/zod";
import { BadgeCheck, Building2, ClipboardCheck, FilePlus2, LineChart, LogIn, Network, Send, UsersRound } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { DataNotice } from "../components/DataNotice";
import { SectionHeader } from "../components/SectionHeader";
import { useApp } from "../context/AppContext";
import { fetchStakeholderKpiCounts } from "../lib/supabaseApi";

const stakeholderLoginSchema = z.object({
  email: z.string().email("Please enter a valid email."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

const proposalSchema = z.object({
  organization: z.string().min(2, "Please enter your organization."),
  contactName: z.string().min(2, "Please enter the contact person's name."),
  email: z.string().email("Please enter a valid email."),
  stakeholderType: z.string().min(1, "Please select a stakeholder type."),
  trialTitle: z.string().min(5, "Please enter a trial title."),
  therapeuticArea: z.string().min(2, "Please enter a therapeutic area."),
  city: z.string().min(2, "Please enter a city."),
  recruitmentGoal: z.coerce.number().min(1, "Please enter a recruitment goal."),
  message: z.string().min(10, "Please add a short proposal note."),
  consent: z.boolean().refine(Boolean, "Consent is required to submit a proposal."),
});

const verificationSchema = z.object({
  roleType: z.enum(["Doctor / Investigator", "Hospital", "Pharmaceutical Company", "CRO"]),
  fullName: z.string().min(2, "Please enter the authorized contact name."),
  organization: z.string().min(2, "Please enter the organization name."),
  email: z.string().email("Please enter a valid email."),
  password: z.string().min(8, "Password must be at least 8 characters."),
  confirmPassword: z.string().min(8, "Please confirm the password."),
  phone: z.string().min(10, "Please enter a valid phone number."),
  city: z.string().min(2, "Please enter the city."),
  state: z.string().min(2, "Please enter the state."),
  specialization: z.string().min(2, "Please enter specialization or therapeutic area."),
  verificationId: z.string().min(4, "Please enter the required verification ID."),
  documentReference: z.string().min(3, "Please add document link, file reference, or upload ID."),
  message: z.string().min(10, "Please add a short note for the admin team."),
  consent: z.boolean().refine(Boolean, "Consent is required for verification review."),
}).refine((values) => values.password === values.confirmPassword, {
  message: "Passwords do not match.",
  path: ["confirmPassword"],
});

type StakeholderLoginValues = z.infer<typeof stakeholderLoginSchema>;
type ProposalValues = z.infer<typeof proposalSchema>;
type VerificationValues = z.infer<typeof verificationSchema>;

export function StakeholderPortal() {
  const { user, login, logout, submitStakeholderTrialProposal, submitStakeholderVerification } = useApp();
  const [kpis, setKpis] = useState<{ label: string; value: number; icon: any }[]>([]);
  const [loginLoading, setLoginLoading] = useState(false);
  const [proposalLoading, setProposalLoading] = useState(false);
  const [verificationLoading, setVerificationLoading] = useState(false);
  const [activeSection, setActiveSection] = useState<"login" | "verify" | "proposal" | "workspace">("login");
  const proposalUnlocked = user?.role === "Investigator";

  const loginForm = useForm<StakeholderLoginValues>({
    resolver: zodResolver(stakeholderLoginSchema),
  });
  const proposalForm = useForm<ProposalValues>({
    resolver: zodResolver(proposalSchema),
    defaultValues: {
      stakeholderType: "",
      consent: false,
    },
  });
  const verificationForm = useForm<VerificationValues>({
    resolver: zodResolver(verificationSchema),
    defaultValues: {
      roleType: "Doctor / Investigator",
      consent: false,
    },
  });
  const selectedRole = verificationForm.watch("roleType");
  const verificationLabel =
    selectedRole === "Doctor / Investigator"
      ? "NMR Number"
      : selectedRole === "Hospital"
        ? "Hospital Registration Number / Hospital ID"
        : selectedRole === "Pharmaceutical Company"
          ? "Manufacturing License Number"
          : "CRO Registration Number / Clinical Trial Registration ID";

  const sectionCards = useMemo(
    () => [
      {
        id: "login" as const,
        title: "Login",
        icon: LogIn,
        summary: "Approved stakeholders sign in here with the password created during verification.",
      },
      {
        id: "verify" as const,
        title: "Get Verified",
        icon: BadgeCheck,
        summary: "Submit your credentials, institutional details, and login password for admin review.",
      },
      {
        id: "proposal" as const,
        title: "Trial Proposal",
        icon: FilePlus2,
        summary: proposalUnlocked ? "Verified stakeholders can propose studies, sites, and recruitment goals after approval." : "Unlocked after stakeholder approval.",
      },
      {
        id: "workspace" as const,
        title: "Workspace",
        icon: ClipboardCheck,
        summary: "Your active stakeholder console with access summary and next actions.",
      },
    ],
    [proposalUnlocked],
  );

  useEffect(() => {
    if (user?.role === "Investigator") {
      setActiveSection((section) => (section === "login" || section === "verify" ? "workspace" : section));
      return;
    }

    setActiveSection((section) => (section === "workspace" || section === "proposal" ? "login" : section));
  }, [user?.role]);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const counts = await fetchStakeholderKpiCounts();
        if (!active) return;
        setKpis([
          { label: "Active site feasibilities", value: counts.activeSiteFeasibilities, icon: ClipboardCheck },
          { label: "Recruitment pipelines", value: counts.recruitmentPipelines, icon: LineChart },
          { label: "Consortium partners", value: counts.consortiumPartners, icon: Network },
          { label: "Pending reviews", value: counts.pendingReviews, icon: UsersRound },
        ]);
      } catch (e) {
        console.error("Failed to load KPI counts", e);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const onLogin = async (values: StakeholderLoginValues) => {
    setLoginLoading(true);
    await login(values.email, values.password, "Investigator");
    setLoginLoading(false);
  };

  const onProposal = async (values: ProposalValues) => {
    setProposalLoading(true);
    const saved = await submitStakeholderTrialProposal(values);
    if (saved) {
      proposalForm.reset({
        organization: "",
        contactName: "",
        email: "",
        stakeholderType: "",
        trialTitle: "",
        therapeuticArea: "",
        city: "",
        recruitmentGoal: undefined,
        message: "",
        consent: false,
      });
    }
    setProposalLoading(false);
  };

  const onVerification = async (values: VerificationValues) => {
    setVerificationLoading(true);
    const saved = await submitStakeholderVerification(values);
    if (saved) {
      verificationForm.reset({
        roleType: "Doctor / Investigator",
        fullName: "",
        organization: "",
        email: "",
        password: "",
        confirmPassword: "",
        phone: "",
        city: "",
        state: "",
        specialization: "",
        verificationId: "",
        documentReference: "",
        message: "",
        consent: false,
      });
    }
    setVerificationLoading(false);
  };

  return (
    <>
      <section className="bg-mist py-16 contrast-surface">
        <div className="container-page grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <SectionHeader
            eyebrow="Stakeholder portal"
            title="Trial collaboration workspace for hospitals, investigators, sponsors, and CROs"
            description="Submit trial proposals, review recruitment readiness, track operational progress, and coordinate stakeholder responsibilities through a single consortium-facing portal."
          />
          <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
            <div className="grid gap-4 sm:grid-cols-2">
              {(kpis.length
                ? kpis
                : [
                    { label: "Active site feasibilities", value: 31, icon: ClipboardCheck },
                    { label: "Recruitment pipelines", value: 18, icon: LineChart },
                    { label: "Consortium partners", value: 64, icon: Network },
                    { label: "Pending reviews", value: 9, icon: UsersRound },
                  ]
              ).map(({ label, value, icon: Icon }) => (
                <div key={label} className="rounded-md bg-mist p-4">
                  <Icon className="h-6 w-6 text-teal" aria-hidden="true" />
                  <p className="mt-3 text-3xl font-bold text-navy">{value}</p>
                  <p className="font-semibold text-slate-700">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="container-page grid gap-8 xl:grid-cols-[0.78fr_1.22fr]">
          <aside className="space-y-6 xl:sticky xl:top-24 xl:self-start">
            <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <Network className="h-6 w-6 text-teal" aria-hidden="true" />
                <h2 className="text-2xl font-bold text-navy">Stakeholder Operating Model</h2>
              </div>
              <p className="mt-3 text-slate-700">
                This portal is organized as a workflow, not a long form. Use the left rail to move through account access,
                verification, and trial proposal operations.
              </p>
              <div className="mt-5 grid gap-3">
                {sectionCards.map(({ id, title, icon: Icon, summary }) => {
                  const locked = id === "proposal" && !proposalUnlocked;
                  const selected = activeSection === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        if (locked) {
                          setActiveSection("verify");
                          return;
                        }

                        setActiveSection(id);
                      }}
                      disabled={locked}
                      className={`focus-ring rounded-md border p-4 text-left transition ${
                        locked
                          ? "cursor-not-allowed border-slate-200 bg-slate-100 opacity-70"
                          : selected
                            ? "border-teal bg-teal/10 shadow-sm"
                            : "border-slate-200 bg-mist hover:border-teal/50"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span className={`rounded-md p-2 ${selected ? "bg-white text-teal" : "bg-white text-navy"}`}>
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span>
                          <span className="block font-bold text-navy">{title}</span>
                          <span className="mt-1 block text-sm text-slate-600">{summary}</span>
                          {locked && <span className="mt-2 inline-flex rounded-full bg-white px-2 py-1 text-xs font-bold uppercase tracking-wide text-slate-500 ring-1 ring-slate-200">Approval required</span>}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-xl font-bold text-navy">Recruitment Dashboard</h3>
              <div className="mt-5 grid gap-3">
                {(kpis.length ? kpis : [
                  { label: "Protocol feasibility", value: 7, icon: ClipboardCheck },
                  { label: "Site selection", value: 12, icon: LineChart },
                  { label: "Recruitment active", value: 18, icon: Network },
                  { label: "Quality review", value: 5, icon: UsersRound },
                ]).map((item) => (
                  <div key={item.label} className="flex items-center justify-between rounded-md border border-slate-200 bg-mist p-4">
                    <span className="font-bold text-navy">{item.label}</span>
                    <span className={`rounded-full px-3 py-1 text-sm font-bold`}>{item.value}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="contrast-panel rounded-md border border-gold/30 bg-gold/10 p-5 text-slate-800">
              <h3 className="text-xl font-bold text-navy">Access Rules</h3>
              <p className="mt-2 text-sm leading-6">
                Verification happens first, then the team approves your account in the admin queue, and only then will the
                login workspace unlock. Approved stakeholders can then submit proposals from the same portal.
              </p>
            </div>
          </aside>

          <div className="space-y-6">
            {activeSection === "workspace" && user?.role === "Investigator" ? (
              <div className="contrast-panel rounded-md border border-teal/30 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <BadgeCheck className="h-6 w-6 text-teal" aria-hidden="true" />
                    <h2 className="text-2xl font-bold text-navy">Approved Stakeholder Workspace</h2>
                  </div>
                  <button type="button" onClick={() => void logout()} className="focus-ring rounded-md border border-slate-300 px-4 py-2 font-bold text-navy hover:border-teal hover:text-teal">
                    Sign out
                  </button>
                </div>
                <div className="mt-4 grid gap-4 md:grid-cols-3">
                  <div className="rounded-md bg-teal/10 p-4 ring-1 ring-teal/20">
                    <p className="text-sm font-bold uppercase tracking-wide text-teal">Signed in as</p>
                    <p className="mt-2 font-semibold text-navy">{user.name}</p>
                  </div>
                  <div className="rounded-md bg-mist p-4">
                    <p className="text-sm font-bold uppercase tracking-wide text-teal">Approval</p>
                    <p className="mt-2 font-semibold text-navy">Verification approved by consortium admin</p>
                  </div>
                  <div className="rounded-md bg-mist p-4">
                    <p className="text-sm font-bold uppercase tracking-wide text-teal">Next action</p>
                    <p className="mt-2 font-semibold text-navy">Submit a proposal using the Trial Proposal tab</p>
                  </div>
                </div>
              </div>
            ) : activeSection === "login" ? (
              <form onSubmit={loginForm.handleSubmit(onLogin)} className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm" noValidate>
                <div className="flex items-center gap-3">
                  <LogIn className="h-6 w-6 text-teal" aria-hidden="true" />
                  <h2 className="text-2xl font-bold text-navy">Stakeholder Login</h2>
                </div>
                <p className="mt-3 text-slate-700">Use the email and password you created during verification. Admin approval is still required before stakeholder access activates.</p>
                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  <label>
                    <span className="form-label">Email</span>
                    <input className="form-field" type="email" {...loginForm.register("email")} />
                    {loginForm.formState.errors.email && <p className="form-error">{loginForm.formState.errors.email.message}</p>}
                  </label>
                  <label>
                    <span className="form-label">Password</span>
                    <input className="form-field" type="password" autoComplete="current-password" {...loginForm.register("password")} />
                    {loginForm.formState.errors.password && <p className="form-error">{loginForm.formState.errors.password.message}</p>}
                  </label>
                </div>
                <button type="submit" disabled={loginLoading} className="focus-ring mt-6 rounded-md bg-navy px-5 py-3 font-bold text-white hover:bg-teal disabled:cursor-wait disabled:opacity-70">
                  {loginLoading ? "Signing in..." : "Login"}
                </button>
              </form>
            ) : activeSection === "verify" ? (
              <form onSubmit={verificationForm.handleSubmit(onVerification)} className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm" noValidate>
                <div className="flex items-center gap-3">
                  <BadgeCheck className="h-6 w-6 text-teal" aria-hidden="true" />
                  <h2 className="text-2xl font-bold text-navy">Get Verified</h2>
                </div>
                <p className="mt-3 text-slate-700">
                  Create your login password here, then submit credentials for admin verification. Access is activated only after the consortium team approves the request.
                </p>
                <div className="mt-6 grid gap-4 md:grid-cols-2">
              <label>
                <span className="form-label">Role</span>
                <select className="form-field" {...verificationForm.register("roleType")}>
                  <option>Doctor / Investigator</option>
                  <option>Hospital</option>
                  <option>Pharmaceutical Company</option>
                  <option>CRO</option>
                </select>
              </label>
              <label>
                <span className="form-label">Authorized contact name</span>
                <input className="form-field" {...verificationForm.register("fullName")} />
                {verificationForm.formState.errors.fullName && <p className="form-error">{verificationForm.formState.errors.fullName.message}</p>}
              </label>
              <label>
                <span className="form-label">Organization / Institution</span>
                <input className="form-field" {...verificationForm.register("organization")} />
                {verificationForm.formState.errors.organization && <p className="form-error">{verificationForm.formState.errors.organization.message}</p>}
              </label>
              <label>
                <span className="form-label">Email for authentication</span>
                <input className="form-field" type="email" {...verificationForm.register("email")} />
                {verificationForm.formState.errors.email && <p className="form-error">{verificationForm.formState.errors.email.message}</p>}
              </label>
              <label>
                <span className="form-label">Login password</span>
                <input className="form-field" type="password" autoComplete="new-password" {...verificationForm.register("password")} />
                {verificationForm.formState.errors.password && <p className="form-error">{verificationForm.formState.errors.password.message}</p>}
              </label>
              <label>
                <span className="form-label">Confirm password</span>
                <input className="form-field" type="password" autoComplete="new-password" {...verificationForm.register("confirmPassword")} />
                {verificationForm.formState.errors.confirmPassword && <p className="form-error">{verificationForm.formState.errors.confirmPassword.message}</p>}
              </label>
              <label>
                <span className="form-label">Phone</span>
                <input className="form-field" type="tel" {...verificationForm.register("phone")} />
                {verificationForm.formState.errors.phone && <p className="form-error">{verificationForm.formState.errors.phone.message}</p>}
              </label>
              <label>
                <span className="form-label">City</span>
                <input className="form-field" {...verificationForm.register("city")} />
                {verificationForm.formState.errors.city && <p className="form-error">{verificationForm.formState.errors.city.message}</p>}
              </label>
              <label>
                <span className="form-label">State</span>
                <input className="form-field" {...verificationForm.register("state")} />
                {verificationForm.formState.errors.state && <p className="form-error">{verificationForm.formState.errors.state.message}</p>}
              </label>
              <label>
                <span className="form-label">Specialization / Therapeutic area</span>
                <input className="form-field" placeholder="Oncology, Rare Diseases..." {...verificationForm.register("specialization")} />
                {verificationForm.formState.errors.specialization && <p className="form-error">{verificationForm.formState.errors.specialization.message}</p>}
              </label>
              <label>
                <span className="form-label">{verificationLabel}</span>
                <input className="form-field" {...verificationForm.register("verificationId")} />
                {verificationForm.formState.errors.verificationId && <p className="form-error">{verificationForm.formState.errors.verificationId.message}</p>}
              </label>
              <label>
                <span className="form-label">Verification document link / upload reference</span>
                <input className="form-field" placeholder="Drive link, document ID, or upload reference" {...verificationForm.register("documentReference")} />
                {verificationForm.formState.errors.documentReference && <p className="form-error">{verificationForm.formState.errors.documentReference.message}</p>}
              </label>
            </div>
            <label className="mt-4 block">
              <span className="form-label">Admin review note</span>
              <textarea className="form-field min-h-28" {...verificationForm.register("message")} />
              {verificationForm.formState.errors.message && <p className="form-error">{verificationForm.formState.errors.message.message}</p>}
            </label>
            <label className="mt-5 flex gap-3 text-sm font-medium text-slate-700">
              <input type="checkbox" className="mt-1 h-5 w-5 rounded border-slate-300 text-teal focus:ring-teal" {...verificationForm.register("consent")} />
              <span>I confirm that the submitted professional or institutional credentials can be reviewed by the Shaktipeeth admin team.</span>
            </label>
            {verificationForm.formState.errors.consent && <p className="form-error">{verificationForm.formState.errors.consent.message}</p>}
            <div className="mt-5">
              <DataNotice />
            </div>
            <button type="submit" disabled={verificationLoading} className="focus-ring mt-6 inline-flex items-center gap-2 rounded-md bg-navy px-5 py-3 font-bold text-white hover:bg-teal disabled:cursor-wait disabled:opacity-70">
              <Send className="h-4 w-4" aria-hidden="true" />
              {verificationLoading ? "Submitting..." : "Submit Verification Request"}
            </button>
              </form>
            ) : proposalUnlocked ? (
              <form onSubmit={proposalForm.handleSubmit(onProposal)} className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm" noValidate>
                <div className="flex items-center gap-3">
                  <FilePlus2 className="h-6 w-6 text-teal" aria-hidden="true" />
                  <h2 className="text-2xl font-bold text-navy">Post / Propose a Trial</h2>
                </div>
                <p className="mt-3 text-slate-700">Verified stakeholders can propose studies for consortium review, feasibility, site readiness, and recruitment planning.</p>
                <div className="mt-6 grid gap-4 md:grid-cols-2">
              <label>
                <span className="form-label">Organization</span>
                <input className="form-field" {...proposalForm.register("organization")} />
                {proposalForm.formState.errors.organization && <p className="form-error">{proposalForm.formState.errors.organization.message}</p>}
              </label>
              <label>
                <span className="form-label">Contact name</span>
                <input className="form-field" {...proposalForm.register("contactName")} />
                {proposalForm.formState.errors.contactName && <p className="form-error">{proposalForm.formState.errors.contactName.message}</p>}
              </label>
              <label>
                <span className="form-label">Email</span>
                <input className="form-field" type="email" {...proposalForm.register("email")} />
                {proposalForm.formState.errors.email && <p className="form-error">{proposalForm.formState.errors.email.message}</p>}
              </label>
              <label>
                <span className="form-label">Stakeholder type</span>
                <select className="form-field" {...proposalForm.register("stakeholderType")}>
                  <option value="">Select</option>
                  <option>Hospital / Trial Site</option>
                  <option>Investigator</option>
                  <option>Pharma/Biotech Sponsor</option>
                  <option>CRO</option>
                  <option>Patient Advocacy Group</option>
                </select>
                {proposalForm.formState.errors.stakeholderType && <p className="form-error">{proposalForm.formState.errors.stakeholderType.message}</p>}
              </label>
              <label>
                <span className="form-label">Trial title</span>
                <input className="form-field" {...proposalForm.register("trialTitle")} />
                {proposalForm.formState.errors.trialTitle && <p className="form-error">{proposalForm.formState.errors.trialTitle.message}</p>}
              </label>
              <label>
                <span className="form-label">Therapeutic area</span>
                <input className="form-field" placeholder="Oncology, Rare Disease..." {...proposalForm.register("therapeuticArea")} />
                {proposalForm.formState.errors.therapeuticArea && <p className="form-error">{proposalForm.formState.errors.therapeuticArea.message}</p>}
              </label>
              <label>
                <span className="form-label">Primary city</span>
                <input className="form-field" {...proposalForm.register("city")} />
                {proposalForm.formState.errors.city && <p className="form-error">{proposalForm.formState.errors.city.message}</p>}
              </label>
              <label>
                <span className="form-label">Recruitment goal</span>
                <input className="form-field" type="number" min="1" {...proposalForm.register("recruitmentGoal")} />
                {proposalForm.formState.errors.recruitmentGoal && <p className="form-error">{proposalForm.formState.errors.recruitmentGoal.message}</p>}
              </label>
            </div>
            <label className="mt-4 block">
              <span className="form-label">Proposal note</span>
              <textarea className="form-field min-h-32" {...proposalForm.register("message")} />
              {proposalForm.formState.errors.message && <p className="form-error">{proposalForm.formState.errors.message.message}</p>}
            </label>
            <label className="mt-5 flex gap-3 text-sm font-medium text-slate-700">
              <input type="checkbox" className="mt-1 h-5 w-5 rounded border-slate-300 text-teal focus:ring-teal" {...proposalForm.register("consent")} />
              <span>I confirm this proposal can be reviewed by the Shaktipeeth consortium operations and governance teams.</span>
            </label>
            {proposalForm.formState.errors.consent && <p className="form-error">{proposalForm.formState.errors.consent.message}</p>}
            <div className="mt-5">
              <DataNotice />
            </div>
            <button type="submit" disabled={proposalLoading} className="focus-ring mt-6 inline-flex items-center gap-2 rounded-md bg-teal px-5 py-3 font-bold text-white hover:bg-navy disabled:cursor-wait disabled:opacity-70">
              <Send className="h-4 w-4" aria-hidden="true" />
              {proposalLoading ? "Submitting..." : "Submit Trial Proposal"}
            </button>
              </form>
            ) : (
              <div className="contrast-panel rounded-md border border-gold/30 bg-gold/10 p-6 shadow-sm">
                <div className="flex items-center gap-3">
                  <BadgeCheck className="h-6 w-6 text-teal" aria-hidden="true" />
                  <h2 className="text-2xl font-bold text-navy">Trial Proposal Locked</h2>
                </div>
                <p className="mt-3 text-slate-700">
                  You can only submit a trial proposal after your stakeholder account is approved by the admin team.
                </p>
                <div className="mt-5 rounded-md bg-white p-4 ring-1 ring-gold/30">
                  <p className="font-bold text-navy">Workflow</p>
                  <p className="mt-2 text-sm text-slate-700">
                    1. Complete verification. 2. Wait for admin approval. 3. Sign in. 4. Unlock trial proposal submission.
                  </p>
                </div>
                <button type="button" onClick={() => setActiveSection("verify")} className="focus-ring mt-6 rounded-md bg-navy px-5 py-3 font-bold text-white hover:bg-teal">
                  Go to verification
                </button>
              </div>
            )}

            <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-xl font-bold text-navy">Why this portal is structured this way</h3>
              <p className="mt-3 text-slate-700">
                Stakeholders do not see one long page in production. They move through a controlled flow: registration and verification,
                login after approval, and then trial proposal operations. This keeps the interface closer to how a real consortium portal behaves.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-navy py-16 text-white">
        <div className="container-page grid gap-6 md:grid-cols-3">
          {[
            { title: "Site readiness", text: "Track SOPs, ethics committee readiness, investigator training, and feasibility inputs.", icon: Building2 },
            { title: "Recruitment planning", text: "Monitor target enrollment, patient awareness activities, and referral pathways.", icon: UsersRound },
            { title: "Progress reporting", text: "Review consortium status, bottlenecks, and next-step actions for trial activation.", icon: ClipboardCheck },
          ].map(({ title, text, icon: Icon }) => (
            <article key={title} className="rounded-md border border-white/15 bg-white/8 p-6">
              <Icon className="h-8 w-8 text-gold" aria-hidden="true" />
              <h2 className="mt-4 text-xl font-bold">{title}</h2>
              <p className="mt-3 text-slate-200">{text}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
