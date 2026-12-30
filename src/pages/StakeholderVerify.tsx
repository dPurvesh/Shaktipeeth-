import { zodResolver } from "@hookform/resolvers/zod";
import { BadgeCheck, Send, Stethoscope, Building2, FlaskConical, FileText, HeartHandshake, ArrowLeft } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { z } from "zod";
import { DataNotice } from "../components/DataNotice";
import { useApp } from "../context/AppContext";
import { uploadAnonymousDocument } from "../lib/supabaseApi";
import { indianStates } from "../constants/indianStates";
import { DOCTOR_SPECIALIZATIONS } from "../constants/specializations";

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
  doctorName: z.string().min(2, "Please enter the doctor's full name."),
  hospitalName: z.string().min(2, "Please enter the hospital or institution."),
  email: z.string().email("Please enter a valid email."),
  phone: z.string().min(10, "Please enter a valid phone number."),
  city: z.string().min(2, "Please enter the city."),
  state: z.string().min(2, "Please select a state."),
  specialization: z.string().optional().or(z.literal("")),
  verificationId: z.string().min(4, "Please enter the required verification ID."),
  verificationType: z.enum(["link", "upload"]),
  verificationLink: z.string().optional(),
  verificationDocument: z.string().optional(),
  message: z.string().min(10, "Please add a short note for the admin team."),
  consent: z.boolean().refine(Boolean, "Consent is required for verification review."),
}).superRefine((data, ctx) => {
  if (data.roleType === "Doctor / Investigator" && (!data.specialization || data.specialization.length < 2)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Please enter specialization or therapeutic area.",
      path: ["specialization"]
    });
  }
  
  if (data.verificationType === "link" && (!data.verificationLink || data.verificationLink.length < 3)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Please enter a valid document link.",
      path: ["verificationLink"]
    });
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
  const { submitStakeholderVerification, submitAdvocateVerification } = useApp();
  const [verificationLoading, setVerificationLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [selectedFileObj, setSelectedFileObj] = useState<File | null>(null);
  const [specializationChoice, setSpecializationChoice] = useState<string>("");
  const [customSpecialization, setCustomSpecialization] = useState<string>("");

  const verificationForm = useForm<VerificationValues>({
    resolver: zodResolver(verificationSchema),
    defaultValues: {
      roleType: "Doctor / Investigator",
      verificationType: "link",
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
    let saved = false;

    if (values.verificationType === "upload" && selectedFileObj) {
      try {
        const uploadedUrl = await uploadAnonymousDocument(selectedFileObj);
        values.verificationDocument = uploadedUrl;
      } catch (err) {
        console.warn("Upload failed", err);
      }
    }
    
    if (values.roleType === "Patient Advocate") {
      saved = await submitAdvocateVerification({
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
      saved = await submitStakeholderVerification(values as any);
    }
    
    if (saved) {
      setIsSuccess(true);
    }
    setVerificationLoading(false);
  };

  if (isSuccess) {
    return (
      <section className="relative min-h-[85vh] flex items-center justify-center py-20 px-4 bg-[#F5F9FC]">
        <div className="w-full max-w-xl text-center">
          <div className="rounded-2xl border border-[#D7E3EC] bg-white p-10 md:p-12 shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#EEF7F8] text-[#008F8A]">
              <BadgeCheck className="h-7 w-7 stroke-[1.75]" aria-hidden="true" />
            </div>
            <h1 className="mt-5 font-serif text-2xl md:text-3xl font-medium tracking-tight text-[#0B2E59]">
              Credential Dossier Submitted
            </h1>
            <p className="mt-3 text-sm text-[#5B7083] leading-relaxed max-w-md mx-auto">
              Your verification credentials have been transmitted to the Shaktipeeth Consortium Secretariat. Institutional credentials undergo multi-tier clinical verification within 3–5 business days.
            </p>
            <div className="mt-8">
              <Link
                to="/"
                className="inline-block rounded-xl bg-[#0B2E59] px-6 py-3 text-xs font-medium text-[#FFFFFF] hover:bg-[#173B5D] transition-colors"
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
    <section className="relative py-16 px-4 bg-[#F5F9FC]">
      <div className="container-page max-w-4xl mx-auto">
        <Link
          to="/stakeholder-portal"
          className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-[#5B7083] hover:text-[#0B2E59] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Stakeholder Portal
        </Link>

        <form
          onSubmit={verificationForm.handleSubmit(onVerification)}
          className="rounded-2xl border border-[#D7E3EC] bg-white p-6 sm:p-10 shadow-sm"
          noValidate
        >
          <div className="flex items-center gap-4 border-b border-[#D7E3EC]/80 pb-6 mb-8">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EEF7F8] text-[#008F8A]">
              <BadgeCheck className="h-6 w-6 stroke-[1.75]" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-serif text-2xl font-medium tracking-tight text-[#0B2E59]">
                Institutional Credential Verification
              </h1>
              <p className="mt-1 text-xs text-[#5B7083]">
                Provide professional accreditation details to receive authorized access to the collaborative clinical trial matrix.
              </p>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#0B2E59] mb-2.5">
                Select Stakeholder Domain
              </label>
              <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
                {[
                  { id: "Doctor / Investigator", label: "Doctor / Researcher", icon: Stethoscope },
                  { id: "Pharma Company", label: "Pharma Company", icon: FlaskConical },
                  { id: "CRO", label: "CRO", icon: Building2 },
                  { id: "Patient Advocate", label: "Patient Advocate", icon: HeartHandshake },
                ].map(({ id, label, icon: Icon }) => (
                  <label
                    key={id}
                    className={`cursor-pointer rounded-xl border p-4 text-center transition-all ${
                      selectedRole === id
                        ? "border-[#008F8A] bg-[#00A7A0]/5 ring-1 ring-[#008F8A]"
                        : "border-[#D7E3EC] bg-[#F8FBFD] hover:border-[#00A7A0]/30 hover:bg-white"
                    }`}
                  >
                    <input
                      type="radio"
                      value={id}
                      className="sr-only"
                      {...verificationForm.register("roleType")}
                    />
                    <div
                      className={`mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${
                        selectedRole === id
                          ? "bg-[#00A7A0] text-[#FFFFFF]"
                          : "bg-[#EEF7F8] text-[#008F8A]"
                      }`}
                    >
                      <Icon className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                    </div>
                    <span
                      className={`block text-xs font-medium leading-tight ${
                        selectedRole === id ? "text-[#0B2E59]" : "text-[#5B7083]"
                      }`}
                    >
                      {label}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">
                {selectedRole === "Doctor / Investigator"
                  ? "Doctor / Principal Investigator Name"
                  : selectedRole === "Patient Advocate"
                  ? "Advocate / Counselor Full Name"
                  : "Authorized Institutional Signatory"}
              </label>
              <input
                className="w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs text-[#0B2E59] focus:border-[#00A7A0] focus:bg-white focus:outline-none transition-colors"
                placeholder="Dr. / Prof. / Full Name"
                {...verificationForm.register("doctorName")}
              />
              {verificationForm.formState.errors.doctorName && (
                <p className="mt-1 text-xs text-[#A64B44]">{verificationForm.formState.errors.doctorName.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">
                {selectedRole === "Doctor / Investigator"
                  ? "Primary Hospital / Academic Medical Center"
                  : selectedRole === "Patient Advocate"
                  ? "Affiliated Patient Foundation / NGO"
                  : "Corporate / Institutional Entity"}
              </label>
              <input
                className="w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs text-[#0B2E59] focus:border-[#00A7A0] focus:bg-white focus:outline-none transition-colors"
                placeholder="Institution / Organization name"
                {...verificationForm.register("hospitalName")}
              />
              {verificationForm.formState.errors.hospitalName && (
                <p className="mt-1 text-xs text-[#A64B44]">{verificationForm.formState.errors.hospitalName.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">
                Official Institutional Email
              </label>
              <input
                className="w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs text-[#0B2E59] focus:border-[#00A7A0] focus:bg-white focus:outline-none transition-colors"
                type="email"
                placeholder="investigator@hospital.edu"
                {...verificationForm.register("email")}
              />
              {verificationForm.formState.errors.email && (
                <p className="mt-1 text-xs text-[#A64B44]">{verificationForm.formState.errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">
                Direct Contact Phone
              </label>
              <input
                className="w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs text-[#0B2E59] focus:border-[#00A7A0] focus:bg-white focus:outline-none transition-colors"
                type="tel"
                placeholder="+91 98765 43210"
                {...verificationForm.register("phone")}
              />
              {verificationForm.formState.errors.phone && (
                <p className="mt-1 text-xs text-[#A64B44]">{verificationForm.formState.errors.phone.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">
                State / Territory
              </label>
              <select
                className="w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs text-[#0B2E59] focus:border-[#00A7A0] focus:bg-white focus:outline-none transition-colors"
                {...verificationForm.register("state")}
              >
                <option value="">Select state or union territory...</option>
                {indianStates.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
              {verificationForm.formState.errors.state && (
                <p className="mt-1 text-xs text-[#A64B44]">{verificationForm.formState.errors.state.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">
                City / Municipal District
              </label>
              <input
                className="w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs text-[#0B2E59] focus:border-[#00A7A0] focus:bg-white focus:outline-none transition-colors"
                placeholder="e.g. Mumbai, New Delhi, Bengaluru"
                {...verificationForm.register("city")}
              />
              {verificationForm.formState.errors.city && (
                <p className="mt-1 text-xs text-[#A64B44]">{verificationForm.formState.errors.city.message}</p>
              )}
            </div>

            {selectedRole === "Doctor / Investigator" && (
              <div>
                <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">
                  Clinical Specialty / Subspecialty
                </label>
                <select
                  className="w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs text-[#0B2E59] focus:border-[#00A7A0] focus:bg-white focus:outline-none transition-colors"
                  value={specializationChoice}
                  onChange={(e) => {
                    const value = e.target.value;
                    setSpecializationChoice(value);
                    if (value === "Other") {
                      verificationForm.setValue("specialization", customSpecialization, { shouldValidate: true });
                    } else {
                      setCustomSpecialization("");
                      verificationForm.setValue("specialization", value, { shouldValidate: true });
                    }
                  }}
                >
                  <option value="">Select specialty / cancer focus...</option>
                  {DOCTOR_SPECIALIZATIONS.map((spec) => (
                    <option key={spec} value={spec}>
                      {spec}
                    </option>
                  ))}
                </select>
                {specializationChoice === "Other" && (
                  <input
                    className="mt-2 w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs text-[#0B2E59] focus:border-[#00A7A0] focus:bg-white focus:outline-none transition-colors"
                    placeholder="Specify specialty (e.g. Pediatric Oncology, Thoracic Surgery)"
                    value={customSpecialization}
                    onChange={(e) => {
                      setCustomSpecialization(e.target.value);
                      verificationForm.setValue("specialization", e.target.value, { shouldValidate: true });
                    }}
                  />
                )}
                {verificationForm.formState.errors.specialization && (
                  <p className="mt-1 text-xs text-[#A64B44]">{verificationForm.formState.errors.specialization.message}</p>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">
                {verificationLabel}
              </label>
              <input
                className="w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs text-[#0B2E59] focus:border-[#00A7A0] focus:bg-white focus:outline-none transition-colors"
                placeholder="Official registration / license identifier"
                {...verificationForm.register("verificationId")}
              />
              {verificationForm.formState.errors.verificationId && (
                <p className="mt-1 text-xs text-[#A64B44]">{verificationForm.formState.errors.verificationId.message}</p>
              )}
            </div>

            <div className="md:col-span-2">
              <div className="mb-2 flex items-center justify-between">
                <label className="block text-xs font-medium text-[#0B2E59]">
                  Verification Proof
                </label>
                <div className="inline-flex rounded-lg border border-[#D7E3EC] bg-[#F8FBFD] p-0.5 text-xs">
                  <label
                    className={`cursor-pointer rounded-md px-3 py-1 font-medium transition-colors ${
                      verificationType === "link"
                        ? "bg-white text-[#0B2E59] shadow-xs"
                        : "text-[#5B7083] hover:text-[#0B2E59]"
                    }`}
                  >
                    <input type="radio" value="link" className="sr-only" {...verificationForm.register("verificationType")} />
                    Document Link
                  </label>
                  <label
                    className={`cursor-pointer rounded-md px-3 py-1 font-medium transition-colors ${
                      verificationType === "upload"
                        ? "bg-white text-[#0B2E59] shadow-xs"
                        : "text-[#5B7083] hover:text-[#0B2E59]"
                    }`}
                  >
                    <input type="radio" value="upload" className="sr-only" {...verificationForm.register("verificationType")} />
                    File Upload
                  </label>
                </div>
              </div>

              {verificationType === "link" ? (
                <div>
                  <input
                    className="w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs text-[#0B2E59] focus:border-[#00A7A0] focus:bg-white focus:outline-none transition-colors"
                    placeholder="https://nmc.org.in/... or official hospital bio URL"
                    {...verificationForm.register("verificationLink")}
                  />
                  {verificationForm.formState.errors.verificationLink && (
                    <p className="mt-1 text-xs text-[#A64B44]">{verificationForm.formState.errors.verificationLink.message}</p>
                  )}
                </div>
              ) : (
                <div>
                  <div className="flex w-full items-center justify-center rounded-xl border border-dashed border-[#D7E3EC] bg-[#F8FBFD] px-6 py-6 transition-colors hover:border-[#008F8A]">
                    <label className="flex cursor-pointer flex-col items-center justify-center space-y-2">
                      <span className="inline-flex rounded-lg border border-[#D7E3EC] bg-white px-3.5 py-1.5 text-xs font-medium text-[#0B2E59] hover:bg-[#EEF7F8] transition-colors">
                        Select Verification Dossier
                      </span>
                      <span className="text-[11px] text-[#5B7083]">PDF, JPG, PNG up to 10MB</span>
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
                    <p className="mt-2 text-xs font-medium text-[#008F8A] flex items-center gap-1.5">
                      <BadgeCheck className="h-3.5 w-3.5" /> Selected: {selectedFileName}
                    </p>
                  )}
                  {verificationForm.formState.errors.verificationDocument && (
                    <p className="mt-1 text-xs text-[#A64B44]">{verificationForm.formState.errors.verificationDocument.message}</p>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="mt-6">
            <label className="block text-xs font-medium text-[#0B2E59] mb-1.5">
              Institutional Context / Notes for Secretariat Review
            </label>
            <textarea
              className="w-full rounded-xl border border-[#D7E3EC] bg-[#F8FBFD] px-3.5 py-2.5 text-xs text-[#0B2E59] focus:border-[#00A7A0] focus:bg-white focus:outline-none min-h-[90px] transition-colors"
              placeholder="State your institutional affiliation, trial focus, or clinical research objectives..."
              {...verificationForm.register("message")}
            />
            {verificationForm.formState.errors.message && (
              <p className="mt-1 text-xs text-[#A64B44]">{verificationForm.formState.errors.message.message}</p>
            )}
          </div>

          <div className="mt-6">
            <label className="flex items-start gap-3 text-xs text-[#5B7083] cursor-pointer">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 rounded border-[#D7E3EC] text-[#008F8A] focus:ring-[#00A7A0]"
                {...verificationForm.register("consent")}
              />
              <span className="leading-relaxed">
                I attest that all submitted credentials and institutional declarations are authentic and authorized for administrative verification under Consortium bylaws.
              </span>
            </label>
            {verificationForm.formState.errors.consent && (
              <p className="mt-1 text-xs text-[#A64B44]">{verificationForm.formState.errors.consent.message}</p>
            )}
          </div>

          <div className="mt-6">
            <DataNotice />
          </div>

          <div className="mt-8 pt-6 border-t border-[#D7E3EC]/80 flex items-center justify-between">
            <p className="text-xs text-[#5B7083]">
              Estimated verification window: 3–5 working days
            </p>
            <button
              type="submit"
              disabled={verificationLoading}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0B2E59] px-6 py-3 text-xs font-medium text-[#FFFFFF] hover:bg-[#173B5D] transition-colors disabled:cursor-wait disabled:opacity-60 focus:outline-none focus:ring-1 focus:ring-[#00A7A0]"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              {verificationLoading ? "Submitting Dossier..." : "Submit Verification Request"}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
