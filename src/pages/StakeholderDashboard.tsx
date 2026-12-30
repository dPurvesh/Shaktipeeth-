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
  const { user, authLoading, logout, submitStakeholderTrialProposal } = useApp();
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
    if (authLoading) return;
    if (!user || (user.role !== "Doctor" && user.role !== "Patient Advocate" && user.role !== "CRO" && user.role !== "Pharma Company")) {
      navigate("/stakeholder-portal/login", { replace: true });
      return;
    }

    async function checkStatus() {
      if (!user) return;
      try {
        const status = await fetchStakeholderVerificationStatus(user.email);
        if (status?.toLowerCase() === "approved") {
          if (user.role === "Doctor") navigate("/doctor-dashboard", { replace: true });
          if (user.role === "Patient Advocate") navigate("/advocate-dashboard", { replace: true });
          if (user.role === "CRO") navigate("/cro-dashboard", { replace: true });
          if (user.role === "Pharma Company") navigate("/pharma-dashboard", { replace: true });
        }
      } catch (err) {}
    }
    void checkStatus();
  }, [user, authLoading, navigate]);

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
      <section className="border-b border-[#D7E3EC] bg-white py-10 px-4">
        <div className="container-page max-w-6xl mx-auto">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#008F8A]">
            Collaborative Portal
          </p>
          <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight text-[#0B2E59]">
            Institutional Stakeholder Workspace
          </h1>
          <p className="mt-1 text-xs text-[#5B7083]">
            Your credential review is underway with the Consortium Secretariat. Operational trial tools will be enabled upon validation.
          </p>
        </div>
      </section>

      <section className="py-10 px-4 bg-[#F5F9FC] min-h-[75vh]">
        <div className="container-page max-w-6xl mx-auto grid gap-6 xl:grid-cols-[240px_1fr]">
          <aside className="space-y-2 xl:sticky xl:top-24 xl:self-start">
            <button
              type="button"
              onClick={() => setActiveTab("workspace")}
              className={`flex w-full items-center gap-2.5 rounded-xl border p-3.5 text-left text-xs font-medium transition-colors ${
                activeTab === "workspace"
                  ? "border-[#008F8A] bg-white text-[#0B2E59] shadow-xs"
                  : "border-[#D7E3EC] bg-[#F8FBFD] text-[#5B7083] hover:text-[#0B2E59] hover:bg-white"
              }`}
            >
              <ClipboardCheck className="h-4 w-4 text-[#008F8A]" aria-hidden="true" />
              Workspace Status
            </button>
            <button
              type="button"
              disabled
              className="flex w-full items-center gap-2.5 rounded-xl border border-[#D7E3EC]/80 bg-[#EEF7F8]/50 p-3.5 text-left text-xs font-medium text-[#5B7083]/60 cursor-not-allowed"
            >
              <FilePlus2 className="h-4 w-4" aria-hidden="true" />
              Trial Proposal (Locked)
            </button>
          </aside>

          <div className="space-y-6">
            {activeTab === "workspace" ? (
              <div className="rounded-2xl border border-[#D7E3EC] bg-white p-6 md:p-8 shadow-sm">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#D7E3EC]/80 pb-6">
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF7F8] text-[#008F8A]">
                      <BadgeCheck className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="font-serif text-xl font-medium tracking-tight text-[#0B2E59]">
                        Credential Review in Progress
                      </h2>
                      <p className="text-xs text-[#5B7083]">Application submitted to verification registry</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-4 py-2 text-xs font-medium text-[#0B2E59] hover:bg-[#EEF7F8] transition-colors"
                  >
                    Sign out
                  </button>
                </div>

                <div className="mt-6 grid gap-4 md:grid-cols-3">
                  <div className="rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B7083]">
                      Signed in as
                    </p>
                    <p className="mt-2 text-base font-medium text-[#0B2E59] truncate">{user?.name}</p>
                    <p className="mt-0.5 text-xs text-[#5B7083]">{user?.role}</p>
                  </div>
                  <div className="rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B7083]">
                      Verification Status
                    </p>
                    <p className="mt-2 text-xs font-medium text-[#A86408] flex items-center gap-2">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#F0A31A] opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-[#F0A31A]"></span>
                      </span>
                      Pending Institutional Verification
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B7083]">
                      Next Step
                    </p>
                    <p className="mt-2 text-xs text-[#5B7083] leading-relaxed">
                      Verification team will notify you via registered institutional email once vetted.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <form
                onSubmit={proposalForm.handleSubmit(onProposal)}
                className="rounded-2xl border border-[#D7E3EC] bg-white p-6 md:p-8 shadow-sm"
                noValidate
              >
                <div className="flex items-center gap-3.5 border-b border-[#D7E3EC]/80 pb-6 mb-6">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF7F8] text-[#008F8A]">
                    <FilePlus2 className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="font-serif text-xl font-medium tracking-tight text-[#0B2E59]">
                      Propose Clinical Trial Protocol
                    </h2>
                    <p className="text-xs text-[#5B7083]">
                      Approved institutions can propose multi-center trials for consortium review.
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">Organization</label>
                    <input
                      className="w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs text-[#0B2E59] focus:border-[#00A7A0] focus:bg-white focus:outline-none transition-colors"
                      {...proposalForm.register("organization")}
                    />
                    {proposalForm.formState.errors.organization && (
                      <p className="mt-1 text-xs text-[#A64B44]">{proposalForm.formState.errors.organization.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">Contact Name</label>
                    <input
                      className="w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs text-[#0B2E59] focus:border-[#00A7A0] focus:bg-white focus:outline-none transition-colors"
                      {...proposalForm.register("contactName")}
                    />
                    {proposalForm.formState.errors.contactName && (
                      <p className="mt-1 text-xs text-[#A64B44]">{proposalForm.formState.errors.contactName.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">Official Email</label>
                    <input
                      className="w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs text-[#0B2E59] focus:border-[#00A7A0] focus:bg-white focus:outline-none transition-colors"
                      type="email"
                      {...proposalForm.register("email")}
                    />
                    {proposalForm.formState.errors.email && (
                      <p className="mt-1 text-xs text-[#A64B44]">{proposalForm.formState.errors.email.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">Stakeholder Category</label>
                    <select
                      className="w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs text-[#0B2E59] focus:border-[#00A7A0] focus:bg-white focus:outline-none transition-colors"
                      {...proposalForm.register("stakeholderType")}
                    >
                      <option value="">Select category...</option>
                      <option>Hospital / Academic Medical Center</option>
                      <option>Doctor / Investigator</option>
                      <option>Pharma / Biotech Sponsor</option>
                      <option>Contract Research Organization (CRO)</option>
                      <option>Patient Advocacy Group</option>
                    </select>
                    {proposalForm.formState.errors.stakeholderType && (
                      <p className="mt-1 text-xs text-[#A64B44]">{proposalForm.formState.errors.stakeholderType.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">Trial Protocol Title</label>
                    <input
                      className="w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs text-[#0B2E59] focus:border-[#00A7A0] focus:bg-white focus:outline-none transition-colors"
                      {...proposalForm.register("trialTitle")}
                    />
                    {proposalForm.formState.errors.trialTitle && (
                      <p className="mt-1 text-xs text-[#A64B44]">{proposalForm.formState.errors.trialTitle.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">Therapeutic Area</label>
                    <input
                      className="w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs text-[#0B2E59] focus:border-[#00A7A0] focus:bg-white focus:outline-none transition-colors"
                      placeholder="e.g. Oncology, Rare Diseases"
                      {...proposalForm.register("therapeuticArea")}
                    />
                    {proposalForm.formState.errors.therapeuticArea && (
                      <p className="mt-1 text-xs text-[#A64B44]">{proposalForm.formState.errors.therapeuticArea.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">Primary Site City</label>
                    <input
                      className="w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs text-[#0B2E59] focus:border-[#00A7A0] focus:bg-white focus:outline-none transition-colors"
                      {...proposalForm.register("city")}
                    />
                    {proposalForm.formState.errors.city && (
                      <p className="mt-1 text-xs text-[#A64B44]">{proposalForm.formState.errors.city.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">Patient Recruitment Target</label>
                    <input
                      className="w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs text-[#0B2E59] focus:border-[#00A7A0] focus:bg-white focus:outline-none transition-colors"
                      type="number"
                      min="1"
                      {...proposalForm.register("recruitmentGoal")}
                    />
                    {proposalForm.formState.errors.recruitmentGoal && (
                      <p className="mt-1 text-xs text-[#A64B44]">{proposalForm.formState.errors.recruitmentGoal.message}</p>
                    )}
                  </div>
                </div>

                <div className="mt-4">
                  <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">Protocol Summary Note</label>
                  <textarea
                    className="w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs text-[#0B2E59] focus:border-[#00A7A0] focus:bg-white focus:outline-none min-h-[90px] transition-colors"
                    {...proposalForm.register("message")}
                  />
                  {proposalForm.formState.errors.message && (
                    <p className="mt-1 text-xs text-[#A64B44]">{proposalForm.formState.errors.message.message}</p>
                  )}
                </div>

                <div className="mt-4">
                  <label className="flex items-start gap-3 text-xs text-[#5B7083] cursor-pointer">
                    <input
                      type="checkbox"
                      className="mt-0.5 h-4 w-4 rounded border-[#D7E3EC] text-[#008F8A] focus:ring-[#00A7A0]"
                      {...proposalForm.register("consent")}
                    />
                    <span className="leading-relaxed">
                      I confirm this trial protocol proposal can be reviewed by the Shaktipeeth consortium clinical operations and governance board.
                    </span>
                  </label>
                  {proposalForm.formState.errors.consent && (
                    <p className="mt-1 text-xs text-[#A64B44]">{proposalForm.formState.errors.consent.message}</p>
                  )}
                </div>

                <div className="mt-6">
                  <DataNotice />
                </div>

                <div className="mt-8 pt-6 border-t border-[#D7E3EC]/80 flex justify-end">
                  <button
                    type="submit"
                    disabled={proposalLoading}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0B2E59] px-6 py-3 text-xs font-medium text-[#FFFFFF] hover:bg-[#173B5D] transition-colors disabled:cursor-wait disabled:opacity-60 focus:outline-none focus:ring-1 focus:ring-[#00A7A0]"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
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
