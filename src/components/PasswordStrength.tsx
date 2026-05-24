export function PasswordStrength({ password }: { password: string }) {
  if (!password) {
    return (
      <div className="mt-2" aria-live="polite">
        <div className="h-2 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full w-0 rounded-full bg-slate-300" />
        </div>
        <p className="mt-1 text-sm font-semibold text-slate-500">Password strength: Not entered</p>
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
  const colors = ["bg-red-500", "bg-amber-500", "bg-teal", "bg-emerald-700"];
  const width = `${Math.max(score, 1) * 25}%`;

  return (
    <div className="mt-2" aria-live="polite">
      <div className="h-2 overflow-hidden rounded-full bg-slate-200">
        <div className={`h-full ${colors[Math.max(score - 1, 0)]}`} style={{ width }} />
      </div>
      <p className="mt-1 text-sm font-semibold text-slate-700">Password strength: {labels[Math.max(score - 1, 0)]}</p>
    </div>
  );
}
