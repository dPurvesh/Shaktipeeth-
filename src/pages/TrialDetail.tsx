import { ArrowLeft, Bookmark, ClipboardList, Hospital, FileText, CheckCircle2, AlertCircle } from "lucide-react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { DataNotice } from "../components/DataNotice";
import { StatusBadge } from "../components/StatusBadge";
import { uploadDocument, toggleTrialBookmark, savePatientDocumentMetadata } from "../lib/supabaseApi";
import { fetchClinicalTrialByNctId } from "../lib/clinicalTrialsGovApi";
import { useEffect, useState } from "react";
import type { Trial } from "../types";
import { useApp } from "../context/AppContext";

export function TrialDetail() {
  const { trialId } = useParams();
  const navigate = useNavigate();
  const { trials, user, showToast } = useApp();
  const [documentName, setDocumentName] = useState("");
  const [externalTrial, setExternalTrial] = useState<Trial | null>(null);
  const [loadingExternal, setLoadingExternal] = useState(false);
  const localTrial = trials.find((item) => item.id === trialId);
  const trial = localTrial ?? externalTrial;

  useEffect(() => {
    if (localTrial || !trialId || !/^NCT\d+$/i.test(trialId)) {
      setExternalTrial(null);
      return;
    }
    const controller = new AbortController();
    setLoadingExternal(true);
    fetchClinicalTrialByNctId(trialId, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) setExternalTrial(res);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingExternal(false);
      });
    return () => controller.abort();
  }, [localTrial, trialId]);

  const isDoctor = user?.role === "Doctor";

  if (loadingExternal) {
    return (
      <section className="py-20 min-h-[60vh] flex items-center justify-center" role="status" aria-live="polite">
        <p className="text-sm font-semibold text-[#008F8A]">Loading trial protocol details...</p>
      </section>
    );
  }

  if (!trial) {
    return (
      <section className="py-20 min-h-[60vh] flex items-center justify-center">
        <div className="container-page text-center">
          <h1 className="text-2xl font-bold text-[#0B2E59]">Trial Protocol Not Found</h1>
          <p className="mt-2 text-sm text-[#5B7083] max-w-md mx-auto">
            The requested trial listing may have concluded or been updated in the consortium registry.
          </p>
          <Link
            to="/clinical-trials"
            className="focus-ring mt-6 inline-flex items-center gap-2 rounded-xl border border-[#D7E3EC] bg-white px-5 py-2.5 text-xs font-semibold text-[#0B2E59] transition-colors hover:bg-[#EEF7F8]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Return to Trials Catalog</span>
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-10 sm:space-y-12 pb-20">
      {/* ── Page Header / Breadcrumb ── */}
      <section className="pt-8 sm:pt-12 border-b border-[#D7E3EC] pb-10">
        <div className="container-page max-w-5xl">
          <Link
            to="/clinical-trials"
            className="focus-ring inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B7083] transition-colors hover:text-[#0B2E59] mb-6"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to clinical trials directory</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <StatusBadge status={trial.status} />
            <span className="rounded-full border border-[#D7E3EC] bg-white px-3 py-0.5 text-xs font-semibold text-[#0B2E59]">
              {trial.phase}
            </span>
            <span className="rounded-full border border-[#BDE9E4] bg-[#E4F8F6] px-3 py-0.5 text-xs font-semibold text-[#006B6E]">
              {trial.area}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#0B2E59] leading-tight">
            {trial.title}
          </h1>

          <p className="mt-4 text-sm sm:text-base text-[#42576A] leading-relaxed max-w-4xl">
            {trial.fullDescription || trial.description}
          </p>
        </div>
      </section>

      {/* ── Main Content Grid ── */}
      <section className="container-page">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-8">
            {/* Eligibility Criteria */}
            <article className="rounded-2xl border border-[#D7E3EC] bg-white p-6 sm:p-8 shadow-subtle">
              <div className="flex items-center gap-3 border-b border-[#E5EEF4] pb-4 mb-6">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E4F8F6] text-[#008F8A]">
                  <ClipboardList className="h-4 w-4" aria-hidden="true" />
                </div>
                <h2 className="text-lg font-bold text-[#0B2E59]">Eligibility Criteria</h2>
              </div>

              <p className="text-xs sm:text-sm text-[#42576A] leading-relaxed mb-6">
                {trial.eligibility}
              </p>
              
              <div className="grid gap-6 md:grid-cols-2">
                {/* Inclusion */}
                <div className="rounded-xl border border-[#BDE9E4] bg-[#E4F8F6]/50 p-5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#006B6E] mb-3">
                    <CheckCircle2 className="h-4 w-4 text-[#008F8A]" />
                    <span>Inclusion Criteria</span>
                  </div>
                  <ul className="space-y-2 text-xs text-[#173B5D]">
                    {trial.inclusion.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#00A7A0]" aria-hidden="true" />
                        <span className="leading-relaxed">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Exclusion */}
                <div className="rounded-xl border border-[#FFD3CF] bg-[#FBF0EF]/60 p-5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#873A34] mb-3">
                    <AlertCircle className="h-4 w-4 text-[#A64B44]" />
                    <span>Exclusion Criteria</span>
                  </div>
                  <ul className="space-y-2 text-xs text-[#173B5D]">
                    {trial.exclusion.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#A64B44]" aria-hidden="true" />
                        <span className="leading-relaxed">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>

            {/* Sites & Partner Hospitals */}
            <article className="rounded-2xl border border-[#D7E3EC] bg-white p-6 sm:p-8 shadow-subtle">
              <div className="flex items-center gap-3 border-b border-[#E5EEF4] pb-4 mb-6">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E4F8F6] text-[#008F8A]">
                  <Hospital className="h-4 w-4" aria-hidden="true" />
                </div>
                <h2 className="text-lg font-bold text-[#0B2E59]">Participating Sites & Hospitals</h2>
              </div>
              <div className="grid gap-2.5">
                {trial.sites.map((site) => (
                  <div
                    key={site}
                    className="flex items-center gap-3 rounded-xl border border-[#D7E3EC] bg-[#F5F9FC] p-3.5 text-xs font-semibold text-[#0B2E59]"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[#00A7A0]" />
                    <span>{site}</span>
                  </div>
                ))}
              </div>
            </article>
          </div>

          {/* Sidebar */}
          <aside className="space-y-6">
            <div className="rounded-2xl border border-[#D7E3EC] bg-white p-6 sm:p-7 shadow-subtle">
              <h2 className="text-base font-bold text-[#0B2E59] border-b border-[#E5EEF4] pb-3 mb-5">
                Protocol Overview
              </h2>
              <dl className="space-y-4">
                {[
                  ["Phase", trial.phase],
                  ["Sponsor", trial.sponsor],
                  ["Sponsor Category", trial.sponsorType],
                  ["Principal Investigator", trial.principalInvestigator],
                  ["Primary Location", `${trial.location}, ${trial.state}`],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-[10px] font-semibold uppercase tracking-wider text-[#5B7083]">{label}</dt>
                    <dd className="mt-0.5 text-xs font-semibold text-[#0B2E59]">{value}</dd>
                  </div>
                ))}
              </dl>
              
              {user?.role === "Patient" && !documentName && (
                <div className="mt-6 rounded-xl border border-[#D7E3EC] bg-[#F5F9FC] p-4">
                  <h3 className="text-xs font-bold text-[#0B2E59]">Attach Medical Reports</h3>
                  <p className="mt-1 text-[11px] text-[#5B7083] leading-relaxed mb-3">
                    Upload relevant histopathology, imaging, or genomic reports for investigator screening.
                  </p>
                  <label className="flex flex-col items-center justify-center w-full h-20 border border-dashed border-[#B7D0DD] rounded-lg cursor-pointer bg-white hover:bg-[#EEF7F8] transition-colors">
                    <span className="text-xs text-[#008F8A] font-semibold flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5" />
                      <span>Select PDF or Image</span>
                    </span>
                    <input
                      type="file"
                      className="hidden"
                      accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                      onChange={async (event) => {
                        const file = event.target.files?.[0];
                        if (file) {
                          try {
                            showToast(`Uploading ${file.name}...`, "info");
                            const uploadedPath = await uploadDocument(file);
                            if (user?.email && uploadedPath) {
                              await savePatientDocumentMetadata(user.email, "Trial Screening Report", uploadedPath, "");
                            }
                            setDocumentName(file.name);
                            showToast("Document attached securely.", "success");
                          } catch (e) {
                            console.error(e);
                            showToast("Upload failed.", "error");
                          }
                        }
                      }}
                    />
                  </label>
                </div>
              )}

              {documentName && (
                <div className="mt-5 rounded-lg border border-[#BDE9E4] bg-[#E4F8F6] p-3 text-xs font-semibold text-[#006B6E] flex items-center gap-2">
                  <ClipboardList className="h-3.5 w-3.5" />
                  <span className="truncate">Attached: {documentName}</span>
                </div>
              )}
              
              {isDoctor ? (
                <button
                  type="button"
                  onClick={() => navigate("/doctor-dashboard")}
                  className="focus-ring mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A7A0] px-5 py-3.5 text-xs font-semibold tracking-wide text-[#FFFFFF] shadow-subtle transition-all duration-150 hover:bg-[#3D4F43]"
                >
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  <span>Enroll Connected Patient (Doctor Portal)</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!user) {
                        navigate("/patient-portal");
                      } else {
                        try {
                          await toggleTrialBookmark(trial.id, true);
                          showToast("Trial protocol bookmarked to your portal.", "success");
                        } catch (e) {
                          showToast("Failed to save trial.", "error");
                        }
                      }
                    }}
                    className="focus-ring mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B2E59] px-5 py-3.5 text-xs font-semibold tracking-wide text-[#FFFFFF] shadow-subtle transition-all duration-150 hover:bg-[#173B5D]"
                  >
                    <Bookmark className="h-4 w-4" aria-hidden="true" />
                    <span>Bookmark Protocol</span>
                  </button>
                  <p className="mt-3 text-[11px] leading-relaxed text-[#5B7083] text-center">
                    Clinical trial applications must be submitted by your connected oncologist. Bookmark this protocol to discuss it during consultation.
                  </p>
                </>
              )}
            </div>
            
            <DataNotice />
            
            <div className="rounded-xl border border-[#D7E3EC] bg-[#F5F9FC] p-5">
              <p className="text-xs font-bold text-[#0B2E59] flex items-center gap-1.5">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#00A7A0] text-[#FFFFFF] text-[10px]">i</span>
                <span>Informed Consent Notice</span>
              </p>
              <p className="mt-2 text-xs text-[#42576A] leading-relaxed">
                Reviewing trial information or bookmarking does not guarantee study eligibility or enrollment. A certified principal investigator will conduct formal eligibility verification and obtain written informed consent.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
