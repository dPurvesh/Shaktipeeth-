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
  password: z.string().min(6, "Password must be at least 6 characters."),
  role: z.enum(["Doctor", "Patient Advocate", "Pharma Company", "CRO"]),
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
    <section className="relative min-h-[85vh] flex items-center justify-center py-16 px-4 bg-[#F5F9FC]">
      <div className="w-full max-w-md">
        <Link
          to="/stakeholder-portal"
          className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-[#5B7083] hover:text-[#0B2E59] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Stakeholder Portal
        </Link>

        <form
          onSubmit={loginForm.handleSubmit(onLogin)}
          className="rounded-2xl border border-[#D7E3EC] bg-white p-8 md:p-10 shadow-sm"
          noValidate
        >
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF7F8] text-[#008F8A]">
              <LogIn className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-serif text-2xl font-medium tracking-tight text-[#0B2E59]">
                Stakeholder Sign In
              </h1>
              <p className="mt-1 text-xs text-[#5B7083]">
                Access your institutional oncology trial workspace
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-4">
            <div>
              <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">
                Stakeholder Role
              </label>
              <select
                className="w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs text-[#0B2E59] focus:border-[#00A7A0] focus:bg-white focus:outline-none transition-colors"
                defaultValue="Doctor"
                {...loginForm.register("role")}
              >
                <option value="Doctor">Doctor / Researcher</option>
                <option value="Pharma Company">Pharma Company</option>
                <option value="CRO">CRO</option>
                <option value="Patient Advocate">Patient Advocate</option>
              </select>
              {loginForm.formState.errors.role && (
                <p className="mt-1 text-xs text-[#A64B44]">{loginForm.formState.errors.role.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">
                Institutional Email Address
              </label>
              <input
                className="w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs text-[#0B2E59] placeholder:text-[#5B7083]/60 focus:border-[#00A7A0] focus:bg-white focus:outline-none transition-colors"
                type="email"
                placeholder="investigator@institution.org"
                {...loginForm.register("email")}
              />
              {loginForm.formState.errors.email && (
                <p className="mt-1 text-xs text-[#A64B44]">{loginForm.formState.errors.email.message}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-[#0B2E59]">
                  Password
                </label>
              </div>
              <input
                className="w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs text-[#0B2E59] placeholder:text-[#5B7083]/60 focus:border-[#00A7A0] focus:bg-white focus:outline-none transition-colors"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your security credential"
                {...loginForm.register("password")}
              />
              {loginForm.formState.errors.password && (
                <p className="mt-1 text-xs text-[#A64B44]">{loginForm.formState.errors.password.message}</p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={loginLoading}
            className="mt-6 w-full rounded-xl bg-[#0B2E59] px-5 py-3 text-xs font-medium text-[#FFFFFF] hover:bg-[#173B5D] transition-colors disabled:cursor-wait disabled:opacity-60 focus:outline-none focus:ring-1 focus:ring-[#00A7A0]"
          >
            {loginLoading ? "Authenticating Session..." : "Access Workspace"}
          </button>

          <div className="mt-6 border-t border-[#D7E3EC]/80 pt-4 text-center">
            <p className="text-xs text-[#5B7083]">
              New institutional collaborator?{" "}
              <Link to="/stakeholder-portal/verify" className="font-medium text-[#008F8A] hover:underline">
                Apply for Verification
              </Link>
            </p>
          </div>
        </form>
      </div>
    </section>
  );
}
