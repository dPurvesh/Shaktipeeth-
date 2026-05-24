import { SectionHeader } from "../components/SectionHeader";

export function Terms() {
  return (
    <section className="py-16">
      <div className="container-page max-w-4xl">
        <SectionHeader eyebrow="Terms of use" title="Responsible use of trial information" />
        <div className="mt-8 space-y-6 text-lg text-slate-700">
          <p>
            Information on this website is provided for awareness and navigation. It is not medical advice and should not replace
            consultation with a qualified treating physician.
          </p>
          <p>
            Trial eligibility is determined by approved study protocols, investigator assessment, ethics oversight, and the
            informed consent process. Expressing interest through this website does not guarantee enrollment.
          </p>
          <p>
            Users agree to submit accurate information and to respect the privacy, dignity, and safety of patients, caregivers,
            investigators, and partner organizations.
          </p>
          <p>
            Shaktipeeth may update trial listings, resources, or event details as protocols, regulations, and consortium
            operations evolve.
          </p>
        </div>
      </div>
    </section>
  );
}
