import { Building2, CheckCircle2, ChevronDown, MapPin, Search, Send, Sparkles } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  doesSpecializationMatchDiagnosis,
  normalizeSpecialization,
} from "../../constants/specializations";
import {
  fetchAdvocateDoctorDirectory,
  fetchAdvocateSentRecommendations,
  sendDoctorRecommendation,
  type AdvocateDirectoryDoctor,
} from "../../lib/supabaseApi";

interface RecommendDoctorPanelProps {
  advocateEmail: string;
  patientEmail: string;
  patientDiagnosis?: string;
  showToast: (message: string, type?: "success" | "error" | "info") => void;
}

interface SentRec {
  id: string;
  doctorCode: string;
  doctorName: string;
  message: string;
  status: string;
  createdAt: string;
}

export function RecommendDoctorPanel({
  advocateEmail,
  patientEmail,
  patientDiagnosis,
  showToast,
}: RecommendDoctorPanelProps) {
  const [directory, setDirectory] = useState<AdvocateDirectoryDoctor[]>([]);
  const [sentRecs, setSentRecs] = useState<SentRec[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDoctor, setSelectedDoctor] = useState<AdvocateDirectoryDoctor | null>(null);
  const [recommendMessage, setRecommendMessage] = useState("");
  const [sending, setSending] = useState(false);

  // Collapsible manual fallback
  const [showManual, setShowManual] = useState(false);
  const [manualCode, setManualCode] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [docs, recs] = await Promise.all([
        fetchAdvocateDoctorDirectory(),
        fetchAdvocateSentRecommendations(advocateEmail, patientEmail),
      ]);
      setDirectory(docs);
      setSentRecs(recs);
    } catch (err: any) {
      console.error("Could not load referral directory:", err);
      showToast(err?.message || "Could not load doctor directory.", "error");
    } finally {
      setLoading(false);
    }
  }, [advocateEmail, patientEmail, showToast]);

  useEffect(() => {
    void loadData();
    setSelectedDoctor(null);
    setRecommendMessage("");
    setActiveCategory("All");
    setSearchQuery("");
  }, [loadData]);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const doc of directory) {
      const label = normalizeSpecialization(doc.specialization);
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    const entries = Array.from(counts.entries()).map(([label, count]) => ({
      label,
      count,
      isMatch: doesSpecializationMatchDiagnosis(label, patientDiagnosis),
    }));
    // Put matching specializations first, then alphabetical
    entries.sort((a, b) => {
      if (a.isMatch !== b.isMatch) return a.isMatch ? -1 : 1;
      return a.label.localeCompare(b.label);
    });
    return entries;
  }, [directory, patientDiagnosis]);

  // Auto-select matching category tab if one exists when opening a patient
  useEffect(() => {
    const firstMatch = categories.find((c) => c.isMatch);
    if (firstMatch) {
      setActiveCategory(firstMatch.label);
    }
  }, [categories]);

  const filteredDoctors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return directory
      .filter((doc) => {
        const label = normalizeSpecialization(doc.specialization);
        if (activeCategory !== "All" && label !== activeCategory) return false;
        if (!q) return true;
        return [doc.doctorName, doc.hospitalName, doc.city, doc.state, label, doc.doctorCode || ""]
          .join(" ")
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => {
        const aMatch = doesSpecializationMatchDiagnosis(a.specialization, patientDiagnosis);
        const bMatch = doesSpecializationMatchDiagnosis(b.specialization, patientDiagnosis);
        if (aMatch !== bMatch) return aMatch ? -1 : 1;
        return a.doctorName.localeCompare(b.doctorName);
      });
  }, [directory, activeCategory, searchQuery, patientDiagnosis]);

  const activeSentCodes = useMemo(() => {
    const set = new Set<string>();
    for (const rec of sentRecs) {
      if (rec.status !== "dismissed" && rec.status !== "withdrawn") {
        set.add(rec.doctorCode.toUpperCase());
      }
    }
    return set;
  }, [sentRecs]);

  const sendForCode = async (code: string, doctorName?: string) => {
    setSending(true);
    try {
      await sendDoctorRecommendation({
        advocateEmail,
        patientEmail,
        doctorCode: code,
        doctorName,
        message: recommendMessage.trim() || undefined,
      });
      showToast("Doctor recommendation sent to patient!", "success");
      setSelectedDoctor(null);
      setManualCode("");
      setRecommendMessage("");
      const refreshed = await fetchAdvocateSentRecommendations(advocateEmail, patientEmail);
      setSentRecs(refreshed);
    } catch (err: any) {
      showToast(err?.message || "Failed to send recommendation.", "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#D7E3EC] bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-lg font-bold text-[#0B2E59]">
            <Send className="h-5 w-5 text-[#008F8A]" aria-hidden="true" />
            Recommend a Doctor
          </h3>
          <p className="mt-1 text-xs text-[#5B7083]">
            Browse verified doctors by specialization and recommend the right specialist with one click.
          </p>
        </div>
        {patientDiagnosis && patientDiagnosis !== "Not specified" && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#E4F8F6] px-3 py-1 text-[11px] font-bold text-[#006B6E]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Patient: {patientDiagnosis}
          </span>
        )}
      </div>

      {loading ? (
        <div className="py-10 text-center text-xs text-[#5B7083]">Loading verified doctors...</div>
      ) : (
        <div className="mt-5 space-y-4">
          {/* Specialization category tabs */}
          <div className="flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 scrollbar-hide" role="tablist" aria-label="Doctor specializations">
            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === "All"}
              onClick={() => setActiveCategory("All")}
              className={`focus-ring inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs transition-all ${
                activeCategory === "All"
                  ? "bg-[#0B2E59] font-semibold text-white shadow-xs"
                  : "border border-[#D7E3EC] bg-[#F5F9FC] font-medium text-[#42576A] hover:bg-[#EEF4F8]"
              }`}
            >
              All ({directory.length})
            </button>
            {categories.map((cat) => {
              const active = activeCategory === cat.label;
              return (
                <button
                  key={cat.label}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(cat.label)}
                  className={`focus-ring inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs transition-all ${
                    active
                      ? "bg-[#0B2E59] font-semibold text-white shadow-xs"
                      : cat.isMatch
                        ? "border border-[#8ED8D2] bg-[#E4F8F6] font-semibold text-[#006B6E] hover:bg-[#d2f2ee]"
                        : "border border-[#D7E3EC] bg-[#F5F9FC] font-medium text-[#42576A] hover:bg-[#EEF4F8]"
                  }`}
                >
                  {cat.isMatch && <Sparkles className="h-3 w-3" aria-hidden="true" />}
                  <span>{cat.label} ({cat.count})</span>
                  {cat.isMatch && (
                    <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase ${active ? "bg-white/20 text-white" : "bg-[#00A7A0] text-white"}`}>
                      Match
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Search input */}
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A90A3]" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by doctor name, hospital, or city..."
              className="form-field h-10 pl-10 text-xs"
            />
          </div>

          {/* Filtered doctor cards */}
          {filteredDoctors.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D7E3EC] bg-[#F5F9FC] p-8 text-center text-xs text-[#5B7083]">
              No approved doctors match this specialization/search. Try selecting <strong>All</strong>.
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {filteredDoctors.map((doc) => {
                const label = normalizeSpecialization(doc.specialization);
                const isMatch = doesSpecializationMatchDiagnosis(doc.specialization, patientDiagnosis);
                const alreadySent = doc.doctorCode ? activeSentCodes.has(doc.doctorCode.toUpperCase()) : false;
                const isConfirming = selectedDoctor?.doctorId === doc.doctorId;

                return (
                  <article
                    key={doc.doctorId}
                    className={`rounded-2xl border p-4 transition-all ${
                      isConfirming
                        ? "border-[#00A7A0] bg-[#E4F8F6]/40 ring-2 ring-[#00A7A0]/20"
                        : isMatch
                          ? "border-[#8ED8D2] bg-[#F5F9FC]"
                          : "border-[#D7E3EC] bg-white hover:border-[#B7D0DD]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h4 className="text-sm font-bold text-[#0B2E59]">{doc.doctorName}</h4>
                          {isMatch && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#00A7A0]/15 px-2 py-0.5 text-[10px] font-bold text-[#006B6E]">
                              <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                              Match
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs font-semibold text-[#008F8A]">{label}</p>
                        <div className="mt-2 space-y-1 text-[11px] text-[#5B7083]">
                          {doc.hospitalName && (
                            <p className="flex items-center gap-1.5">
                              <Building2 className="h-3.5 w-3.5 shrink-0 text-[#7A90A3]" aria-hidden="true" />
                              <span className="truncate">{doc.hospitalName}</span>
                            </p>
                          )}
                          {(doc.city || doc.state) && (
                            <p className="flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#7A90A3]" aria-hidden="true" />
                              <span>{[doc.city, doc.state].filter(Boolean).join(", ")}</span>
                            </p>
                          )}
                        </div>
                        <p className="mt-2 font-mono text-[11px] text-[#5B7083]">
                          Code: <span className="font-bold text-[#0B2E59]">{doc.doctorCode || "Not generated"}</span>
                        </p>
                      </div>

                      <div className="shrink-0">
                        {alreadySent ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Sent
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!doc.doctorCode}
                            onClick={() => {
                              setSelectedDoctor(isConfirming ? null : doc);
                              setRecommendMessage("");
                            }}
                            className="focus-ring rounded-xl bg-[#00A7A0] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#008F8A] disabled:opacity-50"
                          >
                            {isConfirming ? "Cancel" : "Recommend"}
                          </button>
                        )}
                      </div>
                    </div>

                    {isConfirming && doc.doctorCode && (
                      <div className="mt-3 border-t border-[#8ED8D2]/70 pt-3 space-y-2.5">
                        <textarea
                          rows={2}
                          value={recommendMessage}
                          onChange={(e) => setRecommendMessage(e.target.value)}
                          placeholder="Optional note to patient (e.g. why this specialist is a good fit)..."
                          className="form-field text-xs"
                        />
                        <button
                          type="button"
                          disabled={sending}
                          onClick={() => void sendForCode(doc.doctorCode!, doc.doctorName)}
                          className="focus-ring inline-flex items-center gap-1.5 rounded-xl bg-[#0B2E59] px-4 py-2 text-xs font-bold text-white hover:bg-[#173B5D] disabled:opacity-60"
                        >
                          <Send className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{sending ? "Sending..." : `Send ${doc.doctorName} to Patient`}</span>
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          {/* Collapsible manual fallback */}
          <div className="border-t border-[#EEF4F8] pt-3">
            <button
              type="button"
              onClick={() => setShowManual((v) => !v)}
              className="focus-ring inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B7083] hover:text-[#0B2E59]"
            >
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showManual ? "rotate-180" : ""}`} aria-hidden="true" />
              <span>Or enter a Doctor Code manually</span>
            </button>
            {showManual && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!manualCode.trim()) return;
                  void sendForCode(manualCode.trim());
                }}
                className="mt-3 flex flex-col gap-3 rounded-xl border border-[#D7E3EC] bg-[#F5F9FC] p-4 sm:flex-row sm:items-end"
              >
                <label className="block flex-1">
                  <span className="form-label">Doctor Code</span>
                  <input
                    type="text"
                    value={manualCode}
                    onChange={(e) => setManualCode(e.target.value.toUpperCase())}
                    placeholder="e.g. DOC-XXXXXX"
                    className="form-field h-10 font-mono text-xs uppercase"
                    required
                  />
                </label>
                <button
                  type="submit"
                  disabled={sending || !manualCode.trim()}
                  className="focus-ring rounded-xl bg-[#0B2E59] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#173B5D] disabled:opacity-50"
                >
                  {sending ? "Sending..." : "Send Code"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Sent recommendations history */}
      {sentRecs.length > 0 && (
        <div className="mt-6 border-t border-[#D7E3EC] pt-5">
          <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#5B7083]">
            Sent Recommendations ({sentRecs.length})
          </h4>
          <div className="space-y-2.5">
            {sentRecs.map((rec) => (
              <div
                key={rec.id}
                className="flex flex-col gap-2 rounded-xl border border-[#D7E3EC] bg-[#F5F9FC] p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0B2E59]">
                    {rec.doctorName}{" "}
                    <span className="font-mono text-xs font-semibold text-[#008F8A]">({rec.doctorCode})</span>
                  </p>
                  {rec.message && <p className="mt-0.5 text-xs italic text-[#42576A]">"{rec.message}"</p>}
                  <p className="mt-0.5 text-[11px] text-[#5B7083]">
                    Sent {new Date(rec.createdAt).toLocaleDateString("en-IN")}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                    rec.status === "accepted"
                      ? "bg-emerald-100 text-emerald-800"
                      : rec.status === "dismissed" || rec.status === "withdrawn"
                        ? "bg-slate-200 text-slate-600"
                        : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {rec.status === "sent" ? "Pending" : rec.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
