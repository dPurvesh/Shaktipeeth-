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
import { SectionHeader } from "../components/SectionHeader";
import { partnerCategories, partnerLogos } from "../data";
import { useEffect, useRef, useState } from "react";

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

function FadeInSection({ children, className = "" }: { children: React.ReactNode, className?: string }) {
  const [isVisible, setIsVisible] = useState(false);
  const domRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    if (domRef.current) observer.observe(domRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={domRef}
      className={`transition-all duration-700 ease-out ${
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function Partners() {
  return (
    <>
      <section className="bg-mist py-16 md:py-24 contrast-surface">
        <div className="container-page">
          <SectionHeader
            eyebrow="Partners & collaborators"
            title="Collaboration across the clinical research ecosystem"
            description="Shaktipeeth works with hospitals, investigators, sponsors, patient advocates, public health leaders, and operational experts to improve trial access in India."
          />
          <p className="mt-5 text-sm md:text-base font-medium text-slate-500 max-w-3xl">
            Shaktipeeth collaborates with and draws expertise from leading institutions across India's oncology and research ecosystem.
          </p>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="container-page">
          <SectionHeader eyebrow="Partner network" title="Logo grid" />
          <FadeInSection className="mt-12 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
            {partnerLogos.map((logo) => (
              <div 
                key={logo} 
                className="contrast-panel group grid h-28 place-items-center rounded-xl border border-slate-200 bg-white text-xl font-black text-navy shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-teal/10 hover:border-teal/50 hover:text-teal"
                aria-label={`${logo} partner institution`}
              >
                <span className="transition-transform duration-300 group-hover:scale-105">{logo}</span>
              </div>
            ))}
          </FadeInSection>
        </div>
      </section>

      <section className="bg-mist py-16 md:py-24 contrast-surface">
        <div className="container-page grid gap-10 lg:grid-cols-[0.8fr_1.2fr] items-start">
          <div className="lg:sticky lg:top-28">
            <SectionHeader eyebrow="Categories" title="Collaboration categories" />
            <p className="mt-5 text-slate-600 font-medium text-lg">
              Our network spans the following types of organizations:
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            {partnerCategories.map((category) => {
              const Icon = getCategoryIcon(category);
              return (
                <article 
                  key={category} 
                  className="contrast-panel group flex flex-col items-start gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md hover:shadow-teal/10 hover:border-teal/30"
                >
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-teal/10 transition-colors group-hover:bg-teal">
                    <Icon className="h-6 w-6 text-teal transition-colors group-hover:text-white" aria-hidden="true" />
                  </div>
                  <h2 className="text-lg font-bold text-navy transition-colors group-hover:text-teal">{category}</h2>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="container-page">
          <div className="relative overflow-hidden rounded-2xl bg-navy p-10 text-white shadow-xl md:p-14 lg:p-16">
            {/* Edge gradient accent */}
            <div className="absolute top-0 left-0 h-full w-2 bg-gradient-to-b from-gold to-teal" aria-hidden="true"></div>
            {/* Background glow effect */}
            <div className="absolute -top-32 -left-32 h-80 w-80 rounded-full bg-gold/10 blur-[80px]" aria-hidden="true"></div>
            
            <div className="relative z-10 grid gap-10 md:grid-cols-[1fr_auto] md:items-center">
              <div>
                <div className="relative inline-block">
                  <div className="absolute inset-0 rounded-full bg-gold/30 blur-xl" aria-hidden="true"></div>
                  <Handshake className="relative h-12 w-12 text-gold" aria-hidden="true" />
                </div>
                <h2 className="mt-6 text-3xl md:text-4xl font-bold">Become a partner</h2>
                <p className="mt-4 max-w-2xl text-lg text-slate-200 leading-relaxed">
                  Collaborate on trial access, capacity building, patient education, or responsible clinical research policy.
                </p>
              </div>
              <Link 
                to="/contact" 
                className="group focus-ring inline-flex w-full md:w-auto items-center justify-center gap-3 rounded-full bg-gold px-8 py-5 text-lg font-bold text-navy shadow-lg transition-all hover:bg-white hover:-translate-y-1 hover:shadow-gold/20"
              >
                Contact Partnership Team
                <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
