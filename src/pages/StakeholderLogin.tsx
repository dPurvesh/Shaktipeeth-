import { zodResolver } from "@hookform/resolvers/zod";
import { LogIn, ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { useApp } from "../context/AppContext";

import type { Role } from "../types";

const stakeholderLoginSchema = z.object({
  email: z.string().email("Please enter a valid email."),
  otp: z.string().length(6, "OTP must be exactly 6 digits."),
  role: z.enum(["Investigator", "Patient Advocate", "Pharma Company", "CRO"]),
});

type StakeholderLoginValues = z.infer<typeof stakeholderLoginSchema>;

export function StakeholderLogin() {
  const { user, login } = useApp();
  const navigate = useNavigate();
  const [loginLoading, setLoginLoading] = useState(false);

  const loginForm = useForm<StakeholderLoginValues>({
    resolver: zodResolver(stakeholderLoginSchema),
  });

  useEffect(() => {
    if (user?.role === "Investigator") {
      navigate("/doctor-dashboard", { replace: true });
    } else if (user?.role === "Patient Advocate") {
      navigate("/advocate-dashboard", { replace: true });
    } else if (user?.role === "CRO") {
      navigate("/cro-dashboard", { replace: true });
    } else if (user?.role === "Pharma Company") {
      navigate("/pharma-dashboard", { replace: true });
    }
  }, [user?.role, navigate]);

  const onLogin = async (values: StakeholderLoginValues) => {
    setLoginLoading(true);
    await login(values.email, values.otp, values.role as Role);
    setLoginLoading(false);
  };

  return (
    <section className="relative min-h-[85vh] flex items-center justify-center py-20 bg-slate-50">
      <div className="absolute inset-0 bg-gradient-to-br from-navy via-[#0e3a5e] to-teal/30" />
      <div className="absolute top-10 right-1/4 w-80 h-80 bg-teal/15 rounded-full blur-[100px]" />
      
      <div className="w-full max-w-md px-4 relative z-10">
        <Link to="/stakeholder-portal" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-white/70 hover:text-white transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back to Portal
        </Link>
        <form onSubmit={loginForm.handleSubmit(onLogin)} className="rounded-3xl border border-white/10 bg-white/95 backdrop-blur-xl p-8 md:p-10 shadow-2xl" noValidate>
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-teal to-emerald-500 text-white shadow-lg shadow-teal/20">
              <LogIn className="h-8 w-8" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-navy">Stakeholder Login</h1>
              <p className="mt-2 text-sm text-slate-500 font-medium">Access your collaborative workspace.</p>
            </div>
          </div>
          
          <div className="mt-8 grid gap-5">
            <label>
              <span className="form-label text-xs uppercase tracking-widest text-slate-400">Login As</span>
              <select className="form-field rounded-xl bg-slate-50 border-slate-200 focus:bg-white" defaultValue="Investigator" {...loginForm.register("role")}>
                <option value="Investigator">Doctor / Investigator</option>
                <option value="Pharma Company">Pharma Company</option>
                <option value="CRO">CRO</option>
                <option value="Patient Advocate">Patient Advocate</option>
              </select>
              {loginForm.formState.errors.role && <p className="form-error">{loginForm.formState.errors.role.message}</p>}
            </label>
            <label>
              <span className="form-label text-xs uppercase tracking-widest text-slate-400">Email</span>
              <input className="form-field rounded-xl bg-slate-50 border-slate-200 focus:bg-white" type="email" placeholder="name@organization.com" {...loginForm.register("email")} />
              {loginForm.formState.errors.email && <p className="form-error">{loginForm.formState.errors.email.message}</p>}
            </label>
            <label>
              <span className="form-label text-xs uppercase tracking-widest text-slate-400">OTP Code</span>
              <input className="form-field rounded-xl bg-slate-50 border-slate-200 focus:bg-white text-center text-xl tracking-widest font-mono" type="text" inputMode="numeric" maxLength={6} autoComplete="one-time-code" placeholder="------" {...loginForm.register("otp")} />
              {loginForm.formState.errors.otp && <p className="form-error">{loginForm.formState.errors.otp.message}</p>}
              {import.meta.env.DEV && (
                <p className="mt-3 text-center text-xs font-semibold text-teal bg-teal/10 py-1.5 rounded-lg border border-teal/20">Test OTP: 123456</p>
              )}
            </label>
          </div>
          
          <button type="submit" disabled={loginLoading} className="focus-ring mt-8 w-full rounded-xl bg-navy px-5 py-4 font-bold text-white shadow-lg transition-all hover:bg-teal hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-70">
            {loginLoading ? "Signing in..." : "Login to Workspace"}
          </button>
        </form>
      </div>
    </section>
  );
}
