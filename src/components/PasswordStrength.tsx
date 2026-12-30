import { useTranslation } from "react-i18next";

export function PasswordStrength({ password }: { password: string }) {
  const { t } = useTranslation();

  if (!password) {
    return (
      <div className="mt-2" aria-live="polite">
        <div className="h-1.5 overflow-hidden rounded-full bg-[#EEF7F8]">
          <div className="h-full w-0 rounded-full bg-[#D7E3EC]" />
        </div>
        <p className="mt-1 text-xs text-[#5B7083]">
          {t("Password strength")}: {t("Not entered")}
        </p>
      </div>
    );
  }

  const checks = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ];
  const score = checks.filter(Boolean).length;
  const labels = ["Weak", "Fair", "Good", "Strong"] as const;
  const colors = ["bg-[#A64B44]", "bg-[#F0A31A]", "bg-[#00A7A0]", "bg-[#3D5244]"];
  const width = `${Math.max(score, 1) * 25}%`;
  const level = labels[Math.max(score - 1, 0)];

  return (
    <div className="mt-2" aria-live="polite">
      <div className="h-1.5 overflow-hidden rounded-full bg-[#EEF7F8]">
        <div className={`h-full transition-all duration-300 ${colors[Math.max(score - 1, 0)]}`} style={{ width }} />
      </div>
      <p className="mt-1 text-xs font-medium text-[#0B2E59]">
        {t("Password strength")}: <span className="text-[#5B7083]">{t(level)}</span>
      </p>
    </div>
  );
}
