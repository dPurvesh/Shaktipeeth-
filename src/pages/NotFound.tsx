import { Link } from "react-router-dom";

export function NotFound() {
  return (
    <section className="py-20">
      <div className="container-page text-center">
        <p className="text-sm font-bold uppercase tracking-wide text-teal">404</p>
        <h1 className="mt-2 text-4xl font-bold text-navy">Page not found</h1>
        <p className="mx-auto mt-4 max-w-xl text-slate-700">The page you are looking for may have moved or is no longer available.</p>
        <Link to="/" className="focus-ring mt-6 inline-flex rounded-md bg-teal px-5 py-3 font-bold text-white hover:bg-navy">
          Return Home
        </Link>
      </div>
    </section>
  );
}
