import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, LogIn, Mail, Microscope, ShieldCheck, UsersRound } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { useApp } from "../context/AppContext";
import { emailSchema, loginPasswordSchema } from "../utils/validation";

import type { Role } from "../types";

const stakeholderLoginSchema = z.object({
  email: emailSchema,
  password: loginPasswordSchema,
  role: z.enum(["Doctor", "Patient Advocate", "Pharma Company", "CRO"]),
});

type StakeholderLoginValues = z.infer<typeof stakeholderLoginSchema>;

export function StakeholderLogin() {
  const { user, login } = useApp();
  const navigate = useNavigate();
  const [loginLoading, setLoginLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const loginForm = useForm<StakeholderLoginValues>({
    resolver: zodResolver(stakeholderLoginSchema),
    mode: "onTouched",
  });

  useEffect(() => {
    if (user?.role === "Doctor") {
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
    await login(values.email, values.password, values.role as Role);
    setLoginLoading(false);
  };

  return (
    <section className="min-h-[calc(100vh-4.75rem)] bg-[#F6F3EC] py-5 lg:py-6 px-4 flex flex-col justify-center">
      <div className="container-page max-w-6xl mx-auto w-full">
        <div className="mb-4">
          <Link
            to="/stakeholder-portal"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6F7068] hover:text-[#242522] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Stakeholder Portal
          </Link>
        </div>

        <div className="grid gap-6 lg:gap-10 lg:grid-cols-12 lg:items-center">
          {/* Left Column: Clean Institutional Panel */}
          <div className="lg:col-span-5 order-2 lg:order-1 flex flex-col justify-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">
              Investigators, CROs &amp; Sponsors
            </p>
            <h1 className="mt-2 font-serif text-2xl sm:text-3xl font-medium tracking-tight leading-tight text-[#242522]">
              Stakeholder &amp; Research Workspace
            </h1>
            <p className="mt-2.5 text-xs sm:text-sm text-[#6F7068] leading-relaxed">
              Coordinate multicenter clinical trials, monitor site recruitment readiness, and collaborate with verified oncology investigators.
            </p>

            <div className="mt-5 grid gap-2.5">
              {[
                { title: "NMR & GCP Verified Access", desc: "Role-gated access for accredited clinicians & sponsors", icon: ShieldCheck },
                { title: "CDSCO Aligned Workflows", desc: "Structured governance & regulatory milestone tracking", icon: Microscope },
                { title: "Multicenter Collaboration", desc: "Direct coordination between hospitals, CROs & advocates", icon: UsersRound },
              ].map((item) => (
                <div
                  key={item.title}
                  className="flex items-start gap-3 rounded-xl border border-[#DED8CB]/80 bg-[#FCFAF6] px-3.5 py-2.5 transition-colors hover:border-[#52685A]/40"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EEEAE0] text-[#52685A] mt-0.5">
                    <item.icon className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-[#242522] leading-snug">{item.title}</h3>
                    <p className="mt-0.5 text-[11px] text-[#6F7068] leading-snug">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 pt-4 border-t border-[#DED8CB]/70 flex items-center justify-between text-xs">
              <span className="text-[#6F7068]">Need institutional access?</span>
              <Link
                to="/stakeholder-portal/verify"
                className="inline-flex items-center gap-1 font-semibold text-[#52685A] hover:underline"
              >
                Apply for Verification
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Right Column: Sign In Card */}
          <div className="lg:col-span-7 order-1 lg:order-2 flex flex-col justify-center w-full">
            <div className="w-full max-w-md mx-auto">
              <form
                onSubmit={loginForm.handleSubmit(onLogin)}
                className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-6 sm:p-7 shadow-sm"
                noValidate
              >
                  <div className="flex items-center gap-3.5 mb-5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEEAE0] text-[#52685A]">
                      <LogIn className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="font-serif text-xl font-medium tracking-tight text-[#242522]">
                        Stakeholder Sign In
                      </h2>
                      <p className="text-xs text-[#6F7068]">Access your institutional oncology workspace</p>
                    </div>
                  </div>

                  <div className="grid gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-[#242522] mb-1">Stakeholder Role</label>
                      <select
                        className="w-full rounded-xl border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                        defaultValue="Doctor"
                        {...loginForm.register("role")}
                      >
                        <option value="Doctor">Doctor / Researcher</option>
                        <option value="Pharma Company">Pharma Company</option>
                        <option value="CRO">CRO</option>
                        <option value="Patient Advocate">Patient Advocate</option>
                      </select>
                      {loginForm.formState.errors.role && (
                        <p className="mt-1 text-[11px] text-[#A64B44]">{loginForm.formState.errors.role.message}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#242522] mb-1">Institutional Email</label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6F7068]/70" aria-hidden="true" />
                        <input
                          className="w-full rounded-xl border border-[#DED8CB] bg-[#FAF8F5] pl-9 pr-3.5 py-2.5 text-xs text-[#242522] placeholder:text-[#6F7068]/60 focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                          type="email"
                          placeholder="investigator@institution.org"
                          {...loginForm.register("email")}
                        />
                      </div>
                      {loginForm.formState.errors.email && (
                        <p className="mt-1 text-[11px] text-[#A64B44]">{loginForm.formState.errors.email.message}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#242522] mb-1">Password</label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6F7068]/70" aria-hidden="true" />
                        <input
                          className="w-full rounded-xl border border-[#DED8CB] bg-[#FAF8F5] pl-9 pr-9 py-2.5 text-xs text-[#242522] placeholder:text-[#6F7068]/60 focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                          type={showPassword ? "text" : "password"}
                          autoComplete="current-password"
                          placeholder="Enter your password"
                          {...loginForm.register("password")}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6F7068] hover:text-[#242522] transition-colors"
                          aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                          {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                      {loginForm.formState.errors.password && (
                        <p className="mt-1 text-[11px] text-[#A64B44]">{loginForm.formState.errors.password.message}</p>
                      )}
                      <p className="mt-2.5 text-center text-[11px] text-[#52685A] bg-[#EEEAE0]/70 py-1 px-2.5 rounded-lg border border-[#DED8CB]/60">
                        Demo Default Password: <span className="font-mono font-semibold">123456</span>
                      </p>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loginLoading}
                    className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#242522] px-5 py-2.5 text-xs font-medium text-[#FCFAF6] hover:bg-[#333530] transition-colors disabled:cursor-wait disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#52685A]/30"
                  >
                    <span>{loginLoading ? "Authenticating Session..." : "Access Workspace"}</span>
                    {!loginLoading && <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
                  </button>

                  <div className="mt-4 border-t border-[#DED8CB]/60 pt-3.5 text-center">
                    <p className="text-xs text-[#6F7068]">
                      New institutional collaborator?{" "}
                      <Link to="/stakeholder-portal/verify" className="font-semibold text-[#52685A] hover:underline">
                        Apply for Verification
                      </Link>
                    </p>
                  </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
