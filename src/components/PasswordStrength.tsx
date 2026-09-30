export function PasswordStrength({ password }: { password: string }) {
  if (!password) {
    return (
      <div className="mt-2" aria-live="polite">
        <div className="h-1.5 overflow-hidden rounded-full bg-[#EEEAE0]">
          <div className="h-full w-0 rounded-full bg-[#DED8CB]" />
        </div>
        <p className="mt-1 text-xs text-[#6F7068]">Password strength: Not entered</p>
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
  const width = `${Math.max(score, 1) * 25}%`;

  return (
    <div className="mt-2" aria-live="polite">
      <div className="h-1.5 overflow-hidden rounded-full bg-[#EEEAE0]">
        <div className={`h-full transition-all duration-300 ${colors[Math.max(score - 1, 0)]}`} style={{ width }} />
      </div>
      <p className="mt-1 text-xs font-medium text-[#242522]">
        Security: <span className="text-[#6F7068]">{labels[Math.max(score - 1, 0)]}</span>
      </p>
    </div>
  );
}
