import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  Download,
  ExternalLink,
  FileText,
  HelpCircle,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

interface PatientEducationProps {
  onOpenWorkshops?: () => void;
  onOpenConnections?: () => void;
  onOpenProfile?: () => void;
}

const PATIENT_PDF_GUIDES = [
  {
    id: "rights",
    title: "Patient Rights & Informed Consent Checklist",
    subtitle: "Plain-language checklist of key protections before signing consent (PDF)",
    href: "/guides/shaktipeeth-patient-rights-checklist.pdf",
    filename: "shaktipeeth-patient-rights-checklist.pdf",
  },
  {
    id: "screening",
    title: "Screening Visit Preparation Guide",
    subtitle: "Documents, reports, and notes checklist to bring to your consultation (PDF)",
    href: "/guides/shaktipeeth-screening-visit-guide.pdf",
    filename: "shaktipeeth-screening-visit-guide.pdf",
  },
  {
    id: "questions",
    title: "Questions to Ask Your Oncologist",
    subtitle: "8 practical questions with lined consultation notes space (PDF)",
    href: "/guides/shaktipeeth-questions-for-oncologist.pdf",
    filename: "shaktipeeth-questions-for-oncologist.pdf",
  },
];

const QUICK_FAQS = [
  {
    q: "Does using Shaktipeeth or asking about trials cost money?",
    a: "No. Searching trials, creating a patient profile, connecting with verified doctors or patient advocates, and attending educational workshops on Shaktipeeth are completely free for patients and families.",
  },
  {
    q: "Can I apply for a clinical trial on my own?",
    a: "To keep applications medically accurate and safe, trial applications are reviewed and submitted by your connected, verified doctor after checking your reports and obtaining your explicit consent.",
  },
  {
    q: "Can I leave a clinical trial after enrolling?",
    a: "Yes. Participation is always voluntary. You can withdraw your consent at any stage — before screening, during treatment, or during follow-up — without affecting your right to standard medical care.",
  },
  {
    q: "Who can see my uploaded medical documents?",
    a: "Only you and the verified doctor you explicitly approve via a connection code and active consent. Patient Advocates only see your name, diagnosis, stage, and location — never your detailed medical files.",
  },
  {
    q: "What if I am unsure about my stage or which trial fits me?",
    a: "Complete as much of your profile as you can, upload your latest pathology or scan report, and connect with a verified Oncologist or Patient Advocate who can guide you through eligibility step by step.",
  },
];

export function PatientEducation({
  onOpenWorkshops,
  onOpenConnections,
  onOpenProfile,
}: PatientEducationProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="space-y-6">
      {/* Intro & real quick actions */}
      <div className="rounded-2xl border border-[#D7E3EC] bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#008F8A]">
              Patient Learning Hub
            </p>
            <h2 className="mt-1 text-2xl font-bold text-[#0B2E59]">
              Practical Clinical Trial Guidance
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#42576A]">
              Clear explanations of how trials work in India, your legal protections, what to prepare for a doctor visit, and printable checklists you can download right now.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {onOpenWorkshops && (
              <button
                type="button"
                onClick={onOpenWorkshops}
                className="focus-ring inline-flex items-center gap-1.5 rounded-xl bg-[#00A7A0] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#008F8A]"
              >
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
                My Workshops
              </button>
            )}
            <Link
              to="/how-it-works#faq"
              className="focus-ring inline-flex items-center gap-1.5 rounded-xl border border-[#D7E3EC] bg-[#F5F9FC] px-4 py-2.5 text-xs font-bold text-[#0B2E59] hover:bg-[#EEF4F8]"
            >
              <HelpCircle className="h-4 w-4 text-[#008F8A]" aria-hidden="true" />
              Full FAQs
            </Link>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Left column: concrete educational content */}
        <div className="space-y-6">
          {/* How Shaktipeeth works for patients */}
          <section className="rounded-2xl border border-[#D7E3EC] bg-white p-6 shadow-sm">
            <h3 className="flex items-center gap-2 text-lg font-bold text-[#0B2E59]">
              <Stethoscope className="h-5 w-5 text-[#008F8A]" aria-hidden="true" />
              How the Process Works Here
            </h3>
            <ol className="mt-4 space-y-3 text-xs leading-relaxed text-[#42576A]">
              <li className="flex gap-3 rounded-xl border border-[#D7E3EC] bg-[#F5F9FC] p-3.5">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#0B2E59] text-[11px] font-bold text-white">1</span>
                <div>
                  <strong className="text-[#0B2E59]">Complete your Profile &amp; Upload Reports.</strong>{" "}
                  Add your diagnosis, stage, location, and latest reports so your doctor can check eligibility accurately.
                  {onOpenProfile && (
                    <button type="button" onClick={onOpenProfile} className="ml-1.5 font-bold text-[#008F8A] underline">
                      Open Profile
                    </button>
                  )}
                </div>
              </li>
              <li className="flex gap-3 rounded-xl border border-[#D7E3EC] bg-[#F5F9FC] p-3.5">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#0B2E59] text-[11px] font-bold text-white">2</span>
                <div>
                  <strong className="text-[#0B2E59]">Connect with a Verified Doctor or Advocate.</strong>{" "}
                  Use their unique code inside <em>Care Team</em> so only people you approve can review your summary.
                  {onOpenConnections && (
                    <button type="button" onClick={onOpenConnections} className="ml-1.5 font-bold text-[#008F8A] underline">
                      Open Care Team
                    </button>
                  )}
                </div>
              </li>
              <li className="flex gap-3 rounded-xl border border-[#D7E3EC] bg-[#F5F9FC] p-3.5">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#0B2E59] text-[11px] font-bold text-white">3</span>
                <div>
                  <strong className="text-[#0B2E59]">Review &amp; Approve Consent.</strong>{" "}
                  Your doctor selects a suitable protocol and sends a consent request. Nothing is submitted without your approval.
                </div>
              </li>
              <li className="flex gap-3 rounded-xl border border-[#D7E3EC] bg-[#F5F9FC] p-3.5">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#0B2E59] text-[11px] font-bold text-white">4</span>
                <div>
                  <strong className="text-[#0B2E59]">Track Review &amp; Next Steps.</strong>{" "}
                  Follow status updates in <em>Applications</em> and <em>Active Treatment</em> — and withdraw consent anytime you choose.
                </div>
              </li>
            </ol>
          </section>

          {/* Rights & Safety */}
          <section className="rounded-2xl border border-[#BDE9E4] bg-[#E4F8F6]/50 p-6 shadow-sm">
            <h3 className="flex items-center gap-2 text-lg font-bold text-[#0B2E59]">
              <ShieldCheck className="h-5 w-5 text-[#008F8A]" aria-hidden="true" />
              Your Rights &amp; Safety Protections
            </h3>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#42576A]">
              <li>• <strong className="text-[#0B2E59]">Voluntary participation:</strong> You can decline or leave any trial at any time with zero penalty to your standard care.</li>
              <li>• <strong className="text-[#0B2E59]">Ethics oversight (IEC / NDCTR 2019):</strong> Every study protocol must be reviewed by a CDSCO-registered Institutional Ethics Committee before enrolling patients.</li>
              <li>• <strong className="text-[#0B2E59]">Data privacy (DPDP Act, 2023):</strong> Your uploaded medical files are encrypted and never visible to public visitors, sponsors without approval, or other patients.</li>
              <li>• <strong className="text-[#0B2E59]">Plain-language consent:</strong> You are entitled to read and keep a signed copy of the consent form in a language you understand.</li>
            </ul>
          </section>

          {/* Quick FAQs */}
          <section className="rounded-2xl border border-[#D7E3EC] bg-white p-6 shadow-sm">
            <h3 className="flex items-center gap-2 text-lg font-bold text-[#0B2E59]">
              <HelpCircle className="h-5 w-5 text-[#008F8A]" aria-hidden="true" />
              Common Patient Questions
            </h3>
            <div className="mt-4 divide-y divide-[#EEF4F8] rounded-xl border border-[#D7E3EC]">
              {QUICK_FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="focus-ring flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-xs font-bold text-[#0B2E59] hover:bg-[#F5F9FC]"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#008F8A] transition-transform ${isOpen ? "rotate-180" : ""}`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <p className="px-4 pb-4 text-xs leading-relaxed text-[#42576A]">{item.a}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right column: official guides notice + personal guidance */}
        <div className="space-y-6">
          <section className="rounded-2xl border border-[#D7E3EC] bg-white p-6 shadow-sm">
            <h3 className="text-lg font-bold text-[#0B2E59]">Patient Guides (PDF)</h3>
            <p className="mt-1 text-xs text-[#5B7083]">
              Formatted printable A4 guides — open to preview or download straight to your device.
            </p>
            <div className="mt-4 space-y-3">
              {PATIENT_PDF_GUIDES.map((guide) => (
                <div
                  key={guide.id}
                  className="rounded-xl border border-[#D7E3EC] bg-[#F5F9FC] p-4 transition-colors hover:border-[#00A7A0]/70 hover:bg-white"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E4F8F6] text-[#008F8A]">
                      <FileText className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#0B2E59]">{guide.title}</p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-[#5B7083]">{guide.subtitle}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <a
                          href={guide.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-[#D7E3EC] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#0B2E59] hover:bg-[#EEF4F8]"
                        >
                          <ExternalLink className="h-3 w-3 text-[#008F8A]" aria-hidden="true" />
                          Preview
                        </a>
                        <a
                          href={guide.href}
                          download={guide.filename}
                          className="focus-ring inline-flex items-center gap-1.5 rounded-lg bg-[#0B2E59] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#173B5D]"
                        >
                          <Download className="h-3 w-3 text-[#32C1B8]" aria-hidden="true" />
                          Download PDF
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-[#D7E3EC] bg-[#0B2E59] p-6 text-white shadow-sm">
            <h3 className="text-base font-bold text-white">Need Personal Guidance?</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-white/80">
              Attend a live hospital-led patient session — free of charge.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <Link
                to="/news-events#workshops"
                className="focus-ring inline-flex items-center gap-1.5 rounded-xl bg-[#00A7A0] px-4 py-2 text-xs font-bold text-white hover:bg-[#008F8A]"
              >
                Upcoming Workshops
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
