import { SearchX } from "lucide-react";

export function EmptyState({ title, message }: { title: string; message: string }) {
  return (
    <div className="contrast-panel rounded-md border border-dashed border-slate-300 bg-white p-8 text-center">
      <SearchX className="mx-auto h-12 w-12 text-teal" aria-hidden="true" />
      <h3 className="mt-4 text-xl font-bold text-navy">{title}</h3>
      <p className="mx-auto mt-2 max-w-xl text-slate-700">{message}</p>
    </div>
  );
}
