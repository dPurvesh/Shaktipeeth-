import { CheckCircle2, Info, X, AlertCircle } from "lucide-react";
import { useApp } from "../context/AppContext";

export function Toasts() {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 flex w-[calc(100%-2.5rem)] max-w-sm flex-col gap-2.5">
      {toasts.map((toast) => {
        const isError = toast.type === "error";
        const isSuccess = toast.type === "success";
        const Icon = isSuccess ? CheckCircle2 : isError ? AlertCircle : Info;
        return (
          <div
            key={toast.id}
            role={isError ? "alert" : "status"}
            aria-live={isError ? "assertive" : "polite"}
            className="flex items-start gap-3 rounded-xl border border-[#D7E3EC] bg-white p-4 text-[#0B2E59] shadow-sm backdrop-blur-sm transition-all"
          >
            <Icon
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                isError ? "text-[#A64B44]" : isSuccess ? "text-[#008F8A]" : "text-[#A86408]"
              }`}
              aria-hidden="true"
            />
            <p className="flex-1 text-xs font-medium text-[#0B2E59] leading-snug">{toast.message}</p>
            <button
              type="button"
              className="rounded-lg p-1 text-[#5B7083] hover:bg-[#EEF7F8] hover:text-[#0B2E59] focus:outline-none focus:ring-1 focus:ring-[#00A7A0]"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
