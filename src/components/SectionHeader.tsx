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
      {eyebrow && (
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#52685A]">
          {eyebrow}
        </p>
      )}
      <h2 className="font-serif text-3xl font-medium tracking-tight text-[#242522] sm:text-4xl">
        {title}
      </h2>
      {description && (
        <p className="mt-3 text-base text-[#6F7068] leading-relaxed">
          {description}
        </p>
      )}
    </div>
  );
}
