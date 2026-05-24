import { ArrowRight, Building2, Handshake } from "lucide-react";
import { Link } from "react-router-dom";
import { SectionHeader } from "../components/SectionHeader";
import { partnerCategories, partnerLogos } from "../data";

export function Partners() {
  return (
    <>
      <section className="bg-mist py-16 contrast-surface">
        <div className="container-page">
          <SectionHeader
            eyebrow="Partners & collaborators"
            title="Collaboration across the clinical research ecosystem"
            description="Shaktipeeth works with hospitals, investigators, sponsors, patient advocates, public health leaders, and operational experts to improve trial access in India."
          />
        </div>
      </section>
      <section className="py-16">
        <div className="container-page">
          <SectionHeader eyebrow="Partner network" title="Logo grid" />
          <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {partnerLogos.map((logo) => (
              <div key={logo} className="contrast-panel grid h-28 place-items-center rounded-md border border-slate-200 bg-white text-xl font-black text-navy shadow-sm">
                {logo}
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="bg-mist py-16 contrast-surface">
        <div className="container-page grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
          <SectionHeader eyebrow="Categories" title="Collaboration categories" />
          <div className="grid gap-4 md:grid-cols-2">
            {partnerCategories.map((category) => (
              <article key={category} className="contrast-panel flex items-center gap-4 rounded-md border border-slate-200 bg-white p-5 shadow-sm">
                <Building2 className="h-7 w-7 text-teal" aria-hidden="true" />
                <h2 className="text-lg font-bold text-navy">{category}</h2>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="py-16">
        <div className="container-page">
          <div className="rounded-md bg-navy p-8 text-white shadow-soft md:p-10">
            <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
              <div>
                <Handshake className="h-9 w-9 text-gold" aria-hidden="true" />
                <h2 className="mt-4 text-3xl font-bold">Become a partner</h2>
                <p className="mt-3 max-w-3xl text-slate-200">
                  Collaborate on trial access, capacity building, patient education, or responsible clinical research policy.
                </p>
              </div>
              <Link to="/contact" className="focus-ring inline-flex items-center justify-center gap-2 rounded-md bg-gold px-6 py-4 font-bold text-navy hover:bg-white">
                Contact Partnership Team
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
