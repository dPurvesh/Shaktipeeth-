import { ArrowRight, CheckCircle2, Loader2, MailWarning, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { supabase } from "../lib/supabase";

export function VerifyEmail() {
  const { resendVerificationCode, showToast } = useApp();
  const [status, setStatus] = useState<"verifying" | "verified" | "error">("verifying");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [emailInput, setEmailInput] = useState("");
  const [resending, setResending] = useState(false);

  useEffect(() => {
    let active = true;

    const confirmFromUrl = async () => {
      if (!supabase) {
        if (active) {
          setStatus("error");
          setErrorMsg("Supabase is not configured in this environment.");
        }
        return;
      }

      try {
        const params = new URLSearchParams(window.location.search);
        const code = params.get("code");

        if (code) {
          const { data, error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
          if (data.user?.email_confirmed_at && active) {
            setStatus("verified");
            return;
          }
        }

        // Hash-based implicit flow is handled automatically by detectSessionInUrl: true
        const { data } = await supabase.auth.getUser();
        if (active && data.user?.email_confirmed_at) {
          setStatus("verified");
        } else if (active) {
          setStatus("error");
          setErrorMsg("This verification link is invalid or has expired. Please request a new confirmation email below.");
        }
      } catch (err) {
        if (active) {
          setStatus("error");
          setErrorMsg(
            err instanceof Error
              ? err.message
              : "Could not verify your email. The link may have expired.",
          );
        }
      }
    };

    void confirmFromUrl();
    return () => {
      active = false;
    };
  }, []);

  const handleResend = async (event: React.FormEvent) => {
    event.preventDefault();
    const clean = emailInput.trim().toLowerCase();
    if (!clean || !clean.includes("@")) {
      showToast("Please enter a valid email address.", "error");
      return;
    }
    setResending(true);
    try {
      await resendVerificationCode(clean);
      setEmailInput("");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not resend confirmation email.", "error");
    } finally {
      setResending(false);
    }
  };

  return (
    <section className="min-h-[calc(100vh-4.75rem)] flex items-center justify-center bg-[#F6F3EC] py-12 px-4">
      <div className="w-full max-w-md rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-7 sm:p-8 shadow-sm text-center">
        {status === "verifying" && (
          <>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEEAE0] text-[#52685A]">
              <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
            </div>
            <h1 className="mt-4 font-serif text-xl font-medium text-[#242522]">
              Verifying your email...
            </h1>
            <p className="mt-1.5 text-xs text-[#6F7068]">
              Please wait a moment while we confirm your address.
            </p>
          </>
        )}

        {status === "verified" && (
          <>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#EAEFEA] text-[#52685A]">
              <CheckCircle2 className="h-6 w-6 stroke-[1.75]" aria-hidden="true" />
            </div>
            <h1 className="mt-4 font-serif text-xl font-medium text-[#242522]">
              Email Verified
            </h1>
            <p className="mt-2 text-xs text-[#6F7068] leading-relaxed">
              Your email address has been confirmed. You can now sign in and access your Shaktipeeth portal.
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <Link
                to="/patient-portal"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#242522] px-5 py-2.5 text-xs font-medium text-[#FCFAF6] transition-colors hover:bg-[#333530]"
              >
                <span>Go to Patient Portal</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                to="/stakeholder-portal/login"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#DED8CB] bg-[#FAF8F5] px-5 py-2.5 text-xs font-medium text-[#242522] transition-colors hover:bg-[#EEEAE0]"
              >
                <span>Stakeholder Sign In</span>
              </Link>
            </div>
          </>
        )}

        {status === "error" && (
          <>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#FBF0EF] text-[#A64B44]">
              <MailWarning className="h-6 w-6 stroke-[1.75]" aria-hidden="true" />
            </div>
            <h1 className="mt-4 font-serif text-xl font-medium text-[#242522]">
              Verification Link Expired
            </h1>
            <p className="mt-2 text-xs text-[#6F7068] leading-relaxed">
              {errorMsg}
            </p>

            <form onSubmit={handleResend} className="mt-5 space-y-3 text-left">
              <input
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="Enter your registered email"
                className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] placeholder:text-[#8C9087] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15"
              />
              <button
                type="submit"
                disabled={resending}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#242522] px-5 py-2.5 text-xs font-medium text-[#FCFAF6] transition-colors hover:bg-[#333530] disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${resending ? "animate-spin" : ""}`} aria-hidden="true" />
                <span>{resending ? "Sending..." : "Resend Verification Email"}</span>
              </button>
            </form>
          </>
        )}
      </div>
    </section>
  );
}
