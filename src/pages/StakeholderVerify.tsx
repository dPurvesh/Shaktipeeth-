import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, BadgeCheck, Building2, CheckCircle2, FlaskConical, HeartHandshake, Link2, Send, Stethoscope, Upload, X } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { z } from "zod";
import { DataNotice } from "../components/DataNotice";
import { EmailOtpVerification } from "../components/EmailOtpVerification";
import { SearchableSelect } from "../components/SearchableSelect";
import { useApp } from "../context/AppContext";
import { uploadAnonymousDocument } from "../lib/supabaseApi";
import { indianStates } from "../constants/indianStates";
import { citySchema, emailSchema, nameSchema, phoneSchema } from "../utils/validation";

const stateMedicalCouncils: Record<string, string> = {
  "Andhra Pradesh": "APMC (Andhra Pradesh Medical Council)",
  "Arunachal Pradesh": "APMC (Arunachal Pradesh Medical Council)",
  "Assam": "AMC (Assam Medical Council)",
  "Bihar": "BMC (Bihar Medical Council)",
  "Chhattisgarh": "CGMC (Chhattisgarh Medical Council)",
  "Goa": "GMC (Goa Medical Council)",
  "Gujarat": "GMC (Gujarat Medical Council)",
  "Haryana": "HMC (Haryana Medical Council)",
  "Himachal Pradesh": "HPMC (Himachal Pradesh Medical Council)",
  "Jharkhand": "JMC (Jharkhand Medical Council)",
  "Karnataka": "KMC (Karnataka Medical Council)",
  "Kerala": "TCMC (Travancore-Cochin Medical Council)",
  "Madhya Pradesh": "MPMCO (Madhya Pradesh Medical Council)",
  "Maharashtra": "MMC (Maharashtra Medical Council)",
  "Manipur": "MMC (Manipur Medical Council)",
  "Meghalaya": "MMC (Meghalaya Medical Council)",
  "Mizoram": "MMC (Mizoram Medical Council)",
  "Nagaland": "NMC (Nagaland Medical Council)",
  "Odisha": "OCMR (Odisha Council of Medical Registration)",
  "Punjab": "PMC (Punjab Medical Council)",
  "Rajasthan": "RMC (Rajasthan Medical Council)",
  "Sikkim": "SMC (Sikkim Medical Council)",
  "Tamil Nadu": "TNMC (Tamil Nadu Medical Council)",
  "Telangana": "TSMC (Telangana State Medical Council)",
  "Tripura": "TSMC (Tripura State Medical Council)",
  "Uttar Pradesh": "UPMC (Uttar Pradesh Medical Council)",
  "Uttarakhand": "UKMC (Uttarakhand Medical Council)",
  "West Bengal": "WBMC (West Bengal Medical Council)",
  "Andaman and Nicobar Islands": "WBMC (Under West Bengal Medical Council)",
  "Chandigarh": "CMC (Chandigarh Medical Council)",
  "Dadra and Nagar Haveli and Daman and Diu": "GMC / MMC (Under Gujarat or Maharashtra)",
  "Delhi": "DMC (Delhi Medical Council)",
  "Jammu and Kashmir": "JKMC (Jammu and Kashmir Medical Council)",
  "Ladakh": "JKMC (Under Jammu and Kashmir Medical Council)",
  "Lakshadweep": "TCMC (Under Kerala Travancore-Cochin Medical Council)",
  "Puducherry": "PMC (Puducherry Medical Council)",
};

const verificationSchema = z.object({
  roleType: z.enum(["Doctor / Investigator", "Pharma Company", "CRO", "Patient Advocate"]),
  doctorName: nameSchema("Full name"),
  hospitalName: z.string().trim().min(2, "Please enter the hospital or institution."),
  email: emailSchema,
  phone: phoneSchema,
  city: citySchema,
  state: z.string().min(2, "Please select a state."),
  specialization: z.string().optional().or(z.literal("")),
  verificationId: z.string().trim().min(4, "Please enter the required verification ID."),
  verificationType: z.enum(["link", "upload"]),
  verificationLink: z.string().optional(),
  verificationDocument: z.string().optional(),
  message: z.string().trim().min(10, "Please add a short note for the admin team."),
  consent: z.boolean().refine(Boolean, "Consent is required for verification review."),
}).superRefine((data, ctx) => {
  if (data.roleType === "Doctor / Investigator" && (!data.specialization || data.specialization.trim().length < 2)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Please enter specialization or therapeutic area.",
      path: ["specialization"]
    });
  }
  
  if (data.verificationType === "link") {
    const link = (data.verificationLink || "").trim();
    const isValidUrl = /^https?:\/\/.+\..+/.test(link);
    if (!isValidUrl) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please enter a valid URL starting with http:// or https://.",
        path: ["verificationLink"]
      });
    }
  }
  if (data.verificationType === "upload" && !data.verificationDocument) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Please upload a document.",
      path: ["verificationDocument"]
    });
  }
});

type VerificationValues = z.infer<typeof verificationSchema>;

export function StakeholderVerify() {
  const { submitStakeholderVerification, submitAdvocateVerification, verifyEmailCode, resendVerificationCode } = useApp();
  const [verificationLoading, setVerificationLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [selectedFileObj, setSelectedFileObj] = useState<File | null>(null);

  const verificationForm = useForm<VerificationValues>({
    resolver: zodResolver(verificationSchema),
    mode: "onTouched",
    defaultValues: {
      roleType: "Doctor / Investigator",
      verificationType: "link",
      state: "",
      consent: false,
    },
  });
  
  const selectedRole = verificationForm.watch("roleType");
  const verificationType = verificationForm.watch("verificationType");
  const selectedState = verificationForm.watch("state");
  
  const doctorVerificationLabel = selectedState && stateMedicalCouncils[selectedState] 
    ? `${stateMedicalCouncils[selectedState]} Number` 
    : "NMR Number";

  const verificationLabel =
    selectedRole === "Doctor / Investigator"
      ? doctorVerificationLabel
      : selectedRole === "Pharma Company"
        ? "Manufacturing License Number"
        : selectedRole === "Patient Advocate"
          ? "Certification / Credential Number"
          : "CRO Registration Number / Clinical Trial Registration ID";

  const onVerification = async (values: VerificationValues) => {
    setVerificationLoading(true);
    let result = { ok: false, needsEmailVerification: false };

    if (values.verificationType === "upload" && selectedFileObj) {
      try {
        const uploadedUrl = await uploadAnonymousDocument(selectedFileObj);
        values.verificationDocument = uploadedUrl;
      } catch (err) {
        console.warn("Upload failed", err);
      }
    }
    
    if (values.roleType === "Patient Advocate") {
      result = await submitAdvocateVerification({
        advocateName: values.doctorName,
        organization: values.hospitalName,
        email: values.email,
        phone: values.phone,
        city: values.city,
        state: values.state,
        specialization: values.specialization || "N/A",
        certificationId: values.verificationId,
        verificationLink: values.verificationLink,
        verificationDocument: values.verificationDocument,
        message: values.message,
        consent: values.consent,
      });
    } else {
      result = await submitStakeholderVerification(values as any);
    }
    
    if (result.ok) {
      if (result.needsEmailVerification) {
        setPendingVerificationEmail(values.email);
      } else {
        setIsSuccess(true);
      }
    }
    setVerificationLoading(false);
  };

  if (pendingVerificationEmail) {
    return (
      <section className="relative min-h-[calc(100vh-4.75rem)] flex items-center justify-center py-12 px-4 bg-[#F6F3EC]">
        <EmailOtpVerification
          email={pendingVerificationEmail}
          title="Check your institutional email"
          subtitle="We sent a confirmation link to verify your dossier email:"
          onResend={async () => {
            await resendVerificationCode(pendingVerificationEmail);
          }}
          onBack={() => setPendingVerificationEmail(null)}
          backLabel="Return to verification form"
        />
      </section>
    );
  }

  if (isSuccess) {
    return (
      <section className="relative min-h-[85vh] flex items-center justify-center py-20 px-4 bg-[#F6F3EC]">
        <div className="w-full max-w-xl text-center">
          <div className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-10 md:p-12 shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#EEEAE0] text-[#52685A]">
              <BadgeCheck className="h-7 w-7 stroke-[1.75]" aria-hidden="true" />
            </div>
            <h1 className="mt-5 font-serif text-2xl md:text-3xl font-medium tracking-tight text-[#242522]">
              Credential Dossier Submitted
            </h1>
            <p className="mt-3 text-sm text-[#6F7068] leading-relaxed max-w-md mx-auto">
              Your verification credentials have been transmitted to the Shaktipeeth Consortium Secretariat. Institutional credentials undergo multi-tier clinical verification within 3–5 business days.
            </p>
            <div className="mt-8">
              <Link
                to="/"
                className="inline-block rounded-xl bg-[#242522] px-6 py-3 text-xs font-medium text-[#FCFAF6] hover:bg-[#333530] transition-colors"
              >
                Return to Consortium Directory
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative py-6 lg:py-8 px-4 bg-[#F6F3EC]">
      <div className="container-page max-w-6xl mx-auto">
        <div className="mb-5 flex items-center justify-between gap-4">
          <Link
            to="/stakeholder-portal"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6F7068] hover:text-[#242522] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Stakeholder Portal
          </Link>
          <span className="hidden sm:inline-flex text-[11px] font-medium text-[#6F7068]">
            Already verified?{" "}
            <Link to="/stakeholder-portal/login" className="ml-1 font-semibold text-[#52685A] hover:underline">
              Sign in
            </Link>
          </span>
        </div>

        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Rail: Guidance, Live Requirement Callout & Verification Steps */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#52685A]">
                Accredited Onboarding
              </p>
              <h1 className="mt-2 font-serif text-2xl sm:text-3xl font-medium tracking-tight leading-tight text-[#242522]">
                Institutional Credential Verification
              </h1>
              <p className="mt-2.5 text-xs sm:text-sm text-[#6F7068] leading-relaxed">
                Submit your professional accreditation to receive authorized access to the collaborative oncology trial network.
              </p>
            </div>

            {/* Dynamic Requirement Callout based on selected role & state */}
            <div className="rounded-xl border border-[#DED8CB] bg-[#FCFAF6] p-4 shadow-xs">
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#52685A]">
                Required for {selectedRole}
              </p>
              <p className="mt-1.5 text-xs font-semibold text-[#242522] leading-snug">
                {verificationLabel}
              </p>
              <p className="mt-1 text-[11px] text-[#6F7068] leading-relaxed">
                {selectedRole === "Doctor / Investigator"
                  ? selectedState
                    ? `Matched to ${selectedState} medical council registry.`
                    : "Select your state in Section 03 to confirm your State Medical Council."
                  : selectedRole === "Pharma Company"
                  ? "Provide a valid manufacturing or regulatory license identifier."
                  : selectedRole === "Patient Advocate"
                  ? "Provide your recognized certification or NGO credential ID."
                  : "Provide your active CRO registration or clinical trial registration ID."}
              </p>
            </div>

            {/* Verification Process Steps */}
            <div className="rounded-xl border border-[#DED8CB]/80 bg-[#FCFAF6]/80 p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#52685A] mb-3">
                Review Process
              </p>
              <ol className="space-y-3">
                {[
                  { step: "1", title: "Submit Credentials", desc: "Complete the dossier and attach proof" },
                  { step: "2", title: "Secretariat Review", desc: "Verified within 3–5 business days" },
                  { step: "3", title: "Workspace Access", desc: "Sign in to collaborate on trials" },
                ].map((item) => (
                  <li key={item.step} className="flex items-start gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EEEAE0] text-[10px] font-semibold text-[#52685A] mt-0.5">
                      {item.step}
                    </span>
                    <div>
                      <p className="text-xs font-medium text-[#242522] leading-tight">{item.title}</p>
                      <p className="text-[11px] text-[#6F7068] leading-snug mt-0.5">{item.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <DataNotice />
          </aside>

          {/* Right Column: Compact, Well-Proportioned Verification Form */}
          <div className="lg:col-span-8">
            <form
              onSubmit={verificationForm.handleSubmit(onVerification)}
              className="rounded-2xl border border-[#DED8CB] bg-[#FCFAF6] p-5 sm:p-8 shadow-sm max-w-3xl"
              noValidate
            >
              {/* Section 01: Stakeholder Domain */}
              <div className="pb-6 border-b border-[#DED8CB]/60">
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#52685A] mb-3">
                  01 · Stakeholder Domain
                </p>
                <div className="grid gap-2.5 grid-cols-2 sm:grid-cols-4">
                  {[
                    { id: "Doctor / Investigator", label: "Doctor", sub: "Investigator", icon: Stethoscope },
                    { id: "Pharma Company", label: "Pharma", sub: "Sponsor", icon: FlaskConical },
                    { id: "CRO", label: "CRO", sub: "Operations", icon: Building2 },
                    { id: "Patient Advocate", label: "Advocate", sub: "Support / NGO", icon: HeartHandshake },
                  ].map(({ id, label, sub, icon: Icon }) => {
                    const isActive = selectedRole === id;
                    return (
                      <label
                        key={id}
                        className={`cursor-pointer rounded-xl border px-3 py-3 text-center transition-all flex flex-col items-center ${
                          isActive
                            ? "border-[#52685A] bg-[#52685A]/5 ring-1 ring-[#52685A]"
                            : "border-[#DED8CB] bg-[#FAF8F5] hover:border-[#52685A]/40 hover:bg-[#FCFAF6]"
                        }`}
                      >
                        <input
                          type="radio"
                          value={id}
                          className="sr-only"
                          {...verificationForm.register("roleType")}
                        />
                        <div
                          className={`mb-2 flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                            isActive ? "bg-[#52685A] text-[#FCFAF6]" : "bg-[#EEEAE0] text-[#52685A]"
                          }`}
                        >
                          <Icon className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
                        </div>
                        <span className={`text-xs font-semibold leading-tight ${isActive ? "text-[#242522]" : "text-[#55564F]"}`}>
                          {label}
                        </span>
                        <span className="mt-0.5 text-[10px] text-[#6F7068]">{sub}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Section 02: Identity & Institution */}
              <div className="py-6 border-b border-[#DED8CB]/60">
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#52685A] mb-3.5">
                  02 · Identity &amp; Institution
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#242522] mb-1.5">
                      {selectedRole === "Doctor / Investigator"
                        ? "Doctor / PI Full Name"
                        : selectedRole === "Patient Advocate"
                        ? "Advocate Full Name"
                        : "Authorized Signatory Name"}
                    </label>
                    <input
                      className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] placeholder:text-[#8C9087] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                      placeholder="Dr. / Prof. / Full Name"
                      {...verificationForm.register("doctorName")}
                    />
                    {verificationForm.formState.errors.doctorName && (
                      <p className="mt-1 text-[11px] text-[#A64B44]">{verificationForm.formState.errors.doctorName.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#242522] mb-1.5">
                      {selectedRole === "Doctor / Investigator"
                        ? "Hospital / Medical Center"
                        : selectedRole === "Patient Advocate"
                        ? "Foundation / NGO Name"
                        : "Organization / Company"}
                    </label>
                    <input
                      className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] placeholder:text-[#8C9087] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                      placeholder="Institution or organization name"
                      {...verificationForm.register("hospitalName")}
                    />
                    {verificationForm.formState.errors.hospitalName && (
                      <p className="mt-1 text-[11px] text-[#A64B44]">{verificationForm.formState.errors.hospitalName.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#242522] mb-1.5">
                      Official Institutional Email
                    </label>
                    <input
                      className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] placeholder:text-[#8C9087] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                      type="email"
                      placeholder="name@institution.org"
                      {...verificationForm.register("email")}
                    />
                    {verificationForm.formState.errors.email && (
                      <p className="mt-1 text-[11px] text-[#A64B44]">{verificationForm.formState.errors.email.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#242522] mb-1.5">
                      Direct Contact Phone
                    </label>
                    <input
                      className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] placeholder:text-[#8C9087] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                      type="tel"
                      placeholder="+91 98765 43210"
                      {...verificationForm.register("phone")}
                    />
                    {verificationForm.formState.errors.phone && (
                      <p className="mt-1 text-[11px] text-[#A64B44]">{verificationForm.formState.errors.phone.message}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Section 03: Location & Accreditation */}
              <div className="py-6 border-b border-[#DED8CB]/60">
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#52685A] mb-3.5">
                  03 · Location &amp; Accreditation
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#242522] mb-1.5">
                      State / Union Territory
                    </label>
                    <SearchableSelect
                      options={indianStates}
                      value={selectedState || ""}
                      onChange={(val) =>
                        verificationForm.setValue("state", val, {
                          shouldValidate: true,
                          shouldDirty: true,
                          shouldTouch: true,
                        })
                      }
                      onBlur={() => void verificationForm.trigger("state")}
                      placeholder="Select state..."
                      ariaLabel="State or Union Territory"
                    />
                    {verificationForm.formState.errors.state && (
                      <p className="mt-1 text-[11px] text-[#A64B44]">{verificationForm.formState.errors.state.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#242522] mb-1.5">
                      City / District
                    </label>
                    <input
                      className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] placeholder:text-[#8C9087] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                      placeholder="e.g. Mumbai, New Delhi, Bengaluru"
                      {...verificationForm.register("city")}
                    />
                    {verificationForm.formState.errors.city && (
                      <p className="mt-1 text-[11px] text-[#A64B44]">{verificationForm.formState.errors.city.message}</p>
                    )}
                  </div>

                  {selectedRole === "Doctor / Investigator" && (
                    <div>
                      <label className="block text-xs font-medium text-[#242522] mb-1.5">
                        Clinical Specialty
                      </label>
                      <input
                        className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] placeholder:text-[#8C9087] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                        placeholder="e.g. Medical Oncology, Hematology"
                        {...verificationForm.register("specialization")}
                      />
                      {verificationForm.formState.errors.specialization && (
                        <p className="mt-1 text-[11px] text-[#A64B44]">{verificationForm.formState.errors.specialization.message}</p>
                      )}
                    </div>
                  )}

                  <div className={selectedRole === "Doctor / Investigator" ? "" : "sm:col-span-2"}>
                    <label className="block text-xs font-medium text-[#242522] mb-1.5">
                      {verificationLabel}
                    </label>
                    <input
                      className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] placeholder:text-[#8C9087] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                      placeholder="Official registration or license identifier"
                      {...verificationForm.register("verificationId")}
                    />
                    {verificationForm.formState.errors.verificationId && (
                      <p className="mt-1 text-[11px] text-[#A64B44]">{verificationForm.formState.errors.verificationId.message}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Section 04: Verification Proof & Context */}
              <div className="pt-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#52685A]">
                    04 · Verification Proof &amp; Context
                  </p>
                  <div className="inline-flex rounded-lg border border-[#DED8CB] bg-[#FAF8F5] p-0.5 text-[11px]">
                    <label
                      className={`cursor-pointer inline-flex items-center gap-1.5 rounded-md px-3 py-1 font-medium transition-colors ${
                        verificationType === "link"
                          ? "bg-[#FCFAF6] text-[#242522] shadow-xs"
                          : "text-[#6F7068] hover:text-[#242522]"
                      }`}
                    >
                      <input type="radio" value="link" className="sr-only" {...verificationForm.register("verificationType")} />
                      <Link2 className="h-3 w-3" aria-hidden="true" />
                      Document Link
                    </label>
                    <label
                      className={`cursor-pointer inline-flex items-center gap-1.5 rounded-md px-3 py-1 font-medium transition-colors ${
                        verificationType === "upload"
                          ? "bg-[#FCFAF6] text-[#242522] shadow-xs"
                          : "text-[#6F7068] hover:text-[#242522]"
                      }`}
                    >
                      <input type="radio" value="upload" className="sr-only" {...verificationForm.register("verificationType")} />
                      <Upload className="h-3 w-3" aria-hidden="true" />
                      File Upload
                    </label>
                  </div>
                </div>

                <div className="space-y-4">
                  {verificationType === "link" ? (
                    <div>
                      <label className="block text-xs font-medium text-[#242522] mb-1.5">
                        Credential / Registry URL
                      </label>
                      <input
                        className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] placeholder:text-[#8C9087] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all"
                        placeholder="https://nmc.org.in/... or official hospital bio URL"
                        {...verificationForm.register("verificationLink")}
                      />
                      {verificationForm.formState.errors.verificationLink && (
                        <p className="mt-1 text-[11px] text-[#A64B44]">{verificationForm.formState.errors.verificationLink.message}</p>
                      )}
                    </div>
                  ) : (
                    <div>
                      <div className="flex w-full items-center justify-center rounded-xl border border-dashed border-[#DED8CB] bg-[#FAF8F5] px-5 py-6 transition-colors hover:border-[#52685A]/70">
                        <label className="flex cursor-pointer flex-col items-center justify-center text-center gap-1.5">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEEAE0] text-[#52685A]">
                            <Upload className="h-4 w-4" aria-hidden="true" />
                          </div>
                          <span className="text-xs font-semibold text-[#242522]">
                            Click to upload verification dossier
                          </span>
                          <span className="text-[11px] text-[#6F7068]">PDF, JPG, or PNG up to 10MB</span>
                          <input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            className="sr-only"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                setSelectedFileName(file.name);
                                setSelectedFileObj(file);
                                verificationForm.setValue("verificationDocument", file.name, { shouldValidate: true });
                              }
                            }}
                          />
                        </label>
                      </div>
                      {selectedFileName && (
                        <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-[#C8D6CC] bg-[#EAEFEA]/60 px-3 py-2">
                          <span className="flex items-center gap-2 text-xs font-medium text-[#52685A] min-w-0">
                            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span className="truncate">{selectedFileName}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedFileName(null);
                              setSelectedFileObj(null);
                              verificationForm.setValue("verificationDocument", "", { shouldValidate: true });
                            }}
                            className="shrink-0 p-0.5 text-[#6F7068] hover:text-[#A64B44] transition-colors"
                            aria-label="Remove selected file"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                      {verificationForm.formState.errors.verificationDocument && (
                        <p className="mt-1 text-[11px] text-[#A64B44]">{verificationForm.formState.errors.verificationDocument.message}</p>
                      )}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-[#242522] mb-1.5">
                      Institutional Context / Notes for Secretariat
                    </label>
                    <textarea
                      rows={3}
                      className="w-full rounded-lg border border-[#DED8CB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#242522] placeholder:text-[#8C9087] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 transition-all resize-y"
                      placeholder="Briefly describe your affiliation, therapeutic focus, or clinical research objectives..."
                      {...verificationForm.register("message")}
                    />
                    {verificationForm.formState.errors.message && (
                      <p className="mt-1 text-[11px] text-[#A64B44]">{verificationForm.formState.errors.message.message}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Consent */}
              <div className="mt-5 rounded-xl border border-[#DED8CB]/70 bg-[#FAF8F5] px-3.5 py-3">
                <label className="flex items-start gap-2.5 text-[11px] text-[#6F7068] cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-[#DED8CB] text-[#52685A] focus:ring-[#52685A]"
                    {...verificationForm.register("consent")}
                  />
                  <span className="leading-relaxed">
                    I attest that all submitted credentials and institutional declarations are authentic and authorized for administrative verification under Consortium bylaws.
                  </span>
                </label>
                {verificationForm.formState.errors.consent && (
                  <p className="mt-1 pl-6 text-[11px] text-[#A64B44]">{verificationForm.formState.errors.consent.message}</p>
                )}
              </div>

              {/* Submit Bar */}
              <div className="mt-6 pt-5 border-t border-[#DED8CB]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-[11px] text-[#6F7068]">
                  Estimated verification window: <span className="font-medium text-[#242522]">3–5 working days</span>
                </p>
                <button
                  type="submit"
                  disabled={verificationLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#242522] px-6 py-2.5 text-xs font-medium text-[#FCFAF6] hover:bg-[#333530] transition-colors disabled:cursor-wait disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#52685A]/30"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  {verificationLoading ? "Submitting Dossier..." : "Submit Verification Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
