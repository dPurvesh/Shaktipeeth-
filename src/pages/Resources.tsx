import { Download, FileText, Filter } from "lucide-react";
import { useMemo, useState, useEffect } from "react";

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
      {/* Hero */}
      <section className="relative overflow-hidden bg-navy py-20">
        <div className="absolute inset-0 bg-gradient-to-br from-navy via-[#0e3a5e] to-teal/30" />
        <div className="absolute top-10 left-1/3 w-72 h-72 bg-teal/15 rounded-full blur-[100px]" />
        <div className="container-page relative z-10 max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-widest text-emerald-300">Resources</p>
          <h1 className="mt-4 text-4xl font-extrabold text-white sm:text-5xl leading-tight">Publications & Training</h1>
          <p className="mt-4 text-lg text-slate-300">
            SOPs, patient education, and research capacity building materials.
          </p>
        </div>
      </section>

      {/* Resources Grid */}
      <section className="py-20">
        <div className="container-page">
          <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 font-semibold text-slate-500">
              <Filter className="h-5 w-5 text-teal" aria-hidden="true" />
              Filter by category
            </div>
            <select value={category} onChange={(event) => setCategory(event.target.value)} className="form-field max-w-sm rounded-xl" aria-label="Filter resources by category">
              {categories.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((resource) => (
              <article key={resource.title} className="group rounded-2xl border border-slate-100 bg-white p-7 shadow-sm transition-all duration-300 hover:-translate-y-2 hover:shadow-xl hover:border-teal/30">
                <div className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-teal to-emerald-500 text-white shadow-md shadow-teal/20">
                  <FileText className="h-6 w-6" aria-hidden="true" />
                </div>
                <p className="mt-5 text-xs font-bold uppercase tracking-widest text-gold">{resource.category}</p>
                <h2 className="mt-2 text-lg font-bold text-navy">{resource.title}</h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{resource.description}</p>
                <button
                  type="button"
                  className="focus-ring mt-5 inline-flex items-center gap-2 rounded-xl border border-slate-100 px-4 py-2.5 text-sm font-semibold text-navy transition-all hover:border-teal/30 hover:text-teal hover:shadow-sm"
                  onClick={() => {
                    const blob = new Blob([`Shaktipeeth Consortium Resource: ${resource.title}\nCategory: ${resource.category}\nDescription: ${resource.description}`], { type: "text/plain" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `${resource.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.txt`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download {resource.format}
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
