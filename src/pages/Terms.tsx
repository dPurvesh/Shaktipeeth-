import { useState } from "react";
import { ChevronDown, AlertCircle, FileText } from "lucide-react";

const termsSections = [
  {
    id: "acceptance",
    title: "1. Acceptance of Terms",
    content: `By accessing or using the Shaktipeeth website ("the Platform"), you agree to these Terms of Use. If you do not agree, please do not use the Platform.`
  },
  {
    id: "nature",
    title: "2. Nature of the Platform",
    content: `Shaktipeeth is a clinical research consortium platform that helps connect patients with information about clinical trials, and helps investigators, hospitals, and sponsors coordinate trial-related activities. Shaktipeeth is a facilitator and information aggregator — it is not a healthcare provider, a clinical trial sponsor, or a party to any trial protocol.`
  },
  {
    id: "responsible-use",
    title: "3. Responsible Use of Trial Information",
    content: `Information on this website is provided for awareness and navigation. It is not medical advice and should not replace consultation with a qualified treating physician.\n\nTrial eligibility is determined by approved study protocols, investigator assessment, ethics oversight, and the informed consent process. Expressing interest through this website does not guarantee enrollment, and does not create any contractual or medical relationship between the user and Shaktipeeth.`
  },
  {
    id: "accuracy",
    title: "4. Accuracy of Information",
    content: `Shaktipeeth makes reasonable efforts to keep trial listings, resources, and event details current, but does not guarantee the accuracy, completeness, or current status of any information at all times. Trial status (e.g., recruiting, closed, paused) can change without notice. Users should verify all details directly with the listed investigator, site, or sponsor before making decisions.`
  },
  {
    id: "user-accounts",
    title: "5. User Accounts and Conduct",
    content: `Users agree to submit accurate, truthful information when creating accounts or submitting forms, including health information (for patients) and professional credentials (for investigators, CROs, and institutions).\n\nUsers agree to respect the privacy, dignity, and safety of patients, caregivers, investigators, and partner organizations at all times.\n\nShaktipeeth reserves the right to suspend or terminate any account, without notice, if information provided is found to be false, misleading, or used to misrepresent professional credentials or affiliations.`
  },
  {
    id: "verification",
    title: "6. Investigator and Stakeholder Verification",
    content: `Professional accounts (investigators, sponsors, CROs, institutions) are subject to a verification process before gaining access to platform features. Verification by Shaktipeeth does not constitute an endorsement, guarantee, or warranty of the credentials, conduct, or trial quality of any verified party.`
  },
  {
    id: "data-privacy",
    title: "7. Data and Privacy",
    content: `Use of the Platform is also governed by our Privacy Policy, which describes how personal and health-related data is collected, stored, used, and protected, in accordance with applicable Indian data protection laws.`
  },
  {
    id: "intellectual-property",
    title: "8. Intellectual Property",
    content: `All content, branding, design, and materials on the Platform, except trial information submitted by third-party sponsors/investigators, are the property of Shaktipeeth and may not be reproduced without permission.`
  },
  {
    id: "limitation",
    title: "9. Limitation of Liability",
    content: `To the fullest extent permitted by law, Shaktipeeth, its operators, and affiliated consortium members shall not be liable for any decisions made, outcomes experienced, or damages arising from use of information on this Platform, or from interactions between patients, investigators, sponsors, or institutions facilitated through it.`
  },
  {
    id: "changes",
    title: "10. Changes to These Terms",
    content: `Shaktipeeth may update these Terms from time to time as protocols, regulations, and consortium operations evolve. Continued use of the Platform after changes constitutes acceptance of the updated Terms.`
  },
  {
    id: "governing-law",
    title: "11. Governing Law",
    content: `These Terms are governed by the laws of India. Any disputes arising from use of this Platform shall be subject to the jurisdiction of the courts of Mumbai, Maharashtra.`
  }
];

export function Terms() {
  const [expandedSections, setExpandedSections] = useState<string[]>(['acceptance']);

  const toggleSection = (id: string) => {
    setExpandedSections(prev => 
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );
  };

  const scrollToSection = (id: string) => {
    if (!expandedSections.includes(id)) {
      setExpandedSections(prev => [...prev, id]);
    }
    setTimeout(() => {
      const el = document.getElementById(id);
      if (el) {
        const y = el.getBoundingClientRect().top + window.scrollY - 100;
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
    }, 100);
  };

  return (
    <>
      <section className="border-b border-[#DED8CB] bg-[#FCFAF6] py-12 px-4">
        <div className="container-page max-w-6xl mx-auto">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">
            Governance & Legal Terms
          </p>
          <h1 className="mt-2 font-serif text-3xl md:text-4xl font-medium tracking-tight text-[#242522]">
            Terms of Consortium Use & Trial Participation
          </h1>
          <p className="mt-2 text-xs md:text-sm text-[#6F7068]">
            Responsible utilization of clinical research intelligence and protocol enrollment guidelines.
          </p>
        </div>
      </section>

      <section className="py-12 px-4 bg-[#F6F3EC]">
        <div className="container-page max-w-6xl mx-auto">
          <div className="grid gap-8 lg:grid-cols-[260px_1fr] items-start">
            {/* Mobile TOC Dropdown */}
            <div className="lg:hidden mb-2">
              <label htmlFor="toc-select" className="sr-only">Jump to section</label>
              <div className="relative">
                <select
                  id="toc-select"
                  className="w-full appearance-none pr-10 rounded-xl bg-[#FAF8F5] p-3 text-xs font-medium text-[#242522] border border-[#DED8CB]"
                  onChange={(e) => {
                    if (e.target.value) {
                      scrollToSection(e.target.value);
                      e.target.value = "";
                    }
                  }}
                  defaultValue=""
                >
                  <option value="" disabled>Jump to section...</option>
                  {termsSections.map((s) => (
                    <option key={s.id} value={s.id}>{s.title}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6F7068] pointer-events-none" />
              </div>
            </div>

            {/* Desktop TOC Sidebar */}
            <aside className="hidden lg:block sticky top-24 bg-[#FCFAF6] border border-[#DED8CB] rounded-2xl p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-4 border-b border-[#DED8CB]/60 pb-3">
                <FileText className="h-4 w-4 text-[#52685A]" />
                <h3 className="font-semibold text-[#242522] uppercase tracking-wider text-[11px]">
                  Sections
                </h3>
              </div>
              <nav className="flex flex-col space-y-1 border-l border-[#DED8CB] pl-2">
                {termsSections.map((s) => {
                  const isActive = expandedSections.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      onClick={() => scrollToSection(s.id)}
                      className={`text-left px-3 py-1.5 text-xs font-medium transition-colors rounded-lg ${
                        isActive
                          ? "bg-[#52685A]/10 text-[#52685A] font-semibold"
                          : "text-[#6F7068] hover:text-[#242522] hover:bg-[#EEEAE0]/50"
                      }`}
                    >
                      {s.title}
                    </button>
                  );
                })}
              </nav>
            </aside>

            {/* Main Content Area */}
            <div className="space-y-6">
              {/* Quick Summary Callout */}
              <div className="rounded-2xl border border-[#DED8CB] bg-[#FAF8F5] p-6 shadow-sm relative overflow-hidden">
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EEEAE0] text-[#52685A]">
                    <AlertCircle className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
                  </div>
                  <h2 className="font-serif text-lg font-medium text-[#242522]">
                    Essential Summary Points
                  </h2>
                </div>
                <ul className="space-y-2.5 text-xs text-[#6F7068]">
                  <li className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#52685A]" aria-hidden="true" />
                    <span>Consortium listings are informational and do not substitute direct medical consultation with a treating oncologist.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#52685A]" aria-hidden="true" />
                    <span>Trial pre-screening does not guarantee study enrollment; eligibility rests on clinical protocol and investigator review.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#52685A]" aria-hidden="true" />
                    <span>Trial availability, recruiting slots, and hospital sites must be confirmed with listed clinical coordinators.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#52685A]" aria-hidden="true" />
                    <span>Patient and trial data is safeguarded according to Indian DPDP guidelines.</span>
                  </li>
                </ul>
              </div>

              {/* Accordions */}
              <div className="space-y-3">
                {termsSections.map((section) => {
                  const isExpanded = expandedSections.includes(section.id);
                  return (
                    <div
                      key={section.id}
                      id={section.id}
                      className="rounded-xl border border-[#DED8CB] bg-[#FCFAF6] shadow-xs overflow-hidden scroll-m-24 transition-colors"
                    >
                      <button
                        onClick={() => toggleSection(section.id)}
                        className="w-full flex items-center justify-between p-5 text-left bg-[#FCFAF6] transition-colors"
                        aria-expanded={isExpanded}
                        aria-controls={`content-${section.id}`}
                      >
                        <h2 className="text-sm font-medium text-[#242522] pr-4">
                          {section.title}
                        </h2>
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FAF8F5] border border-[#DED8CB]/60">
                          <ChevronDown
                            className={`h-4 w-4 transition-transform duration-200 ${
                              isExpanded ? "rotate-180 text-[#52685A]" : "text-[#6F7068]"
                            }`}
                          />
                        </div>
                      </button>
                      <div
                        id={`content-${section.id}`}
                        className={`grid transition-all duration-200 ease-in-out ${
                          isExpanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                        }`}
                        aria-hidden={!isExpanded}
                      >
                        <div className="overflow-hidden">
                          <div className="px-5 pb-5 text-xs text-[#6F7068] whitespace-pre-wrap leading-relaxed border-t border-[#DED8CB]/40 pt-4">
                            {section.content}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
