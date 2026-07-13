import { useState } from "react";
import { ChevronDown, AlertCircle } from "lucide-react";
import { SectionHeader } from "../components/SectionHeader";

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
    <section className="py-16">
      <div className="container-page max-w-6xl">
        <SectionHeader eyebrow="Terms of use" title="Responsible use of trial information" />
        
        <div className="mt-10 grid gap-10 lg:grid-cols-[280px_1fr] items-start">
          
          {/* Mobile TOC Dropdown */}
          <div className="lg:hidden mb-2">
            <label htmlFor="toc-select" className="sr-only">Jump to section</label>
            <div className="relative">
              <select 
                id="toc-select"
                className="form-field w-full appearance-none pr-10 font-bold text-navy bg-white shadow-sm"
                onChange={(e) => {
                  if(e.target.value) {
                    scrollToSection(e.target.value);
                    e.target.value = "";
                  }
                }}
                defaultValue=""
              >
                <option value="" disabled>Jump to section...</option>
                {termsSections.map(s => (
                  <option key={s.id} value={s.id}>{s.title}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 pointer-events-none" />
            </div>
          </div>

          {/* Desktop TOC Sidebar */}
          <aside className="hidden lg:block sticky top-28 bg-white border border-slate-200 rounded-md p-4 shadow-sm contrast-panel">
            <h3 className="font-bold text-navy mb-4 uppercase tracking-wide text-sm">Table of Contents</h3>
            <nav className="flex flex-col space-y-1 border-l-2 border-slate-100">
              {termsSections.map(s => {
                const isActive = expandedSections.includes(s.id);
                return (
                  <button 
                    key={s.id}
                    onClick={() => scrollToSection(s.id)}
                    className={`text-left px-4 py-2.5 text-sm transition-colors focus-ring outline-none -ml-[2px] border-l-2 ${isActive ? 'border-teal text-teal font-bold bg-teal/5' : 'border-transparent text-slate-600 hover:text-navy hover:border-slate-300'}`}
                  >
                    {s.title}
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Main Content Area */}
          <div className="space-y-8">
            {/* Quick Summary Callout */}
            <div className="contrast-panel bg-teal/5 border border-teal/20 rounded-md p-6 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-teal to-gold"></div>
              <div className="flex items-center gap-3 mb-5">
                <AlertCircle className="h-6 w-6 text-teal" aria-hidden="true" />
                <h2 className="text-xl font-bold text-navy">Quick Summary</h2>
              </div>
              <ul className="space-y-3 text-slate-700 font-medium">
                <li className="flex items-start gap-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" aria-hidden="true" />
                  <span>This information is not medical advice</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" aria-hidden="true" />
                  <span>Expressing interest in a trial does not guarantee enrollment</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" aria-hidden="true" />
                  <span>Trial details should be verified directly with the listed site/investigator</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" aria-hidden="true" />
                  <span>We follow Indian data protection laws (DPDP)</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" aria-hidden="true" />
                  <span>Accounts with false information may be suspended</span>
                </li>
              </ul>
            </div>

            {/* Accordions */}
            <div className="space-y-3">
              {termsSections.map(section => {
                const isExpanded = expandedSections.includes(section.id);
                return (
                  <div key={section.id} id={section.id} className="contrast-panel border border-slate-200 rounded-md bg-white shadow-sm overflow-hidden scroll-m-28 transition-colors hover:border-teal/50">
                    <button
                      onClick={() => toggleSection(section.id)}
                      className="w-full flex items-center justify-between p-5 text-left focus-ring bg-white hover:bg-slate-50 transition-colors"
                      aria-expanded={isExpanded}
                      aria-controls={`content-${section.id}`}
                    >
                      <h2 className={`text-lg font-bold transition-colors pr-4 ${isExpanded ? 'text-teal' : 'text-navy'}`}>{section.title}</h2>
                      <div className={`p-1.5 rounded-full transition-colors ${isExpanded ? 'bg-teal/10' : ''}`}>
                        <ChevronDown className={`h-5 w-5 shrink-0 transition-transform duration-300 ${isExpanded ? "rotate-180 text-teal" : "text-slate-400"}`} />
                      </div>
                    </button>
                    <div
                      id={`content-${section.id}`}
                      className={`grid transition-all duration-300 ease-in-out ${isExpanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
                      aria-hidden={!isExpanded}
                    >
                      <div className="overflow-hidden">
                        <div className="p-5 pt-0 text-slate-700 whitespace-pre-wrap leading-relaxed">
                          <div className="border-t border-slate-100 pt-4">
                            {section.content}
                          </div>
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
  );
}
