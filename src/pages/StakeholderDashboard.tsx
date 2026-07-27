import { zodResolver } from "@hookform/resolvers/zod";
import { BadgeCheck, ClipboardCheck, FilePlus2, Send } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useNavigate } from "react-router-dom";
import { DataNotice } from "../components/DataNotice";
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
      <section className="relative overflow-hidden bg-navy py-16">
        <div className="absolute inset-0 bg-gradient-to-br from-navy via-[#0e3a5e] to-teal/30" />
        <div className="absolute top-0 right-1/4 w-72 h-72 bg-teal/15 rounded-full blur-[100px]" />
        
        <div className="container-page relative z-10 text-center">
          <p className="text-sm font-bold uppercase tracking-widest text-emerald-300">Stakeholder Dashboard</p>
          <h1 className="mt-4 text-3xl font-extrabold text-white md:text-5xl leading-tight">Pending Workspace</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-300">
            Your account is currently under review by the consortium administration. You will gain full access once verified.
          </p>
        </div>
      </section>

      <section className="py-16 bg-slate-50 min-h-screen">
        <div className="container-page grid gap-8 xl:grid-cols-[280px_1fr]">
          <aside className="space-y-4 xl:sticky xl:top-28 xl:self-start">
            <button
              type="button"
              onClick={() => setActiveTab("workspace")}
              className={`focus-ring flex w-full items-center gap-3 rounded-xl border p-4 text-left font-bold transition-all ${
                activeTab === "workspace"
                  ? "border-teal bg-teal/10 text-teal shadow-md translate-x-1"
                  : "border-slate-200 bg-white text-navy hover:border-teal/30 hover:bg-slate-50"
              }`}
            >
              <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
              Workspace
            </button>
            <button
              type="button"
              disabled
              className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-slate-100 p-4 text-left font-bold text-slate-400 cursor-not-allowed"
            >
              <FilePlus2 className="h-5 w-5" aria-hidden="true" />
              Trial Proposal (Locked)
            </button>
          </aside>

          <div className="space-y-6">
            {activeTab === "workspace" ? (
              <div className="rounded-3xl border border-slate-100 bg-white p-8 md:p-12 shadow-xl shadow-navy/5">
                <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-8">
                  <div className="flex items-center gap-4">
                    <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-teal/10 text-teal">
                      <BadgeCheck className="h-7 w-7" aria-hidden="true" />
                    </div>
                    <h2 className="text-2xl md:text-3xl font-extrabold text-navy">Pending Verification</h2>
                  </div>
                  <button type="button" onClick={() => void logout()} className="focus-ring rounded-xl border border-slate-200 bg-slate-50 px-6 py-3 font-bold text-navy hover:border-teal/30 hover:bg-white transition-all shadow-sm">
                    Sign out
                  </button>
                </div>
                
                <div className="mt-8 grid gap-6 md:grid-cols-3">
                  <div className="rounded-2xl bg-gradient-to-br from-teal/10 to-emerald-500/10 p-6 ring-1 ring-teal/20 shadow-sm relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1.5 h-full bg-teal" />
                    <p className="text-xs font-bold uppercase tracking-widest text-teal">Signed in as</p>
                    <p className="mt-3 text-xl font-bold text-navy truncate">{user?.name}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-6 border border-slate-100 shadow-sm">
                    <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Approval Status</p>
                    <p className="mt-3 font-bold text-amber-600 flex items-center gap-2">
                      <span className="relative flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
                      </span>
                      Pending Review
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-6 border border-slate-100 shadow-sm">
                    <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Next Action</p>
                    <p className="mt-3 font-medium text-slate-700 leading-tight">Please wait until your account is approved by admin.</p>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={proposalForm.handleSubmit(onProposal)} className="rounded-3xl border border-slate-100 bg-white p-8 md:p-12 shadow-xl shadow-navy/5" noValidate>
                <div className="flex items-center gap-4 border-b border-slate-100 pb-8">
                  <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-teal/10 text-teal">
                    <FilePlus2 className="h-7 w-7" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-2xl md:text-3xl font-extrabold text-navy">Post / Propose a Trial</h2>
                    <p className="mt-1 text-sm font-medium text-slate-500">Verified stakeholders can propose studies for review.</p>
                  </div>
                </div>
                
                <div className="mt-8 grid gap-6 md:grid-cols-2">
                  <label>
                    <span className="form-label text-xs uppercase tracking-widest text-slate-400">Organization</span>
                    <input className="form-field rounded-xl bg-slate-50 border-slate-200 focus:bg-white h-12" {...proposalForm.register("organization")} />
                    {proposalForm.formState.errors.organization && <p className="form-error">{proposalForm.formState.errors.organization.message}</p>}
                  </label>
                  <label>
                    <span className="form-label text-xs uppercase tracking-widest text-slate-400">Contact name</span>
                    <input className="form-field rounded-xl bg-slate-50 border-slate-200 focus:bg-white h-12" {...proposalForm.register("contactName")} />
                    {proposalForm.formState.errors.contactName && <p className="form-error">{proposalForm.formState.errors.contactName.message}</p>}
                  </label>
                  <label>
                    <span className="form-label text-xs uppercase tracking-widest text-slate-400">Email</span>
                    <input className="form-field rounded-xl bg-slate-50 border-slate-200 focus:bg-white h-12" type="email" {...proposalForm.register("email")} />
                    {proposalForm.formState.errors.email && <p className="form-error">{proposalForm.formState.errors.email.message}</p>}
                  </label>
                  <label>
                    <span className="form-label text-xs uppercase tracking-widest text-slate-400">Stakeholder type</span>
                    <select className="form-field rounded-xl bg-slate-50 border-slate-200 focus:bg-white h-12" {...proposalForm.register("stakeholderType")}>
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
                    <span className="form-label text-xs uppercase tracking-widest text-slate-400">Trial title</span>
                    <input className="form-field rounded-xl bg-slate-50 border-slate-200 focus:bg-white h-12" {...proposalForm.register("trialTitle")} />
                    {proposalForm.formState.errors.trialTitle && <p className="form-error">{proposalForm.formState.errors.trialTitle.message}</p>}
                  </label>
                  <label>
                    <span className="form-label text-xs uppercase tracking-widest text-slate-400">Therapeutic area</span>
                    <input className="form-field rounded-xl bg-slate-50 border-slate-200 focus:bg-white h-12" placeholder="Oncology, Rare Disease..." {...proposalForm.register("therapeuticArea")} />
                    {proposalForm.formState.errors.therapeuticArea && <p className="form-error">{proposalForm.formState.errors.therapeuticArea.message}</p>}
                  </label>
                  <label>
                    <span className="form-label text-xs uppercase tracking-widest text-slate-400">Primary city</span>
                    <input className="form-field rounded-xl bg-slate-50 border-slate-200 focus:bg-white h-12" {...proposalForm.register("city")} />
                    {proposalForm.formState.errors.city && <p className="form-error">{proposalForm.formState.errors.city.message}</p>}
                  </label>
                  <label>
                    <span className="form-label text-xs uppercase tracking-widest text-slate-400">Recruitment goal</span>
                    <input className="form-field rounded-xl bg-slate-50 border-slate-200 focus:bg-white h-12" type="number" min="1" {...proposalForm.register("recruitmentGoal")} />
                    {proposalForm.formState.errors.recruitmentGoal && <p className="form-error">{proposalForm.formState.errors.recruitmentGoal.message}</p>}
                  </label>
                </div>
                <label className="mt-6 block">
                  <span className="form-label text-xs uppercase tracking-widest text-slate-400">Proposal note</span>
                  <textarea className="form-field rounded-xl bg-slate-50 border-slate-200 focus:bg-white min-h-32" {...proposalForm.register("message")} />
                  {proposalForm.formState.errors.message && <p className="form-error">{proposalForm.formState.errors.message.message}</p>}
                </label>
                <label className="mt-8 flex gap-4 text-sm font-medium text-slate-700 bg-mist p-5 rounded-2xl cursor-pointer group">
                  <div className="relative flex items-start pt-0.5">
                    <input type="checkbox" className="peer mt-0 h-5 w-5 cursor-pointer rounded border-slate-300 text-teal focus:ring-teal" {...proposalForm.register("consent")} />
                  </div>
                  <span className="group-hover:text-navy transition-colors">I confirm this proposal can be reviewed by the Shaktipeeth consortium operations and governance teams.</span>
                </label>
                {proposalForm.formState.errors.consent && <p className="form-error">{proposalForm.formState.errors.consent.message}</p>}
                <div className="mt-6">
                  <DataNotice />
                </div>
                <div className="mt-8 pt-8 border-t border-slate-100 flex justify-end">
                  <button type="submit" disabled={proposalLoading} className="focus-ring inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-teal to-emerald-500 px-8 py-4 text-lg font-bold text-white shadow-lg shadow-teal/20 transition-all hover:shadow-xl hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-70">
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
