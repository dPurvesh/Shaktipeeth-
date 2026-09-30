import { FlaskConical, Building2, Send, CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useApp } from "../../context/AppContext";
import {
  fetchDoctorResearchOpportunities,
  fetchDoctorResearchApplications,
  applyToResearchCollaboration,
} from "../../lib/supabaseApi";

interface DoctorResearchOpportunitiesProps {
  highlightedCollabId?: string | null;
}

export function DoctorResearchOpportunities({ highlightedCollabId }: DoctorResearchOpportunitiesProps = {}) {
  const { user, showToast } = useApp();
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [myApplications, setMyApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [applyingCollab, setApplyingCollab] = useState<any>(null);
  const [applicationNotes, setApplicationNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadData() {
      if (!user) return;
      setLoading(true);
      try {
        const [opps, apps] = await Promise.all([
          fetchDoctorResearchOpportunities(),
          fetchDoctorResearchApplications(user.email),
        ]);
        if (active) {
          setOpportunities(opps);
          setMyApplications(apps);
        }
      } catch (err: any) {
        console.error("Failed to load research opportunities:", err);
        showToast("Could not load research opportunities.", "error");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadData();
    return () => {
      active = false;
    };
  }, [user, showToast]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !applyingCollab) return;

    setSubmitting(true);
    try {
      await applyToResearchCollaboration({
        collaborationId: applyingCollab.collaboration_id || applyingCollab.id,
        doctorEmail: user.email,
        doctorName: user.name,
        notes: applicationNotes,
      });

      showToast("Application submitted to the CRO research team!", "success");
      setApplyingCollab(null);
      setApplicationNotes("");

      // Refresh applications list
      const updatedApps = await fetchDoctorResearchApplications(user.email);
      setMyApplications(updatedApps);
    } catch (err: any) {
      console.error(err);
      showToast(err.message || "Failed to submit research application.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (highlightedCollabId && !loading) {
      const timer = setTimeout(() => {
        const el = document.getElementById(`collab-${highlightedCollabId}`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [highlightedCollabId, loading, opportunities]);

  const getApplicationForCollab = (collabId: string) => {
    return myApplications.find((app) => app.collaboration_id === collabId);
  };

  if (loading) {
    return <div className="py-12 text-center text-xs text-slate-500">Loading research collaborations...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-[#DED8CB]/60 pb-4">
        <h2 className="font-serif text-xl font-medium text-[#242522] flex items-center gap-2.5">
          <span className="text-[#52685A] bg-[#EEEAE0] p-1.5 rounded-lg">
            <FlaskConical className="h-4 w-4 stroke-[1.75]" />
          </span>
          Active Clinical Research Opportunities
        </h2>
        <p className="text-xs text-[#6F7068] mt-1">
          Explore approved pipeline therapies looking for clinical investigators. Apply to collaborate directly with vetted CRO operations.
        </p>
      </div>

      {applyingCollab && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#242522]/40 backdrop-blur-xs p-4">
          <form onSubmit={handleApply} className="w-full max-w-lg rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-6 shadow-xl">
            <h3 className="font-serif text-lg font-medium text-[#242522]">Apply to Research Investigation</h3>
            <p className="mt-1 text-xs text-[#6F7068]">
              Study for <span className="font-semibold text-navy">{applyingCollab.drug_name}</span> managed by <span className="font-semibold text-navy">{applyingCollab.cro_company_name}</span>.
            </p>

            <div className="mt-4">
              <label className="block text-xs font-medium text-[#242522] mb-1.5">
                Clinical Qualifications & Relevant Patient Population
              </label>
              <textarea
                required
                rows={4}
                className="w-full rounded-xl border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none"
                placeholder="Describe your site capabilities, specialty expertise, and estimated patient flow for this therapeutic area..."
                value={applicationNotes}
                onChange={(e) => setApplicationNotes(e.target.value)}
              />
            </div>

            <div className="mt-6 flex justify-end gap-2.5 pt-4 border-t border-[#DED8CB]/60">
              <button
                type="button"
                className="rounded-xl border border-[#DED8CB] bg-[#FAF8F5] px-4 py-2 text-xs font-medium text-[#242522] hover:bg-[#EEEAE0]"
                onClick={() => setApplyingCollab(null)}
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-teal px-4 py-2 text-xs font-medium text-white hover:bg-teal/90 transition-colors shadow-2xs flex items-center gap-1.5"
              >
                <Send className="h-3.5 w-3.5" />
                {submitting ? "Submitting..." : "Submit Application"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {opportunities.map((opp) => {
          const collabId = opp.collaboration_id || opp.id;
          const existingApp = getApplicationForCollab(collabId);
          const isHighlighted = highlightedCollabId === collabId;

          return (
            <div
              key={collabId}
              id={`collab-${collabId}`}
              className={`flex flex-col justify-between rounded-2xl border bg-[#FCFAF6] p-5 shadow-xs transition-all duration-300 ${
                isHighlighted
                  ? "border-[#52685A] ring-2 ring-[#52685A]/40 bg-[#FAF8F5]"
                  : "border-[#DED8CB]"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-base font-medium text-[#242522]">{opp.drug_name}</h3>
                    <p className="text-xs text-[#52685A] font-medium mt-0.5">
                      {opp.therapeutic_area}
                      {opp.target_indication && ` • ${opp.target_indication}`}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#EEEAE0] px-2.5 py-0.5 text-[10px] font-semibold text-[#242522]">
                    {opp.phase}
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-4 text-xs text-slate-600 bg-white p-2.5 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 text-slate-400" />
                    <span><b>CRO:</b> {opp.cro_company_name}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span><b>Sponsor:</b> {opp.pharma_company_name}</span>
                  </div>
                </div>

                {opp.mechanism_of_action && (
                  <p className="mt-2 text-[11px] text-[#6F7068]">
                    <span className="font-semibold">MoA:</span> {opp.mechanism_of_action}
                  </p>
                )}

                <p className="mt-2.5 text-xs text-[#6F7068] line-clamp-3 leading-relaxed">
                  {opp.drug_description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-[#DED8CB]/60">
                {existingApp ? (
                  <div className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-xs">
                    <span className="flex items-center gap-1.5 font-medium text-slate-700">
                      <CheckCircle2 className="h-4 w-4 text-teal" />
                      Application Submitted
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      existingApp.status === "Accepted"
                        ? "bg-emerald-100 text-emerald-800"
                        : existingApp.status === "Rejected"
                        ? "bg-red-100 text-red-800"
                        : "bg-amber-100 text-amber-800"
                    }`}>
                      {existingApp.status}
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="w-full rounded-xl bg-[#242522] px-4 py-2.5 text-xs font-medium text-[#FCFAF6] hover:bg-[#333530] transition-colors shadow-2xs"
                    onClick={() => {
                      setApplyingCollab(opp);
                      setApplicationNotes("");
                    }}
                  >
                    Apply as Investigator
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {opportunities.length === 0 && (
          <div className="col-span-full py-12 text-center text-xs text-[#6F7068] bg-white rounded-2xl border border-[#DED8CB]">
            No active research opportunities open for investigator applications at this time.
          </div>
        )}
      </div>
    </div>
  );
}
