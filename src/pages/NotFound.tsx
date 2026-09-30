import { Link } from "react-router-dom";
import { FileQuestion } from "lucide-react";

export function NotFound() {
  return (
    <section className="min-h-[70vh] flex items-center justify-center py-20 px-4 bg-[#F6F3EC]">
      <div className="container-page max-w-md text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEEAE0] text-[#52685A]">
          <FileQuestion className="h-7 w-7 stroke-[1.5]" />
        </div>
        <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-[#52685A]">Error 404</p>
        <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight text-[#242522]">Document Not Found</h1>
        <p className="mx-auto mt-3 max-w-sm text-xs text-[#6F7068] leading-relaxed">
          The requested clinical trial protocol, resource file, or portal endpoint does not exist or may have been relocated.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex rounded-xl bg-[#242522] px-6 py-2.5 text-xs font-medium text-[#FCFAF6] hover:bg-[#333530] transition-colors"
        >
          Return to Consortium Home
        </Link>
      </div>
    </section>
  );
}
