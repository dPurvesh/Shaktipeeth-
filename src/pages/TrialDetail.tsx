import { ArrowLeft, ClipboardList, Hospital, UserRoundCheck } from "lucide-react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { DataNotice } from "../components/DataNotice";
import { StatusBadge } from "../components/StatusBadge";
import { uploadDocument } from "../lib/supabaseApi";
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
      <section className="py-16">
        <div className="container-page">
          <Link to="/clinical-trials" className="focus-ring inline-flex items-center gap-2 rounded-md font-bold text-teal hover:text-navy">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to trials
          </Link>
          <h1 className="mt-6 text-3xl font-bold text-navy">Trial not found</h1>
          <p className="mt-3 text-slate-700">The trial listing may have been removed or updated.</p>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="bg-mist py-12 contrast-surface">
        <div className="container-page">
          <Link to="/clinical-trials" className="focus-ring inline-flex items-center gap-2 rounded-md font-bold text-teal hover:text-navy">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to trials
          </Link>
          <div className="mt-6 flex flex-wrap gap-2">
            <StatusBadge status={trial.status} />
            <span className="rounded-full bg-navy/5 px-3 py-1 text-sm font-bold text-navy">{trial.phase}</span>
            <span className="rounded-full bg-white px-3 py-1 text-sm font-bold text-slate-700 ring-1 ring-slate-200">{trial.area}</span>
          </div>
          <h1 className="mt-5 max-w-5xl text-3xl font-bold leading-tight text-navy sm:text-5xl">{trial.title}</h1>
          <p className="mt-5 max-w-4xl text-lg text-slate-700">{trial.fullDescription}</p>
        </div>
      </section>

      <section className="py-16">
        <div className="container-page grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-8">
            <article className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <ClipboardList className="h-6 w-6 text-teal" aria-hidden="true" />
                <h2 className="text-2xl font-bold text-navy">Eligibility Criteria</h2>
              </div>
              <p className="mt-4 text-slate-700">{trial.eligibility}</p>
              <div className="mt-6 grid gap-6 md:grid-cols-2">
                <div>
                  <h3 className="font-bold text-navy">Inclusion Criteria</h3>
                  <ul className="mt-3 space-y-2 text-slate-700">
                    {trial.inclusion.map((item) => (
                      <li key={item} className="flex gap-2">
                        <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-teal" aria-hidden="true" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-bold text-navy">Exclusion Criteria</h3>
                  <ul className="mt-3 space-y-2 text-slate-700">
                    {trial.exclusion.map((item) => (
                      <li key={item} className="flex gap-2">
                        <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-gold" aria-hidden="true" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>

            <article className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <Hospital className="h-6 w-6 text-teal" aria-hidden="true" />
                <h2 className="text-2xl font-bold text-navy">Sites and Hospitals</h2>
              </div>
              <div className="mt-5 grid gap-3">
                {trial.sites.map((site) => (
                  <div key={site} className="rounded-md border border-slate-200 bg-mist p-4 font-semibold text-slate-800">
                    {site}
                  </div>
                ))}
              </div>
            </article>
          </div>

          <aside className="space-y-5">
            <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-2xl font-bold text-navy">Trial Information</h2>
              <dl className="mt-5 space-y-4">
                {[
                  ["Phase", trial.phase],
                  ["Sponsor", trial.sponsor],
                  ["Sponsor Type", trial.sponsorType],
                  ["Principal Investigator", trial.principalInvestigator],
                  ["Location", `${trial.location}, ${trial.state}`],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-sm font-bold uppercase tracking-wide text-slate-500">{label}</dt>
                    <dd className="mt-1 font-semibold text-slate-900">{value}</dd>
                  </div>
                ))}
              </dl>
              {user?.role === "Patient" && !documentName && (
                <div className="mt-6 border border-slate-200 rounded-md p-4 bg-mist">
                  <h3 className="font-bold text-navy text-sm mb-2">Complete your application</h3>
                  <p className="text-xs text-slate-600 mb-3">Upload reports relevant to your diagnosis for the investigator's review.</p>
                  <input className="form-field w-full text-sm bg-white" type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" onChange={async (event) => {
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
                </div>
              )}
              {documentName && (
                <p className="mt-6 text-sm font-semibold text-teal">Document attached: {documentName}</p>
              )}
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    navigate("/patient-portal");
                  } else {
                    applyToTrial(trial);
                  }
                }}
                className="focus-ring mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md bg-teal px-5 py-4 text-lg font-bold text-white hover:bg-navy"
              >
                <UserRoundCheck className="h-5 w-5" aria-hidden="true" />
                Express Interest / Apply
              </button>
            </div>
            <DataNotice />
            <div className="contrast-panel rounded-md border border-gold/30 bg-gold/10 p-5 text-slate-800">
              <h2 className="font-bold text-navy">Consent information note</h2>
              <p className="mt-2">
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
