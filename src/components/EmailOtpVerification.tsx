import { ArrowLeft, CheckCircle2, MailCheck, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";

interface EmailOtpVerificationProps {
  email: string;
  title?: string;
  subtitle?: string;
  onVerify?: (code: string) => Promise<void>;
  onResend: () => Promise<void>;
  onBack?: () => void;
  backLabel?: string;
}

const RESEND_COOLDOWN_SECONDS = 60;

export function EmailOtpVerification({
  email,
  title = "Check your email",
  subtitle,
  onResend,
  onBack,
  backLabel = "Use a different email",
}: EmailOtpVerificationProps) {
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);
  const [error, setError] = useState<string | null>(null);
  const [resentNotice, setResentNotice] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((prev) => prev - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const handleResend = async () => {
    if (cooldown > 0 || resending) return;
    setResending(true);
    setError(null);
    setResentNotice(false);
    try {
      await onResend();
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setResentNotice(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resend confirmation email. Please try again.");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-6 sm:p-8 shadow-sm w-full max-w-md mx-auto text-center">
      <div className="flex flex-col items-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEEAE0] text-[#52685A]">
          <MailCheck className="h-6 w-6 stroke-[1.75]" aria-hidden="true" />
        </div>
        <h2 className="mt-4 font-serif text-xl font-medium tracking-tight text-[#242522]">
          {title}
        </h2>
        <p className="mt-1.5 text-xs text-[#6F7068] leading-relaxed max-w-xs">
          {subtitle ?? "We sent a confirmation link to"}
        </p>
        <p className="mt-2 rounded-lg border border-[#DED8CB]/70 bg-[#FAF8F5] px-3 py-1 text-xs font-semibold text-[#242522]">
          {email}
        </p>
        <p className="mt-3 text-xs text-[#6F7068] leading-relaxed max-w-xs">
          Open your inbox and click the confirmation link to activate your account. Check your spam folder if you don&apos;t see it within a minute.
        </p>
      </div>

      {error && (
        <p className="mt-3 text-[11px] font-medium text-[#A64B44]" role="alert">
          {error}
        </p>
      )}

      {resentNotice && !error && (
        <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#52685A]" role="status">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          A new confirmation link has been sent.
        </p>
      )}

      <div className="mt-6 pt-4 border-t border-[#DED8CB]/60 flex flex-col items-center gap-2.5 text-xs">
        <button
          type="button"
          onClick={() => void handleResend()}
          disabled={cooldown > 0 || resending}
          className="inline-flex items-center gap-1.5 font-medium text-[#52685A] transition-colors hover:underline disabled:text-[#6F7068] disabled:no-underline disabled:cursor-not-allowed"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${resending ? "animate-spin" : ""}`} aria-hidden="true" />
          {cooldown > 0 ? `Resend link in ${cooldown}s` : resending ? "Sending..." : "Resend confirmation email"}
        </button>

        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 text-[11px] text-[#6F7068] hover:text-[#242522] transition-colors"
          >
            <ArrowLeft className="h-3 w-3" aria-hidden="true" />
            {backLabel}
          </button>
        )}
      </div>
    </div>
  );
}
