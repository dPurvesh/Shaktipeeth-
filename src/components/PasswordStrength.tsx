export function PasswordStrength({ password }: { password: string }) {
  if (!password) {
    return (
      <div className="mt-1.5 flex items-center gap-2.5" aria-live="polite">
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-[#EEEAE0]">
          <div className="h-full w-0 rounded-full bg-[#DED8CB]" />
        </div>
        <span className="shrink-0 text-[10px] font-medium text-[#6F7068]">Not entered</span>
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
  const labels = ["Weak", "Fair", "Good", "Strong"];
  const colors = ["bg-[#A64B44]", "bg-[#B88648]", "bg-[#52685A]", "bg-[#3D5244]"];
  const textColors = ["text-[#A64B44]", "text-[#B88648]", "text-[#52685A]", "text-[#3D5244]"];
  const idx = Math.max(score - 1, 0);
  const width = `${Math.max(score, 1) * 25}%`;

  return (
    <div className="mt-1.5 flex items-center gap-2.5" aria-live="polite">
      <div className="h-1 flex-1 overflow-hidden rounded-full bg-[#EEEAE0]">
        <div className={`h-full rounded-full transition-all duration-300 ${colors[idx]}`} style={{ width }} />
      </div>
      <span className={`shrink-0 text-[10px] font-semibold ${textColors[idx]}`}>
        {labels[idx]}
      </span>
    </div>
  );
}
