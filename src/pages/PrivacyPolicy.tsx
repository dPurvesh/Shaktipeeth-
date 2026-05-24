import { SectionHeader } from "../components/SectionHeader";

export function PrivacyPolicy() {
  return (
    <section className="py-16">
      <div className="container-page max-w-4xl">
        <SectionHeader eyebrow="Privacy policy" title="How Shaktipeeth handles personal information" />
        <div className="mt-8 space-y-6 text-lg text-slate-700">
          <p>
            Shaktipeeth collects information submitted through website forms only for clinical trial matching, consortium
            membership review, event registration, and responding to queries.
          </p>
          <p>
            Patient health information is treated as sensitive information. It is used only to help identify relevant clinical
            trial options and support communication with authorized study or navigation teams.
          </p>
          <p>
            The platform requires explicit consent before collecting patient or contact information. You may request correction,
            access, or withdrawal of consent by contacting privacy@shaktipeethtrials.org.
          </p>
          <p>
            Submitted data is stored through the configured Supabase backend. A production deployment should keep encrypted
            transport, secure storage, audited access controls, retention policies, and India-specific legal review in place.
          </p>
        </div>
      </div>
    </section>
  );
}
