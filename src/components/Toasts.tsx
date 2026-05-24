import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import { useApp } from "../context/AppContext";

export function Toasts() {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-3" aria-live="polite">
      {toasts.map((toast) => {
        const Icon = toast.type === "success" ? CheckCircle2 : toast.type === "error" ? XCircle : Info;
        return (
          <div key={toast.id} className="rounded-md border border-slate-200 bg-white p-4 text-slate-900 shadow-soft">
            <div className="flex items-start gap-3">
              <Icon className={`mt-0.5 h-5 w-5 ${toast.type === "error" ? "text-red-600" : "text-teal"}`} aria-hidden="true" />
              <p className="flex-1 text-sm font-semibold">{toast.message}</p>
              <button
                type="button"
                className="focus-ring rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
