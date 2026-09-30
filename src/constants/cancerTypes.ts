export const CANCER_TYPES = [
  "Bladder cancer",
  "Bone cancer (Osteosarcoma)",
  "Brain tumor (Glioma)",
  "Breast cancer",
  "Cervical cancer",
  "Colorectal cancer",
  "Endometrial (Uterine) cancer",
  "Esophageal cancer",
  "Gallbladder cancer",
  "Gastric (Stomach) cancer",
  "Head and neck cancer",
  "Kidney (Renal) cancer",
  "Leukemia",
  "Liver cancer",
  "Lung cancer",
  "Lymphoma",
  "Melanoma",
  "Multiple myeloma",
  "Oral cancer",
  "Ovarian cancer",
  "Pancreatic cancer",
  "Prostate cancer",
  "Sarcoma (Soft tissue)",
  "Skin cancer (non-melanoma)",
  "Testicular cancer",
  "Thyroid cancer",
  "Other cancer",
] as const;

export type CancerType = (typeof CANCER_TYPES)[number];

export const OTHER_CANCER_LABEL = "Other cancer";

/**
 * Checks whether a given diagnosis string matches one of the canonical cancer types.
 */
export function isStandardCancerType(value: string | undefined | null): boolean {
  if (!value) return false;
  return CANCER_TYPES.includes(value as CancerType);
}

/**
 * Parsed representation of a diagnosis value supporting standard types,
 * legacy values (e.g. "Diabetes"), and custom "Other cancer: [specific]" text.
 */
export interface ParsedDiagnosis {
  selectedOption: string;
  customText: string;
  isLegacy: boolean;
  isOther: boolean;
}

export function parseDiagnosisValue(value: string | undefined | null): ParsedDiagnosis {
  const val = (value || "").trim();
  if (!val) {
    return { selectedOption: "", customText: "", isLegacy: false, isOther: false };
  }

  if (val === OTHER_CANCER_LABEL) {
    return { selectedOption: OTHER_CANCER_LABEL, customText: "", isLegacy: false, isOther: true };
  }

  if (val.startsWith(`${OTHER_CANCER_LABEL}:`)) {
    const custom = val.slice(`${OTHER_CANCER_LABEL}:`.length).trim();
    return { selectedOption: OTHER_CANCER_LABEL, customText: custom, isLegacy: false, isOther: true };
  }

  if (isStandardCancerType(val)) {
    return { selectedOption: val, customText: "", isLegacy: false, isOther: false };
  }

  // Value is an existing legacy or custom entry (e.g. "Diabetes", "Rare disease")
  return { selectedOption: val, customText: "", isLegacy: true, isOther: false };
}

/**
 * Formats the selected dropdown option and optional free-text for storage in patient_profiles.diagnosis.
 */
export function formatDiagnosisForStorage(selectedOption: string, customText?: string): string {
  if (selectedOption === OTHER_CANCER_LABEL) {
    const trimmed = (customText || "").trim();
    return trimmed ? `${OTHER_CANCER_LABEL}: ${trimmed}` : OTHER_CANCER_LABEL;
  }
  return selectedOption;
}
