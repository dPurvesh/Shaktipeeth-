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
import { partnerCategories, partnerLogos } from "../data";

const getCategoryIcon = (category: string) => {
  switch (category) {
    case "Academic Cancer Centers": return GraduationCap;
    case "Hospital Networks": return Building2;
    case "Biotechnology Innovators": return FlaskConical;
    case "Clinical Operations Partners": return ClipboardList;
    case "Patient Advocacy Groups": return HeartHandshake;
    case "Policy and Public Health Forums": return Landmark;
    default: return Building2;
  }
};

export function Partners() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-navy py-20">
        <div className="absolute inset-0 bg-gradient-to-br from-navy via-[#0e3a5e] to-teal/30" />
        <div className="absolute bottom-10 right-1/4 w-80 h-80 bg-gold/10 rounded-full blur-[100px]" />
        <div className="container-page relative z-10 max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-widest text-emerald-300">Partners & Collaborators</p>
          <h1 className="mt-4 text-4xl font-extrabold text-white sm:text-5xl leading-tight">Our Network</h1>
          <p className="mt-4 text-lg text-slate-300">
            Hospitals, investigators, sponsors, patient advocates, and operational experts improving trial access across India.
          </p>
        </div>
      </section>

      {/* Logo Grid */}
      <section className="py-20">
        <div className="container-page">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-bold uppercase tracking-widest text-teal">Partner network</p>
            <h2 className="mt-3 text-4xl font-extrabold text-navy">Trusted Institutions</h2>
          </div>
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
            {partnerLogos.map((logo) => (
              <div 
                key={logo} 
                className="group grid h-28 place-items-center rounded-2xl border border-slate-100 bg-white text-xl font-black text-navy shadow-sm transition-all duration-300 hover:-translate-y-2 hover:shadow-xl hover:border-teal/30 hover:text-teal"
                aria-label={`${logo} partner institution`}
              >
                <span className="transition-transform duration-300 group-hover:scale-110">{logo}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-20 bg-gradient-to-b from-slate-50 to-white">
        <div className="container-page grid gap-10 lg:grid-cols-[0.8fr_1.2fr] items-start">
          <div className="lg:sticky lg:top-28">
            <p className="text-sm font-bold uppercase tracking-widest text-teal">Categories</p>
            <h2 className="mt-3 text-3xl font-extrabold text-navy">Collaboration Types</h2>
            <p className="mt-4 text-slate-600">Our network spans these key organizational types.</p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            {partnerCategories.map((category) => {
              const Icon = getCategoryIcon(category);
              return (
                <article 
                  key={category} 
                  className="group flex flex-col items-start gap-4 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-2 hover:shadow-xl hover:border-teal/30"
                >
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-teal to-emerald-500 text-white shadow-md shadow-teal/20 transition-transform group-hover:scale-110">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h2 className="text-lg font-bold text-navy">{category}</h2>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="container-page">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-navy via-[#0e3a5e] to-teal p-10 md:p-14 shadow-2xl">
            <div className="absolute top-0 right-0 w-72 h-72 bg-teal/20 rounded-full blur-[80px]" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-gold/15 rounded-full blur-[60px]" />
            <div className="relative z-10 grid gap-8 md:grid-cols-[1fr_auto] md:items-center">
              <div>
                <Handshake className="h-10 w-10 text-gold" aria-hidden="true" />
                <h2 className="mt-4 text-3xl font-extrabold text-white">Become a Partner</h2>
                <p className="mt-3 text-slate-300 max-w-xl">
                  Collaborate on trial access, capacity building, and responsible research policy.
                </p>
              </div>
              <Link 
                to="/contact" 
                className="group focus-ring inline-flex items-center justify-center gap-2 rounded-xl bg-gold px-8 py-4 text-lg font-bold text-navy shadow-lg transition-all hover:bg-white hover:-translate-y-0.5"
              >
                Contact Us
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
