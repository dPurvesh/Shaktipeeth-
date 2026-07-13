import { FlaskConical, Search, ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { fetchTrials, submitPIApplication } from "../../lib/supabaseApi";
import { useApp } from "../../context/AppContext";

export function TrialOpportunities() {
  const { user, showToast, trials: contextTrials } = useApp();
  const [trials, setTrials] = useState<any[]>(contextTrials);
  const [search, setSearch] = useState("");

  async function handleApplyAsPI(trialTitle: string) {
    if (!user) return;
    try {
      await submitPIApplication(user.email, user.name, trialTitle);
      showToast("PI Application submitted to admin", "success");
    } catch (err) {
      showToast("Failed to submit application", "error");
    }
  }

  useEffect(() => {
    async function loadTrials() {
      if (contextTrials.length === 0) {
        try {
          const data = await fetchTrials();
          setTrials(data);
        } catch (err) {}
      } else {
        setTrials(contextTrials);
      }
    }
    void loadTrials();
  }, [contextTrials]);

  const filtered = trials.filter((t) => 
    t.title.toLowerCase().includes(search.toLowerCase()) || 
    t.area.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4 border-b border-slate-200 pb-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search active clinical trials..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="focus-ring w-full rounded-md border border-slate-300 pl-10 pr-4 py-2"
          />
        </div>
      </div>

      <div className="grid gap-6">
        {filtered.map((trial) => (
          <div key={trial.id} className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 hover:border-teal/50 transition">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <span className="rounded-full bg-teal/10 px-3 py-1 text-xs font-bold text-teal">
                  {trial.phase}
                </span>
                <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-800">
                  {trial.status}
                </span>
              </div>
              <h3 className="text-xl font-bold text-navy">{trial.title}</h3>
              <p className="mt-2 text-slate-600 line-clamp-2">{trial.description}</p>
              
              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500">
                <p><strong>Area:</strong> {trial.area}</p>
                <p><strong>Sponsor:</strong> {trial.sponsor}</p>
                <p><strong>PI:</strong> {trial.principalInvestigator}</p>
              </div>
            </div>
            
            <div className="shrink-0">
              <button onClick={() => void handleApplyAsPI(trial.title)} className="focus-ring flex items-center gap-2 rounded bg-navy px-5 py-3 font-bold text-white hover:bg-teal">
                Apply as PI
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="p-12 text-center text-slate-500 bg-white border border-slate-200 rounded-md">
            <FlaskConical className="h-12 w-12 mx-auto text-slate-300 mb-4" />
            <p>No active trials match your search criteria.</p>
          </div>
        )}
      </div>
    </div>
  );
}
