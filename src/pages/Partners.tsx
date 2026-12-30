import { 
  ArrowRight, 
  Building2, 
  Handshake, 
  GraduationCap, 
  FlaskConical, 
  ClipboardList, 
  HeartHandshake, 
  Landmark 
} from "lucide-react";
import { Link } from "react-router-dom";
import { partnerCategories } from "../data";

const getCategoryIcon = (category: string) => {
  switch (category) {
    case "Academic Medical Centers":
    case "Academic Cancer Centers":
      return GraduationCap;
    case "Regional Cancer Hospitals":
    case "Hospital Networks":
      return Building2;
    case "Biotechnology & Trial Sponsors":
    case "Biotechnology Innovators":
      return FlaskConical;
    case "Clinical Operations (CROs)":
    case "Clinical Operations Partners":
      return ClipboardList;
    case "Patient Advocacy Organizations":
    case "Patient Advocacy Groups":
      return HeartHandshake;
    case "Ethics & Regulatory Bodies":
    case "Policy and Public Health Forums":
      return Landmark;
    default:
      return Building2;
  }
};

export function Partners() {
  return (
    <div className="space-y-16 sm:space-y-20 pb-20">
      {/* ── Page Header ── */}
      <section className="pt-8 sm:pt-14 border-b border-[#D7E3EC] pb-10">
        <div className="container-page max-w-4xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#008F8A]">
            Ecosystem Network
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#0B2E59] sm:text-4xl">
            Partners & Institutional Collaborators
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#42576A] leading-relaxed max-w-2xl">
            A collaborative network uniting academic medical centers, regional cancer hospitals, clinical trial sponsors, and patient advocacy foundations across India.
          </p>
        </div>
      </section>

      {/* ── Network Collaboration Model ── */}
      <section className="container-page">
        <div className="max-w-2xl mb-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#008F8A]">Network Model</p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#0B2E59]">
            Building India's Collaborative Research Network
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-[#42576A] leading-relaxed">
            We are developing collaborative relationships with leading public and private institutions across the country to bring trial opportunities closer to where patients live.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {partnerCategories.map((category) => {
            const Icon = getCategoryIcon(category);
            return (
              <article key={category} className="card-warm p-6 flex flex-col justify-between">
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E4F8F6] text-[#008F8A] mb-4">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-bold text-[#0B2E59]">{category}</h3>
                  <p className="mt-2 text-xs sm:text-sm text-[#42576A] leading-relaxed">
                    Engaging with institutions in this vertical to standardize study feasibility, ethical reviews, and patient access.
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* ── Collaboration Framework ── */}
      <section className="container-page">
        <div className="rounded-2xl border border-[#D7E3EC] bg-white p-8 sm:p-12 shadow-subtle">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] items-start">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#008F8A]">Standards & Alignment</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0B2E59]">
                How We Collaborate
              </h2>
              <p className="mt-3 text-xs sm:text-sm text-[#42576A] leading-relaxed">
                Every institutional partnership is structured to protect patient safety, maintain rigorous scientific ethics, and accelerate clinical access.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[#D7E3EC] bg-[#F5F9FC] p-5">
                <h4 className="text-xs font-bold text-[#0B2E59] uppercase tracking-wider">Standard Operating Procedures</h4>
                <p className="mt-1 text-xs text-[#42576A] leading-relaxed">Shared templates for site readiness, adverse event reporting, and patient consent.</p>
              </div>
              <div className="rounded-xl border border-[#D7E3EC] bg-[#F5F9FC] p-5">
                <h4 className="text-xs font-bold text-[#0B2E59] uppercase tracking-wider">Ethics Alignment</h4>
                <p className="mt-1 text-xs text-[#42576A] leading-relaxed">Support for Institutional Ethics Committees (IECs) ensuring prompt, thorough review.</p>
              </div>
              <div className="rounded-xl border border-[#D7E3EC] bg-[#F5F9FC] p-5">
                <h4 className="text-xs font-bold text-[#0B2E59] uppercase tracking-wider">Patient Navigation</h4>
                <p className="mt-1 text-xs text-[#42576A] leading-relaxed">Connecting pre-screened patients directly to accredited hospital trial sites.</p>
              </div>
              <div className="rounded-xl border border-[#D7E3EC] bg-[#F5F9FC] p-5">
                <h4 className="text-xs font-bold text-[#0B2E59] uppercase tracking-wider">GCP Training</h4>
                <p className="mt-1 text-xs text-[#42576A] leading-relaxed">Workshops and modules for clinical trial staff and principal investigators.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="container-page">
        <div className="rounded-2xl border border-[#D7E3EC] bg-white p-8 sm:p-12 shadow-subtle">
          <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E4F8F6] text-[#008F8A] mb-3">
                <Handshake className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="text-2xl font-bold text-[#0B2E59]">Partner with the Consortium</h2>
              <p className="mt-2 text-xs sm:text-sm text-[#42576A] max-w-xl leading-relaxed">
                Connect with our partnership committee to explore trial site onboarding, investigator credentialing, or sponsor collaborative research.
              </p>
            </div>
            <Link
              to="/express-interest"
              className="focus-ring inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B2E59] px-6 py-3.5 text-xs font-semibold tracking-wide text-[#FFFFFF] shadow-subtle transition-all duration-150 hover:bg-[#173B5D]"
            >
              <span>Express Interest</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
