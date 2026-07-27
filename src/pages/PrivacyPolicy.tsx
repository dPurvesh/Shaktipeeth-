import { ShieldCheck } from "lucide-react";

export function PrivacyPolicy() {
  return (
    <>
      <section className="relative overflow-hidden bg-navy py-20">
        <div className="absolute inset-0 bg-gradient-to-br from-navy via-[#0e3a5e] to-teal/30" />
        <div className="absolute top-0 right-1/4 w-72 h-72 bg-teal/15 rounded-full blur-[100px]" />
        <div className="container-page relative z-10 max-w-4xl">
          <p className="text-sm font-bold uppercase tracking-widest text-emerald-300">Legal</p>
          <h1 className="mt-4 text-4xl font-extrabold text-white sm:text-5xl leading-tight">Privacy Policy</h1>
          <p className="mt-4 text-lg text-slate-300">
            How Shaktipeeth handles personal information
          </p>
        </div>
      </section>

      <section className="py-16 bg-slate-50">
        <div className="container-page max-w-4xl">
          <div className="rounded-3xl border border-slate-100 bg-white p-8 md:p-12 shadow-xl shadow-navy/5">
            <div className="flex items-center gap-4 border-b border-slate-100 pb-6 mb-8">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-teal/10 text-teal">
                <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="text-2xl font-extrabold text-navy">Data Collection & Use</h2>
            </div>
            
            <div className="space-y-6 text-lg text-slate-600 leading-relaxed">
              <p>
                Shaktipeeth collects information submitted through website forms only for clinical trial matching, consortium
                membership review, event registration, and responding to queries.
              </p>
              <div className="rounded-2xl bg-teal/5 p-6 border border-teal/10">
                <p className="font-medium text-navy">
                  Patient health information is treated as sensitive information. It is used only to help identify relevant clinical
                  trial options and support communication with authorized study or navigation teams.
                </p>
              </div>
              <p>
                The platform requires explicit consent before collecting patient or contact information. You may request correction,
                access, or withdrawal of consent by contacting <a href="mailto:privacy@shaktipeethtrials.org" className="text-teal font-semibold hover:underline">privacy@shaktipeethtrials.org</a>.
              </p>
              <p>
                Submitted data is stored through the configured backend. A production deployment should keep encrypted
                transport, secure storage, audited access controls, retention policies, and India-specific legal review in place.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
