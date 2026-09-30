import { ShieldCheck } from "lucide-react";

export function PrivacyPolicy() {
  return (
    <>
      <section className="border-b border-[#DED8CB] bg-[#FCFAF6] py-12 px-4">
        <div className="container-page max-w-4xl mx-auto">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">
            Governance & Compliance
          </p>
          <h1 className="mt-2 font-serif text-3xl md:text-4xl font-medium tracking-tight text-[#242522]">
            Data Privacy & Clinical Records Policy
          </h1>
          <p className="mt-2 text-xs md:text-sm text-[#6F7068]">
            Standards for handling patient health information, institutional data, and trial registries.
          </p>
        </div>
      </section>

      <section className="py-12 px-4 bg-[#F6F3EC]">
        <div className="container-page max-w-4xl mx-auto">
          <div className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-8 md:p-10 shadow-sm">
            <div className="flex items-center gap-3.5 border-b border-[#DED8CB]/60 pb-6 mb-6">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEEAE0] text-[#52685A]">
                <ShieldCheck className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
              </div>
              <h2 className="font-serif text-xl font-medium tracking-tight text-[#242522]">
                Data Collection, Encryption & Consent Safeguards
              </h2>
            </div>

            <div className="space-y-5 text-xs sm:text-sm text-[#6F7068] leading-relaxed">
              <p>
                The Shaktipeeth Clinical Trial Consortium collects information submitted through clinical registries solely for protocol eligibility matching, consortium membership credentialing, academic oncology workshops, and investigator inquiries.
              </p>
              <div className="rounded-xl border border-[#DED8CB] bg-[#FAF8F5] p-5">
                <p className="text-xs font-medium text-[#242522] leading-relaxed">
                  Patient health records are classified as sensitive health data under the Digital Personal Data Protection (DPDP) Act of India. Medical records are restricted to authorized clinical trial teams, accredited principal investigators, and registered patient navigators.
                </p>
              </div>
              <p>
                Explicit, verifiable consent is mandatory before collecting or evaluating patient diagnostic information. Patients and authorized legal representatives may review, amend, or revoke consent at any stage by reaching the Data Governance Secretariat at{" "}
                <a href="mailto:privacy@shaktipeethtrials.org" className="font-medium text-[#52685A] hover:underline">
                  privacy@shaktipeethtrials.org
                </a>
                .
              </p>
              <p>
                All data in transit is encrypted using TLS 1.3 cryptographic protocols, and databases utilize row-level security and audited role-based access control in accordance with Indian ICMR and CDSCO biomedical guidelines.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

