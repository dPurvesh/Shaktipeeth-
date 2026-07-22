import { zodResolver } from "@hookform/resolvers/zod";
import { LogIn } from "lucide-react";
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
    <section className="bg-mist flex min-h-[80vh] items-center justify-center py-16 contrast-surface">
      <div className="w-full max-w-md px-4">
        <Link to="/stakeholder-portal" className="mb-6 inline-block text-sm font-semibold text-teal hover:underline">
          &larr; Back
        </Link>
        <form onSubmit={loginForm.handleSubmit(onLogin)} className="contrast-panel rounded-md border border-slate-200 bg-white p-8 shadow-sm" noValidate>
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="rounded-full bg-teal/10 p-3 text-teal">
              <LogIn className="h-8 w-8" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold text-navy">Stakeholder Login</h1>
            <p className="mt-2 text-sm text-slate-600">Enter your registered email and the OTP sent to your phone/email.</p>
          </div>
          
          <div className="mt-8 grid gap-5">
            <label>
              <span className="form-label">Login As</span>
              <select className="form-field" defaultValue="Investigator" {...loginForm.register("role")}>
                <option value="Investigator">Doctor / Investigator</option>
                <option value="Pharma Company">Pharma Company</option>
                <option value="CRO">CRO</option>
                <option value="Patient Advocate">Patient Advocate</option>
              </select>
              {loginForm.formState.errors.role && <p className="form-error">{loginForm.formState.errors.role.message}</p>}
            </label>
            <label>
              <span className="form-label">Email</span>
              <input className="form-field" type="email" placeholder="name@organization.com" {...loginForm.register("email")} />
              {loginForm.formState.errors.email && <p className="form-error">{loginForm.formState.errors.email.message}</p>}
            </label>
            <label>
              <span className="form-label">OTP Code</span>
              <input className="form-field text-center text-lg tracking-widest" type="text" inputMode="numeric" maxLength={6} autoComplete="one-time-code" placeholder="------" {...loginForm.register("otp")} />
              {loginForm.formState.errors.otp && <p className="form-error">{loginForm.formState.errors.otp.message}</p>}
              {import.meta.env.DEV && (
                <p className="mt-2 text-center text-xs font-semibold text-slate-500">Test OTP: 123456</p>
              )}
            </label>
          </div>
          
          <button type="submit" disabled={loginLoading} className="focus-ring mt-8 w-full rounded-md bg-navy px-5 py-3 font-bold text-white hover:bg-teal disabled:cursor-wait disabled:opacity-70">
            {loginLoading ? "Signing in..." : "Login"}
          </button>
        </form>
      </div>
    </section>
  );
}
