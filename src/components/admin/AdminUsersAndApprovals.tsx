import { Building2, ChevronDown, ChevronRight, FlaskConical, HeartHandshake, RefreshCw, Search, Stethoscope, Users } from "lucide-react";
import { useMemo, useState } from "react";
import type { AdminSubmissionSummary } from "../../lib/supabaseApi";
import { AdminUserProfileDrawer, type SelectedAdminUser } from "./AdminUserProfileDrawer";

type PrimaryTab = "stakeholders" | "patients";
type StakeholderRoleTab = "Doctor / Investigator" | "Patient Advocate" | "CRO" | "Pharma Company";

const ROLE_TABS: Array<{ id: StakeholderRoleTab; label: string; icon: typeof Stethoscope }> = [
  { id: "Doctor / Investigator", label: "Doctors", icon: Stethoscope },
  { id: "Patient Advocate", label: "Patient Advocates", icon: HeartHandshake },
  { id: "CRO", label: "CROs", icon: Building2 },
  { id: "Pharma Company", label: "Pharma Companies", icon: FlaskConical },
];

type VerificationItem = AdminSubmissionSummary["verificationRequests"][number];

interface AdminUsersAndApprovalsProps {
  adminSummary: AdminSubmissionSummary;
  loading: boolean;
  onRefresh: () => void;
  renderVerificationCard: (request: VerificationItem) => React.ReactNode;
  onViewDocument?: (docRef: string) => void;
  onDownloadDocument?: (docRef: string, fileName: string) => void;
}

export function AdminUsersAndApprovals({
  adminSummary,
  loading,
  onRefresh,
  renderVerificationCard,
  onViewDocument,
  onDownloadDocument,
}: AdminUsersAndApprovalsProps) {
  const [primaryTab, setPrimaryTab] = useState<PrimaryTab>("stakeholders");
  const [roleTab, setRoleTab] = useState<StakeholderRoleTab>("Doctor / Investigator");
  const [approvedSearch, setApprovedSearch] = useState("");
  const [patientSearch, setPatientSearch] = useState("");
  const [showRejected, setShowRejected] = useState(false);
  const [selectedUser, setSelectedUser] = useState<SelectedAdminUser | null>(null);

  const normalizeRole = (roleType: string): StakeholderRoleTab => {
    if (roleType === "Patient Advocate") return "Patient Advocate";
    if (roleType === "CRO") return "CRO";
    if (roleType === "Pharma Company" || roleType === "Pharmaceutical Company") return "Pharma Company";
    return "Doctor / Investigator";
  };

  const groupedByRole = useMemo(() => {
    const map: Record<StakeholderRoleTab, { pending: VerificationItem[]; approved: VerificationItem[]; rejected: VerificationItem[] }> = {
      "Doctor / Investigator": { pending: [], approved: [], rejected: [] },
      "Patient Advocate": { pending: [], approved: [], rejected: [] },
      "CRO": { pending: [], approved: [], rejected: [] },
      "Pharma Company": { pending: [], approved: [], rejected: [] },
    };

    for (const req of adminSummary.verificationRequests) {
      const bucket = map[normalizeRole(req.roleType)];
      if (req.status === "Approved") bucket.approved.push(req);
      else if (req.status === "Rejected") bucket.rejected.push(req);
      else bucket.pending.push(req);
    }

    return map;
  }, [adminSummary.verificationRequests]);

  const totalPendingStakeholders = useMemo(
    () =>
      Object.values(groupedByRole).reduce((sum, bucket) => sum + bucket.pending.length, 0),
    [groupedByRole],
  );

  const activeBucket = groupedByRole[roleTab];

  const filteredApproved = useMemo(() => {
    const q = approvedSearch.trim().toLowerCase();
    if (!q) return activeBucket.approved;
    return activeBucket.approved.filter((item) =>
      [item.fullName, item.organization, item.email, item.city, item.state, item.specialization, item.verificationId]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [activeBucket.approved, approvedSearch]);

  const filteredPatients = useMemo(() => {
    const q = patientSearch.trim().toLowerCase();
    if (!q) return adminSummary.patients;
    return adminSummary.patients.filter((p) =>
      [p.name, p.email, p.diagnosis, p.cancerStage || "", p.city || "", p.state || ""]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [adminSummary.patients, patientSearch]);

  return (
    <div className="container-page min-w-0 space-y-6 py-8">
      {/* Header */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#D7E3EC] bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wider text-[#008F8A]">Approvals &amp; People</p>
          <h2 className="mt-1 font-serif text-2xl font-medium text-[#0B2E59]">Users &amp; Approvals</h2>
          <p className="mt-1 text-xs text-[#5B7083]">
            Review stakeholder requests by role and browse all registered patients (patients do not require approval).
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="focus-ring inline-flex w-fit shrink-0 items-center gap-2 rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-4 py-2 text-xs font-semibold text-[#0B2E59] hover:bg-[#EEF7F8] disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
          <span>{loading ? "Refreshing..." : "Refresh"}</span>
        </button>
      </div>

      {/* Primary 2 tabs: Stakeholders vs Patients */}
      <div className="flex max-w-full flex-wrap items-center gap-1.5 rounded-2xl border border-[#D7E3EC] bg-white p-1.5 shadow-xs sm:inline-flex" role="tablist" aria-label="User groups">
        <button
          type="button"
          role="tab"
          aria-selected={primaryTab === "stakeholders"}
          onClick={() => setPrimaryTab("stakeholders")}
          className={`focus-ring inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
            primaryTab === "stakeholders"
              ? "bg-[#0B2E59] text-white shadow-xs"
              : "text-[#42576A] hover:bg-[#F5F9FC] hover:text-[#0B2E59]"
          }`}
        >
          <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Stakeholders</span>
          {totalPendingStakeholders > 0 && (
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${primaryTab === "stakeholders" ? "bg-[#00A7A0] text-white" : "bg-amber-100 text-amber-800"}`}>
              {totalPendingStakeholders} pending
            </span>
          )}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={primaryTab === "patients"}
          onClick={() => setPrimaryTab("patients")}
          className={`focus-ring inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
            primaryTab === "patients"
              ? "bg-[#0B2E59] text-white shadow-xs"
              : "text-[#42576A] hover:bg-[#F5F9FC] hover:text-[#0B2E59]"
          }`}
        >
          <Users className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Patients ({adminSummary.patients.length})</span>
        </button>
      </div>

      {/* STAKEHOLDERS TAB */}
      {primaryTab === "stakeholders" && (
        <div className="min-w-0 space-y-6">
          {/* 4 Role Sub-tabs */}
          <div className="flex min-w-0 flex-wrap items-center gap-2" role="tablist" aria-label="Stakeholder roles">
            {ROLE_TABS.map(({ id, label, icon: Icon }) => {
              const active = roleTab === id;
              const pendingCount = groupedByRole[id].pending.length;
              const approvedCount = groupedByRole[id].approved.length;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setRoleTab(id);
                    setApprovedSearch("");
                    setShowRejected(false);
                  }}
                  className={`focus-ring inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-xs font-semibold transition-all ${
                    active
                      ? "bg-[#00A7A0] text-white shadow-xs"
                      : "border border-[#D7E3EC] bg-white text-[#42576A] hover:border-[#8ED8D2] hover:text-[#0B2E59]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{label}</span>
                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${active ? "bg-white/20 text-white" : "bg-[#EEF4F8] text-[#42576A]"}`}>
                    {approvedCount}
                  </span>
                  {pendingCount > 0 && (
                    <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${active ? "bg-amber-300 text-[#0B2E59]" : "bg-amber-100 text-amber-800"}`}>
                      {pendingCount} new
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* 1. Pending Requests */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0B2E59]">
                Pending Requests ({activeBucket.pending.length})
              </h3>
            </div>
            {activeBucket.pending.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D7E3EC] bg-white p-8 text-center text-xs text-[#5B7083]">
                No pending {ROLE_TABS.find((r) => r.id === roleTab)?.label.toLowerCase()} requests right now.
              </div>
            ) : (
              <div className="space-y-3">
                {activeBucket.pending.map((req) => (
                  <div key={req.id} className="space-y-1.5">
                    {renderVerificationCard(req)}
                    <div className="flex justify-end pr-1">
                      <button
                        type="button"
                        onClick={() => setSelectedUser({ kind: "stakeholder", data: req })}
                        className="focus-ring inline-flex items-center gap-1 text-xs font-bold text-[#008F8A] hover:underline"
                      >
                        <span>Open profile card</span>
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 2. Approved Members Table */}
          <section className="min-w-0 rounded-2xl border border-[#D7E3EC] bg-white p-5 shadow-xs">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-base font-bold text-[#0B2E59]">
                  Approved {ROLE_TABS.find((r) => r.id === roleTab)?.label} ({activeBucket.approved.length})
                </h3>
                <p className="text-xs text-[#5B7083]">Verified active members in this role. Click any member to view their profile card.</p>
              </div>
              {activeBucket.approved.length > 0 && (
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7A90A3]" aria-hidden="true" />
                  <input
                    type="text"
                    value={approvedSearch}
                    onChange={(e) => setApprovedSearch(e.target.value)}
                    placeholder="Search name, org, city..."
                    className="form-field h-9 pl-9 text-xs"
                  />
                </div>
              )}
            </div>

            {filteredApproved.length === 0 ? (
              <p className="rounded-xl bg-[#F5F9FC] p-6 text-center text-xs text-[#5B7083]">
                {activeBucket.approved.length === 0
                  ? `No approved ${ROLE_TABS.find((r) => r.id === roleTab)?.label.toLowerCase()} yet.`
                  : "No members match your search."}
              </p>
            ) : (
              <div className="w-full max-w-full overflow-x-auto rounded-xl border border-[#E6EEF4]">
                <table className="w-full min-w-[680px] text-left text-xs text-[#42576A]">
                  <thead className="border-b border-[#D7E3EC] bg-[#F5F9FC] text-[10px] font-bold uppercase tracking-wider text-[#5B7083]">
                    <tr>
                      <th className="px-4 py-3">Name</th>
                      <th className="px-4 py-3">Hospital / Organization</th>
                      <th className="px-4 py-3">Location</th>
                      <th className="px-4 py-3">Specialty</th>
                      <th className="px-4 py-3">Credential ID</th>
                      <th className="px-4 py-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF4F8]">
                    {filteredApproved.map((member) => (
                      <tr
                        key={member.id}
                        tabIndex={0}
                        onClick={() => setSelectedUser({ kind: "stakeholder", data: member })}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedUser({ kind: "stakeholder", data: member });
                          }
                        }}
                        className="group cursor-pointer transition-colors hover:bg-[#EEF7F8]/70 focus-visible:bg-[#EEF7F8]/70 focus-visible:outline-none"
                      >
                        <td className="px-4 py-3">
                          <p className="font-bold text-[#0B2E59] group-hover:text-[#006B6E]">{member.fullName}</p>
                          <p className="break-all text-[11px] text-[#5B7083]">{member.email}</p>
                        </td>
                        <td className="px-4 py-3 font-medium text-[#0B2E59]">{member.organization || "—"}</td>
                        <td className="px-4 py-3">{[member.city, member.state].filter(Boolean).join(", ") || "—"}</td>
                        <td className="px-4 py-3">{member.specialization || "—"}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <code className="rounded bg-[#EEF4F8] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#0B2E59]">
                            {member.verificationId || "—"}
                          </code>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <span className="inline-flex items-center gap-1">
                            <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                              Approved
                            </span>
                            <ChevronRight className="h-3.5 w-3.5 text-[#7A90A3] transition-transform group-hover:translate-x-0.5 group-hover:text-[#008F8A]" aria-hidden="true" />
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* 3. Collapsible Rejected Section */}
          {activeBucket.rejected.length > 0 && (
            <section className="rounded-2xl border border-[#D7E3EC] bg-white p-5 shadow-xs">
              <button
                type="button"
                onClick={() => setShowRejected((v) => !v)}
                className="flex w-full items-center justify-between text-left"
              >
                <span className="text-sm font-bold text-[#5B7083]">
                  Rejected Applications ({activeBucket.rejected.length})
                </span>
                <ChevronDown className={`h-4 w-4 text-[#5B7083] transition-transform ${showRejected ? "rotate-180" : ""}`} aria-hidden="true" />
              </button>
              {showRejected && (
                <div className="mt-4 space-y-3">
                  {activeBucket.rejected.map((req) => (
                    <div key={req.id} className="space-y-1.5">
                      {renderVerificationCard(req)}
                      <div className="flex justify-end pr-1">
                        <button
                          type="button"
                          onClick={() => setSelectedUser({ kind: "stakeholder", data: req })}
                          className="focus-ring inline-flex items-center gap-1 text-xs font-bold text-[#008F8A] hover:underline"
                        >
                          <span>Open profile card</span>
                          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* PATIENTS TAB (No approval needed) */}
      {primaryTab === "patients" && (
        <section className="min-w-0 rounded-2xl border border-[#D7E3EC] bg-white p-5 shadow-xs">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-bold text-[#0B2E59]">
                Registered Patients ({adminSummary.patients.length})
              </h3>
              <p className="text-xs text-[#5B7083]">
                Patients join automatically without Admin approval. Click any patient to view their profile card.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7A90A3]" aria-hidden="true" />
              <input
                type="text"
                value={patientSearch}
                onChange={(e) => setPatientSearch(e.target.value)}
                placeholder="Search name, email, diagnosis..."
                className="form-field h-9 pl-9 text-xs"
              />
            </div>
          </div>

          {filteredPatients.length === 0 ? (
            <p className="rounded-xl bg-[#F5F9FC] p-6 text-center text-xs text-[#5B7083]">
              No matching patients found.
            </p>
          ) : (
            <div className="w-full max-w-full overflow-x-auto rounded-xl border border-[#E6EEF4]">
              <table className="w-full min-w-[560px] text-left text-xs text-[#42576A]">
                <thead className="border-b border-[#D7E3EC] bg-[#F5F9FC] text-[10px] font-bold uppercase tracking-wider text-[#5B7083]">
                  <tr>
                    <th className="px-4 py-3">Patient</th>
                    <th className="px-4 py-3">Cancer Type / Stage</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3 text-right">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF4F8]">
                  {filteredPatients.map((p) => (
                    <tr
                      key={p.id}
                      tabIndex={0}
                      onClick={() => setSelectedUser({ kind: "patient", data: p })}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedUser({ kind: "patient", data: p });
                        }
                      }}
                      className="group cursor-pointer transition-colors hover:bg-[#EEF7F8]/70 focus-visible:bg-[#EEF7F8]/70 focus-visible:outline-none"
                    >
                      <td className="px-4 py-3">
                        <p className="font-bold text-[#0B2E59] group-hover:text-[#006B6E]">{p.name || "Patient"}</p>
                        <p className="break-all text-[11px] text-[#5B7083]">{p.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-[#0B2E59]">{p.diagnosis || "Not specified"}</span>
                        {p.cancerStage ? <span className="text-[#5B7083]"> · {p.cancerStage}</span> : null}
                      </td>
                      <td className="px-4 py-3">{[p.city, p.state].filter(Boolean).join(", ") || "—"}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <span>{p.createdAt ? new Date(p.createdAt).toLocaleDateString("en-IN") : "—"}</span>
                          <ChevronRight className="h-3.5 w-3.5 text-[#7A90A3] transition-transform group-hover:translate-x-0.5 group-hover:text-[#008F8A]" aria-hidden="true" />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
      <AdminUserProfileDrawer
        selected={selectedUser}
        onClose={() => setSelectedUser(null)}
        onViewDocument={onViewDocument}
        onDownloadDocument={onDownloadDocument}
      />
    </div>
  );
}
