import { zodResolver } from "@hookform/resolvers/zod";
import { BadgeCheck, ClipboardCheck, FilePlus2, Send } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useNavigate } from "react-router-dom";
import { DataNotice } from "../components/DataNotice";
import { SectionHeader } from "../components/SectionHeader";
import { useApp } from "../context/AppContext";
import { fetchStakeholderVerificationStatus } from "../lib/supabaseApi";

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

type ProposalValues = z.infer<typeof proposalSchema>;

export function StakeholderDashboard() {
  const { user, logout, submitStakeholderTrialProposal } = useApp();
  const navigate = useNavigate();
  const [proposalLoading, setProposalLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"workspace" | "proposal">("workspace");

  const proposalForm = useForm<ProposalValues>({
    resolver: zodResolver(proposalSchema),
    defaultValues: {
      stakeholderType: "",
      consent: false,
    },
  });

  useEffect(() => {
    if (!user || (user.role !== "Investigator" && user.role !== "Patient Advocate" && user.role !== "CRO" && user.role !== "Pharma Company")) {
      navigate("/stakeholder-portal/login", { replace: true });
      return;
    }

    async function checkStatus() {
      if (!user) return;
      try {
        const status = await fetchStakeholderVerificationStatus(user.email);
        if (status?.toLowerCase() === "approved") {
          if (user.role === "Investigator") navigate("/doctor-dashboard", { replace: true });
          if (user.role === "Patient Advocate") navigate("/advocate-dashboard", { replace: true });
          if (user.role === "CRO") navigate("/cro-dashboard", { replace: true });
          if (user.role === "Pharma Company") navigate("/pharma-dashboard", { replace: true });
        }
      } catch (err) {}
    }
    void checkStatus();
  }, [user, navigate]);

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

  return (
    <>
      <section className="bg-mist py-12 contrast-surface">
        <div className="container-page">
          <SectionHeader
            eyebrow="Stakeholder Dashboard"
            title="Pending Workspace"
            description="Your account is currently under review by the consortium administration. You will gain full access once verified."
          />
        </div>
      </section>

      <section className="py-12">
        <div className="container-page grid gap-8 xl:grid-cols-[250px_1fr]">
          <aside className="space-y-4 xl:sticky xl:top-24 xl:self-start">
            <button
              type="button"
              onClick={() => setActiveTab("workspace")}
              className={`focus-ring flex w-full items-center gap-3 rounded-md border p-4 text-left font-bold transition ${
                activeTab === "workspace"
                  ? "border-teal bg-teal/10 text-teal shadow-sm"
                  : "border-slate-200 bg-white text-navy hover:border-teal/50"
              }`}
            >
              <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
              Workspace
            </button>
            <button
              type="button"
              disabled
              className="flex w-full items-center gap-3 rounded-md border border-slate-200 bg-slate-50 p-4 text-left font-bold text-slate-400 cursor-not-allowed"
            >
              <FilePlus2 className="h-5 w-5" aria-hidden="true" />
              Trial Proposal (Locked)
            </button>
          </aside>

          <div className="space-y-6">
            {activeTab === "workspace" ? (
              <div className="contrast-panel rounded-md border border-teal/30 bg-white p-6 shadow-sm sm:p-10">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <BadgeCheck className="h-8 w-8 text-teal" aria-hidden="true" />
                    <h2 className="text-3xl font-bold text-navy">Pending Verification</h2>
                  </div>
                  <button type="button" onClick={() => void logout()} className="focus-ring rounded-md border border-slate-300 px-6 py-2.5 font-bold text-navy hover:border-teal hover:text-teal">
                    Sign out
                  </button>
                </div>
                <div className="mt-8 grid gap-4 md:grid-cols-3">
                  <div className="rounded-md bg-teal/10 p-5 ring-1 ring-teal/20">
                    <p className="text-sm font-bold uppercase tracking-wide text-teal">Signed in as</p>
                    <p className="mt-2 text-lg font-semibold text-navy">{user?.name}</p>
                  </div>
                  <div className="rounded-md bg-mist p-5">
                    <p className="text-sm font-bold uppercase tracking-wide text-teal">Approval</p>
                    <p className="mt-2 font-semibold text-navy">Pending admin approval</p>
                  </div>
                  <div className="rounded-md bg-mist p-5">
                    <p className="text-sm font-bold uppercase tracking-wide text-teal">Next action</p>
                    <p className="mt-2 font-semibold text-navy">Please wait until your account is approved</p>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={proposalForm.handleSubmit(onProposal)} className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm sm:p-10" noValidate>
                <div className="flex items-center gap-3">
                  <FilePlus2 className="h-8 w-8 text-teal" aria-hidden="true" />
                  <h2 className="text-3xl font-bold text-navy">Post / Propose a Trial</h2>
                </div>
                <p className="mt-4 text-lg text-slate-700">
                  Verified stakeholders can propose studies for consortium review, feasibility, site readiness, and recruitment planning.
                </p>
                <div className="mt-8 grid gap-6 md:grid-cols-2">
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
                <label className="mt-6 block">
                  <span className="form-label">Proposal note</span>
                  <textarea className="form-field min-h-32" {...proposalForm.register("message")} />
                  {proposalForm.formState.errors.message && <p className="form-error">{proposalForm.formState.errors.message.message}</p>}
                </label>
                <label className="mt-6 flex gap-3 text-sm font-medium text-slate-700">
                  <input type="checkbox" className="mt-1 h-5 w-5 rounded border-slate-300 text-teal focus:ring-teal" {...proposalForm.register("consent")} />
                  <span>I confirm this proposal can be reviewed by the Shaktipeeth consortium operations and governance teams.</span>
                </label>
                {proposalForm.formState.errors.consent && <p className="form-error">{proposalForm.formState.errors.consent.message}</p>}
                <div className="mt-6">
                  <DataNotice />
                </div>
                <div className="mt-8">
                  <button type="submit" disabled={proposalLoading} className="focus-ring inline-flex items-center gap-2 rounded-md bg-teal px-8 py-4 text-lg font-bold text-white hover:bg-navy disabled:cursor-wait disabled:opacity-70">
                    <Send className="h-5 w-5" aria-hidden="true" />
                    {proposalLoading ? "Submitting..." : "Submit Trial Proposal"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
