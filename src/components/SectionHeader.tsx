export function SectionHeader({
  eyebrow,
  title,
  description,
  align = "left",
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
}) {
  return (
    <div className={align === "center" ? "mx-auto max-w-3xl text-center" : "max-w-3xl"}>
      {eyebrow && <p className="mb-2 text-sm font-bold uppercase tracking-wide text-teal">{eyebrow}</p>}
      <h2 className="text-3xl font-bold leading-tight text-navy sm:text-4xl">{title}</h2>
      {description && <p className="mt-4 text-lg text-slate-700">{description}</p>}
    </div>
  );
}
