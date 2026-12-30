export const DOCTOR_SPECIALIZATIONS = [
  "General Oncology",
  "Lung Cancer",
  "Breast Cancer",
  "Liver / GI Oncology",
  "Brain Tumor / Neuro-Oncology",
  "Blood Cancer / Hematology",
  "Skin Cancer / Dermatology",
  "Head & Neck Oncology",
  "Gynecologic Oncology",
  "Urologic Oncology",
  "Radiation Oncology",
  "Surgical Oncology",
  "Radiology",
  "Other",
] as const;

export function normalizeSpecialization(raw?: string | null): string {
  const cleaned = (raw || "").trim().replace(/\s+/g, " ");
  if (!cleaned) return "General Oncology";
  const lower = cleaned.toLowerCase();

  // Map common free-text values cleanly into readable category labels
  if (lower.includes("lung")) return "Lung Cancer";
  if (lower.includes("breast")) return "Breast Cancer";
  if (lower.includes("liver") || lower.includes("hepato") || lower.includes("gi ") || lower === "gi" || lower.includes("gastro")) {
    return "Liver / GI Oncology";
  }
  if (lower.includes("brain") || lower.includes("neuro")) return "Brain Tumor / Neuro-Oncology";
  if (lower.includes("blood") || lower.includes("hemato") || lower.includes("leukemia") || lower.includes("lymphoma")) {
    return "Blood Cancer / Hematology";
  }
  if (lower.includes("skin") || lower.includes("melanoma") || lower.includes("dermat")) {
    return "Skin Cancer / Dermatology";
  }
  if (lower.includes("head") || lower.includes("neck") || lower.includes("oral")) return "Head & Neck Oncology";
  if (lower.includes("radiolog")) return "Radiology";
  if (lower.includes("radiation")) return "Radiation Oncology";
  if (lower.includes("surgical")) return "Surgical Oncology";
  if (lower === "oncologist" || lower === "oncology" || lower === "medical oncology" || lower === "general oncology") {
    return "General Oncology";
  }

  return cleaned.replace(/\b\w/g, (char) => char.toUpperCase());
}

export function doesSpecializationMatchDiagnosis(specialization: string, diagnosis?: string | null): boolean {
  const diag = (diagnosis || "").trim().toLowerCase();
  if (!diag || diag === "not specified") return false;
  const spec = normalizeSpecialization(specialization).toLowerCase();

  const keywordGroups = [
    ["lung"],
    ["breast"],
    ["liver", "hepato", "gi", "gastro", "colorectal", "colon", "pancrea", "stomach"],
    ["brain", "neuro", "glioma"],
    ["blood", "hemato", "leukemia", "lymphoma", "myeloma"],
    ["skin", "melanoma", "dermat"],
    ["head", "neck", "oral", "throat"],
    ["ovarian", "cervical", "uterine", "gynec"],
    ["prostate", "bladder", "kidney", "renal", "urol"],
  ];

  return keywordGroups.some(
    (words) => words.some((w) => diag.includes(w)) && words.some((w) => spec.includes(w)),
  );
}
