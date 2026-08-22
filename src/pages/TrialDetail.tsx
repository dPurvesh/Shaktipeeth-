import { ArrowLeft, Bookmark, ClipboardList, Hospital, UserRoundCheck } from "lucide-react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { DataNotice } from "../components/DataNotice";
import { StatusBadge } from "../components/StatusBadge";
import { uploadDocument, toggleTrialBookmark } from "../lib/supabaseApi";
import { useState } from "react";
import { useApp } from "../context/AppContext";

export function TrialDetail() {
  const { trialId } = useParams();
  const navigate = useNavigate();
  const { trials, applyToTrial, user, showToast } = useApp();
  const [documentName, setDocumentName] = useState("");
  const trial = trials.find((item) => item.id === trialId);

  if (!trial) {
    return (
      <section className="py-20 min-h-[60vh] flex items-center justify-center">
        <div className="container-page text-center">
          <h1 className="text-3xl font-extrabold text-navy">Trial Not Found</h1>
          <p className="mt-3 text-slate-500 max-w-md mx-auto">The trial listing may have been removed or updated. Please check the active trials list.</p>
          <Link to="/clinical-trials" className="focus-ring mt-8 inline-flex items-center gap-2 rounded-xl bg-slate-100 px-6 py-3 font-bold text-navy transition-all hover:bg-slate-200 hover:-translate-y-0.5">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Trials
          </Link>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="relative overflow-hidden bg-navy py-16">
        <div className="absolute inset-0 bg-gradient-to-br from-navy via-[#0e3a5e] to-teal/30" />
        <div className="absolute top-0 right-1/4 w-80 h-80 bg-teal/15 rounded-full blur-[100px]" />
        
        <div className="container-page relative z-10">
          <Link to="/clinical-trials" className="focus-ring inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-white/20">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to trials
          </Link>
          <div className="mt-8 flex flex-wrap gap-3">
            <StatusBadge status={trial.status} />
            <span className="rounded-full bg-white/10 px-4 py-1.5 text-sm font-semibold text-white border border-white/20 backdrop-blur-sm">{trial.phase}</span>
            <span className="rounded-full bg-teal/20 px-4 py-1.5 text-sm font-semibold text-teal-100 border border-teal/30 backdrop-blur-sm">{trial.area}</span>
          </div>
          <h1 className="mt-6 max-w-5xl text-3xl font-extrabold leading-tight text-white sm:text-5xl">{trial.title}</h1>
          <p className="mt-6 max-w-4xl text-lg text-slate-300 leading-relaxed">{trial.fullDescription}</p>
        </div>
      </section>

      <section className="py-16 bg-slate-50">
        <div className="container-page grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-8">
            <article className="rounded-3xl border border-slate-100 bg-white p-8 md:p-10 shadow-xl shadow-navy/5">
              <div className="flex items-center gap-4 border-b border-slate-100 pb-6 mb-6">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-teal/10 text-teal">
                  <ClipboardList className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="text-2xl font-extrabold text-navy">Eligibility Criteria</h2>
              </div>
              <p className="text-slate-600 leading-relaxed">{trial.eligibility}</p>
              
              <div className="mt-8 grid gap-8 md:grid-cols-2">
                <div className="rounded-2xl bg-teal/5 p-6 border border-teal/10">
                  <h3 className="font-extrabold text-teal">Inclusion Criteria</h3>
                  <ul className="mt-4 space-y-3 text-sm text-slate-700">
                    {trial.inclusion.map((item) => (
                      <li key={item} className="flex items-start gap-3">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal" aria-hidden="true" />
                        <span className="leading-relaxed">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl bg-red-50 p-6 border border-red-100">
                  <h3 className="font-extrabold text-red-600">Exclusion Criteria</h3>
                  <ul className="mt-4 space-y-3 text-sm text-slate-700">
                    {trial.exclusion.map((item) => (
                      <li key={item} className="flex items-start gap-3">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-400" aria-hidden="true" />
                        <span className="leading-relaxed">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>

            <article className="rounded-3xl border border-slate-100 bg-white p-8 md:p-10 shadow-xl shadow-navy/5">
              <div className="flex items-center gap-4 border-b border-slate-100 pb-6 mb-6">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-teal/10 text-teal">
                  <Hospital className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="text-2xl font-extrabold text-navy">Sites and Hospitals</h2>
              </div>
              <div className="grid gap-3">
                {trial.sites.map((site) => (
                  <div key={site} className="rounded-xl border border-slate-100 bg-slate-50 p-4 font-semibold text-navy flex items-center gap-3">
                    <div className="h-2 w-2 rounded-full bg-gold" />
                    {site}
                  </div>
                ))}
              </div>
            </article>
          </div>

          <aside className="space-y-6">
            <div className="rounded-3xl border border-slate-100 bg-white p-8 shadow-xl shadow-navy/5">
              <h2 className="text-2xl font-extrabold text-navy border-b border-slate-100 pb-6 mb-6">Trial Information</h2>
              <dl className="space-y-5">
                {[
                  ["Phase", trial.phase],
                  ["Sponsor", trial.sponsor],
                  ["Sponsor Type", trial.sponsorType],
                  ["Principal Investigator", trial.principalInvestigator],
                  ["Location", `${trial.location}, ${trial.state}`],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs font-bold uppercase tracking-widest text-slate-400">{label}</dt>
                    <dd className="mt-1 text-sm font-semibold text-navy">{value}</dd>
                  </div>
                ))}
              </dl>
              
              {user?.role === "Patient" && !documentName && (
                <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-5">
                  <h3 className="font-bold text-navy text-sm mb-1">Upload Documentation</h3>
                  <p className="text-xs text-slate-500 mb-4 leading-relaxed">Optional: Upload reports relevant to your diagnosis for investigator review.</p>
                  <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-slate-300 border-dashed rounded-xl cursor-pointer bg-white hover:bg-slate-50 hover:border-teal transition-all">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <p className="text-xs text-slate-500 font-semibold">Click to upload file</p>
                    </div>
                    <input type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" onChange={async (event) => {
                            const file = event.target.files?.[0];
                            if (file) {
                              try {
                                showToast(`Uploading ${file.name}...`, "info");
                                await uploadDocument(file);
                                setDocumentName(file.name);
                                showToast("Medical document uploaded securely.", "success");
                              } catch (e) {
                                console.error(e);
                                showToast("Upload failed.", "error");
                              }
                            }
                          }} />
                  </label>
                </div>
              )}
              {documentName && (
                <div className="mt-8 rounded-xl bg-teal/10 p-4 border border-teal/20 text-sm font-semibold text-teal flex items-center gap-2">
                  <ClipboardList className="h-4 w-4" />
                  Attached: {documentName}
                </div>
              )}
              
              <button
                type="button"
                onClick={async () => {
                  if (!user) {
                    navigate("/patient-portal");
                  } else if (user.role === "Patient") {
                    try {
                      await toggleTrialBookmark(trial.id, true);
                      showToast("Trial saved. Please contact your connected doctor to submit a formal application.", "success");
                    } catch (e) {
                      showToast("Failed to save trial.", "error");
                    }
                  } else {
                    applyToTrial(trial);
                  }
                }}
                className="focus-ring mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal to-emerald-500 px-6 py-4 text-base font-bold text-white shadow-lg shadow-teal/20 transition-all hover:shadow-xl hover:-translate-y-0.5"
              >
                <Bookmark className="h-5 w-5" aria-hidden="true" />
                {user?.role === "Patient" ? "Show Interest & Save Trial" : "Submit Application"}
              </button>
            </div>
            
            <DataNotice />
            
            <div className="rounded-2xl border border-gold/20 bg-gold/5 p-6 shadow-sm">
              <h2 className="font-bold text-navy flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gold text-white text-xs">i</span>
                Important Notice
              </h2>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                Expressing interest does not enroll you in a clinical trial. A study team member will explain the trial, answer
                questions, and request written informed consent before any trial-specific procedure.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
