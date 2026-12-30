import type { SponsorType, Trial, TrialPhase, TrialStatus } from "../types";

/**
 * Interface for ClinicalTrials.gov API v2 study structure
 */
interface ClinicalTrialsGovStudy {
  protocolSection?: {
    identificationModule?: {
      nctId?: string;
      briefTitle?: string;
      officialTitle?: string;
    };
    conditionsModule?: {
      conditions?: string[];
    };
    designModule?: {
      phases?: string[];
    };
    statusModule?: {
      overallStatus?: string;
    };
    sponsorCollaboratorsModule?: {
      leadSponsor?: {
        name?: string;
        class?: string;
      };
    };
    descriptionModule?: {
      briefSummary?: string;
      detailedDescription?: string;
    };
    eligibilityModule?: {
      eligibilityCriteria?: string;
    };
    contactsLocationsModule?: {
      locations?: Array<{
        facility?: string;
        city?: string;
        state?: string;
        country?: string;
      }>;
    };
  };
}

const mapPhase = (phases?: string[]): TrialPhase => {
  if (!phases || phases.length === 0) return "Phase II";
  const p = phases[0].toUpperCase();
  if (p.includes("PHASE1") || p.includes("PHASE 1") || p === "EARLY_PHASE1") return "Phase I";
  if (p.includes("PHASE2") || p.includes("PHASE 2")) return "Phase II";
  if (p.includes("PHASE3") || p.includes("PHASE 3")) return "Phase III";
  if (p.includes("PHASE4") || p.includes("PHASE 4")) return "Phase IV";
  return "Phase II";
};

const mapStatus = (status?: string): TrialStatus => {
  if (!status) return "Recruiting";
  const s = status.toUpperCase();
  if (s.includes("RECRUITING") || s.includes("NOT_YET_RECRUITING")) return "Recruiting";
  if (s.includes("COMPLETED") || s.includes("TERMINATED")) return "Completed";
  return "Active";
};

const mapSponsorType = (classType?: string): SponsorType => {
  if (!classType) return "Academic";
  const c = classType.toUpperCase();
  if (c.includes("INDUSTRY")) return "Pharma/Biotech";
  if (c.includes("NIH") || c.includes("FED")) return "Government";
  if (c.includes("OTHER_GOV")) return "Government";
  return "Academic";
};

/**
 * Transform a ClinicalTrials.gov API v2 study into Shaktipeeth Trial format
 */
export function transformGovStudyToTrial(study: ClinicalTrialsGovStudy): Trial {
  const p = study.protocolSection || {};
  const idModule = p.identificationModule || {};
  const condModule = p.conditionsModule || {};
  const designModule = p.designModule || {};
  const statusModule = p.statusModule || {};
  const sponsorModule = p.sponsorCollaboratorsModule || {};
  const descModule = p.descriptionModule || {};
  const eligModule = p.eligibilityModule || {};
  const locModule = p.contactsLocationsModule || {};

  const locations = locModule.locations || [];
  const primaryLoc = locations[0] || {};
  const city = primaryLoc.city || "Mumbai";
  const state = primaryLoc.state || primaryLoc.country || "Maharashtra";

  const sites = locations
    .map((l) => [l.facility, l.city, l.country].filter(Boolean).join(", "))
    .filter((s) => s.length > 0)
    .slice(0, 5);

  const rawCriteria = eligModule.eligibilityCriteria || "";
  const inclusion: string[] = [];
  const exclusion: string[] = [];

  if (rawCriteria) {
    const parts = rawCriteria.split(/Exclusion Criteria:/i);
    const incText = parts[0] ? parts[0].replace(/Inclusion Criteria:/i, "") : "";
    const excText = parts[1] || "";

    incText.split("\n").forEach((line) => {
      const clean = line.replace(/^[\s\-*\d.]+\s*/, "").trim();
      if (clean.length > 10 && inclusion.length < 4) inclusion.push(clean);
    });

    excText.split("\n").forEach((line) => {
      const clean = line.replace(/^[\s\-*\d.]+\s*/, "").trim();
      if (clean.length > 10 && exclusion.length < 4) exclusion.push(clean);
    });
  }

  if (inclusion.length === 0) {
    inclusion.push("Confirmed clinical diagnosis requiring active protocol therapy.");
    inclusion.push("Age >= 18 years with documented informed consent.");
  }
  if (exclusion.length === 0) {
    exclusion.push("Uncontrolled active systemic infection or organ dysfunction.");
    exclusion.push("Prior participation in conflicting experimental drug protocol within 30 days.");
  }

  return {
    id: idModule.nctId || `NCT-${Math.random().toString(36).substring(2, 9)}`,
    title: idModule.briefTitle || idModule.officialTitle || "Clinical Study Protocol",
    area: condModule.conditions?.[0] || "Oncology & Rare Diseases",
    phase: mapPhase(designModule.phases),
    location: city,
    state: state,
    status: mapStatus(statusModule.overallStatus),
    sponsorType: mapSponsorType(sponsorModule.leadSponsor?.class),
    sponsor: sponsorModule.leadSponsor?.name || "Consortium Sponsor Network",
    principalInvestigator: "Lead Principal Investigator",
    description: descModule.briefSummary || "Clinical trial studying therapeutic interventions and clinical outcomes.",
    fullDescription: descModule.detailedDescription || descModule.briefSummary || "Comprehensive clinical trial evaluating safety, efficacy, and therapeutic response across participating hospital sites.",
    eligibility: eligModule.eligibilityCriteria || "Standard clinical trial eligibility criteria apply.",
    inclusion,
    exclusion,
    sites: sites.length > 0 ? sites : [`${city} Medical Center, ${state}`],
  };
}

/**
 * Fetch real live clinical trials from ClinicalTrials.gov REST API v2
 * Free public API — no API key required!
 */
export async function fetchLiveClinicalTrialsFromGov(
  searchTerm: string = "cancer",
  location: string = "India",
  pageSize: number = 10,
  signal?: AbortSignal
): Promise<Trial[]> {
  try {
    const params = new URLSearchParams({
      "query.term": searchTerm,
      "query.locn": location,
      pageSize: pageSize.toString(),
    });

    const response = await fetch(`https://clinicaltrials.gov/api/v2/studies?${params.toString()}`, { signal });
    if (!response.ok) {
      throw new Error(`ClinicalTrials.gov API returned HTTP status ${response.status}`);
    }

    const json = await response.json();
    const studies: ClinicalTrialsGovStudy[] = json.studies || [];

    return studies.map(transformGovStudyToTrial);
  } catch (error) {
    if ((error as Error)?.name === "AbortError") return [];
    console.warn("Failed to fetch live trials from ClinicalTrials.gov API, falling back to local dataset:", error);
    return [];
  }
}

export async function fetchClinicalTrialByNctId(nctId: string, signal?: AbortSignal): Promise<Trial | null> {
  if (!/^NCT\d+$/i.test(nctId.trim())) return null;
  try {
    const response = await fetch(
      `https://clinicaltrials.gov/api/v2/studies/${encodeURIComponent(nctId.trim().toUpperCase())}`,
      { signal }
    );
    if (!response.ok) return null;
    const study: ClinicalTrialsGovStudy = await response.json();
    return transformGovStudyToTrial(study);
  } catch (error) {
    if ((error as Error)?.name === "AbortError") return null;
    return null;
  }
}
