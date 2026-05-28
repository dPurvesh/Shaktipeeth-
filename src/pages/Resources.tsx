import { Download, FileText, Filter } from "lucide-react";
import { useMemo, useState, useEffect } from "react";
import { SectionHeader } from "../components/SectionHeader";

export function Resources() {
  const [category, setCategory] = useState("All");
  const [resources, setResources] = useState<any[]>([]);

  useEffect(() => {
    import("../lib/supabaseApi").then(({ fetchResources }) => {
      fetchResources().then((items) => {
        setResources(items);
      });
    });
  }, []);

  const categories = ["All", ...Array.from(new Set(resources.map((item) => item.category)))];
  const filtered = useMemo(() => resources.filter((item) => category === "All" || item.category === category), [category, resources]);

  return (
    <>
      <section className="bg-mist py-16 contrast-surface">
        <div className="container-page">
          <SectionHeader
            eyebrow="Resources"
            title="Publications, SOPs, training, and patient education"
            description="Downloadable resources support ethical trial delivery, research capacity building, and informed patient participation."
          />
        </div>
      </section>
      <section className="py-16">
        <div className="container-page">
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 font-bold text-slate-700">
              <Filter className="h-5 w-5 text-teal" aria-hidden="true" />
              Filter resources
            </div>
            <select value={category} onChange={(event) => setCategory(event.target.value)} className="form-field max-w-sm" aria-label="Filter resources by category">
              {categories.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((resource) => (
              <article key={resource.title} className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm">
                <FileText className="h-9 w-9 text-teal" aria-hidden="true" />
                <p className="mt-5 text-sm font-bold uppercase tracking-wide text-gold">{resource.category}</p>
                <h2 className="mt-2 text-xl font-bold text-navy">{resource.title}</h2>
                <p className="mt-3 text-slate-700">{resource.description}</p>
                <a
                  href="#"
                  className="focus-ring mt-5 inline-flex items-center gap-2 rounded-md border border-slate-300 px-4 py-3 font-bold text-navy hover:border-teal hover:text-teal"
                  onClick={(event) => event.preventDefault()}
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download {resource.format}
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
