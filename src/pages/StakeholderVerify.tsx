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
      <section className="relative min-h-[85vh] flex items-center justify-center py-20 bg-slate-50">
        <div className="absolute inset-0 bg-gradient-to-br from-navy via-[#0e3a5e] to-teal/30" />
        <div className="w-full max-w-2xl px-4 text-center relative z-10">
          <div className="rounded-3xl border border-white/10 bg-white/95 backdrop-blur-xl p-12 shadow-2xl">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-teal to-emerald-500 text-white shadow-lg shadow-teal/20">
              <BadgeCheck className="h-10 w-10" aria-hidden="true" />
            </div>
            <h1 className="mt-6 text-3xl font-extrabold text-navy">Application Received</h1>
            <p className="mt-4 text-lg text-slate-600 leading-relaxed max-w-lg mx-auto">
              Your verification request has been submitted. The consortium secretariat will review your credentials and contact you within 3-5 working days.
            </p>
            <div className="mt-8">
              <Link to="/" className="focus-ring inline-block rounded-xl bg-navy px-8 py-4 font-bold text-white transition-all hover:bg-teal hover:-translate-y-0.5 shadow-lg">
                Return to Homepage
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative py-20 bg-slate-50">
      <div className="absolute top-0 left-0 right-0 h-[400px] bg-gradient-to-br from-navy via-[#0e3a5e] to-teal/30" />
      <div className="absolute top-10 right-1/4 w-80 h-80 bg-teal/15 rounded-full blur-[100px]" />
      
      <div className="container-page max-w-4xl relative z-10">
        <Link to="/stakeholder-portal" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-white/70 hover:text-white transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back to Portal
        </Link>
        <form onSubmit={verificationForm.handleSubmit(onVerification)} className="rounded-3xl border border-slate-100 bg-white p-6 shadow-xl shadow-navy/5 sm:p-10" noValidate>
          <div className="flex items-center gap-4 border-b border-slate-100 pb-6 mb-8">
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-teal to-emerald-500 text-white shadow-md shadow-teal/20">
              <BadgeCheck className="h-7 w-7" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold text-navy">Get Verified</h1>
              <p className="mt-1 text-sm text-slate-500 font-medium">
                Submit your credentials for admin verification to gain portal access.
              </p>
            </div>
          </div>
          
          <div className="grid gap-6 md:grid-cols-2">
            <div className="md:col-span-2">
              <span className="form-label text-xs uppercase tracking-widest text-slate-400">Role</span>
              <div className="mt-3 grid gap-4 grid-cols-2 lg:grid-cols-4">
                {[
                  { id: "Doctor / Investigator", icon: Stethoscope },
                  { id: "Pharma Company", icon: FlaskConical },
                  { id: "CRO", icon: FileText },
                  { id: "Patient Advocate", icon: HeartHandshake },
                ].map(({ id, icon: Icon }) => (
                  <label
                    key={id}
                    className={`cursor-pointer rounded-2xl border p-4 text-center transition-all ${
                      selectedRole === id
                        ? "border-teal bg-teal/5 shadow-md ring-1 ring-teal"
                        : "border-slate-100 bg-slate-50 hover:border-teal/50 hover:bg-white"
                    }`}
                  >
                    <input
                      type="radio"
                      value={id}
                      className="sr-only"
                      {...verificationForm.register("roleType")}
                    />
                    <div
                      className={`mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl transition-all ${
                        selectedRole === id ? "bg-gradient-to-br from-teal to-emerald-500 text-white shadow-sm" : "bg-white text-teal shadow-sm border border-slate-100"
                      }`}
                    >
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <span
                      className={`block text-xs font-bold leading-tight ${
                        selectedRole === id ? "text-navy" : "text-slate-500"
                      }`}
                    >
                      {id}
                    </span>
                  </label>
                ))}
              </div>
            </div>
            <label>
              <span className="form-label text-xs uppercase tracking-widest text-slate-400">
                {selectedRole === "Doctor / Investigator" ? "Doctor's Full Name" : selectedRole === "Patient Advocate" ? "Advocate's Full Name" : "Authorized contact name"}
              </span>
              <input className="form-field rounded-xl bg-slate-50 border-slate-200 focus:bg-white" {...verificationForm.register("doctorName")} />
              {verificationForm.formState.errors.doctorName && <p className="form-error">{verificationForm.formState.errors.doctorName.message}</p>}
            </label>
            <label>
              <span className="form-label text-xs uppercase tracking-widest text-slate-400">
                {selectedRole === "Doctor / Investigator" ? "Hospital / Institution" : selectedRole === "Patient Advocate" ? "Organization / NGO Name" : "Organization / Company name"}
              </span>
              <input className="form-field rounded-xl bg-slate-50 border-slate-200 focus:bg-white" {...verificationForm.register("hospitalName")} />
              {verificationForm.formState.errors.hospitalName && <p className="form-error">{verificationForm.formState.errors.hospitalName.message}</p>}
            </label>
            <label>
              <span className="form-label text-xs uppercase tracking-widest text-slate-400">Email for authentication</span>
              <input className="form-field rounded-xl bg-slate-50 border-slate-200 focus:bg-white" type="email" {...verificationForm.register("email")} />
              {verificationForm.formState.errors.email && <p className="form-error">{verificationForm.formState.errors.email.message}</p>}
            </label>
            <label>
              <span className="form-label text-xs uppercase tracking-widest text-slate-400">Phone</span>
              <input className="form-field rounded-xl bg-slate-50 border-slate-200 focus:bg-white" type="tel" {...verificationForm.register("phone")} />
              {verificationForm.formState.errors.phone && <p className="form-error">{verificationForm.formState.errors.phone.message}</p>}
            </label>
            <label>
              <span className="form-label text-xs uppercase tracking-widest text-slate-400">State</span>
              <select className="form-field rounded-xl bg-slate-50 border-slate-200 focus:bg-white" {...verificationForm.register("state")}>
                <option value="">Select state...</option>
                {indianStates.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
              {verificationForm.formState.errors.state && <p className="form-error">{verificationForm.formState.errors.state.message}</p>}
            </label>
            <label>
              <span className="form-label text-xs uppercase tracking-widest text-slate-400">City</span>
              <input className="form-field rounded-xl bg-slate-50 border-slate-200 focus:bg-white" {...verificationForm.register("city")} />
              {verificationForm.formState.errors.city && <p className="form-error">{verificationForm.formState.errors.city.message}</p>}
            </label>
            {selectedRole === "Doctor / Investigator" && (
              <label>
                <span className="form-label text-xs uppercase tracking-widest text-slate-400">Specialization / Therapeutic area</span>
                <input className="form-field rounded-xl bg-slate-50 border-slate-200 focus:bg-white" placeholder="Oncology, Rare Diseases..." {...verificationForm.register("specialization")} />
                {verificationForm.formState.errors.specialization && <p className="form-error">{verificationForm.formState.errors.specialization.message}</p>}
              </label>
            )}
            <label>
              <span className="form-label text-xs uppercase tracking-widest text-slate-400">{verificationLabel}</span>
              <input className="form-field rounded-xl bg-slate-50 border-slate-200 focus:bg-white" {...verificationForm.register("verificationId")} />
              {verificationForm.formState.errors.verificationId && <p className="form-error">{verificationForm.formState.errors.verificationId.message}</p>}
            </label>
            <div className="md:col-span-2">
              <div className="mb-3 flex items-center justify-between">
                <span className="form-label text-xs uppercase tracking-widest text-slate-400 mb-0">Verification document link / upload</span>
                <div className="flex items-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 text-sm font-medium">
                  <label className={`cursor-pointer px-4 py-1.5 transition-colors ${verificationType === "link" ? "bg-white text-navy shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>
                    <input type="radio" value="link" className="sr-only" {...verificationForm.register("verificationType")} />
                    Provide Link
                  </label>
                  <label className={`cursor-pointer px-4 py-1.5 transition-colors ${verificationType === "upload" ? "bg-white text-navy shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>
                    <input type="radio" value="upload" className="sr-only" {...verificationForm.register("verificationType")} />
                    Upload Document
                  </label>
                </div>
              </div>
              
              {verificationType === "link" ? (
                <div>
                  <input className="form-field rounded-xl bg-slate-50 border-slate-200 focus:bg-white" placeholder="Enter document URL or reference link" {...verificationForm.register("verificationLink")} />
                  {verificationForm.formState.errors.verificationLink && <p className="form-error">{verificationForm.formState.errors.verificationLink.message}</p>}
                </div>
              ) : (
                <div>
                  <div className="flex w-full items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-8 transition-colors hover:border-teal hover:bg-white">
                    <label className="flex cursor-pointer flex-col items-center justify-center space-y-3">
                      <span className="inline-flex rounded-lg bg-slate-200 px-4 py-2 text-sm font-bold text-slate-700 transition-colors hover:bg-teal hover:text-white">
                        Select File
                      </span>
                      <span className="text-xs text-slate-500 font-medium">PDF, JPG, PNG up to 10MB</span>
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
                    <p className="mt-3 text-sm font-semibold text-teal flex items-center gap-2">
                      <BadgeCheck className="h-4 w-4" /> Selected: {selectedFileName}
                    </p>
                  )}
                  {verificationForm.formState.errors.verificationDocument && <p className="form-error">{verificationForm.formState.errors.verificationDocument.message}</p>}
                </div>
              )}
            </div>
          </div>
          <label className="mt-6 block">
            <span className="form-label text-xs uppercase tracking-widest text-slate-400">Admin review note</span>
            <textarea className="form-field rounded-xl bg-slate-50 border-slate-200 focus:bg-white min-h-32" {...verificationForm.register("message")} />
            {verificationForm.formState.errors.message && <p className="form-error">{verificationForm.formState.errors.message.message}</p>}
          </label>
          <label className="mt-6 flex gap-3 text-sm font-medium text-slate-700">
            <input type="checkbox" className="mt-1 h-5 w-5 rounded border-slate-300 text-teal focus:ring-teal" {...verificationForm.register("consent")} />
            <span className="leading-relaxed">I confirm that the submitted professional or institutional credentials can be reviewed by the admin team.</span>
          </label>
          {verificationForm.formState.errors.consent && <p className="form-error">{verificationForm.formState.errors.consent.message}</p>}
          <div className="mt-6">
            <DataNotice />
          </div>
          <div className="mt-10 pt-8 border-t border-slate-100 flex justify-end">
            <button type="submit" disabled={verificationLoading} className="focus-ring inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-teal to-emerald-500 px-8 py-4 text-lg font-bold text-white shadow-lg shadow-teal/20 transition-all hover:shadow-xl hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-70">
              <Send className="h-5 w-5" aria-hidden="true" />
              {verificationLoading ? "Submitting..." : "Submit Request"}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
