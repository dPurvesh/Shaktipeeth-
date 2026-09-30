import { SearchX } from "lucide-react";

export function EmptyState({ title, message }: { title: string; message: string }) {
  return (
    <div className="rounded-xl border border-dashed border-[#DED8CB] bg-[#FCFAF6] p-10 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EEEAE0]/70 text-[#52685A]">
        <SearchX className="h-6 w-6 stroke-[1.5]" aria-hidden="true" />
      </div>
      <h3 className="mt-4 font-serif text-lg font-medium text-[#242522]">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-[#6F7068] leading-relaxed">{message}</p>
    </div>
  );
}
