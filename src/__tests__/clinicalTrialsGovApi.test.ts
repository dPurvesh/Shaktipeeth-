import { describe, expect, it } from "vitest";
import { transformGovStudyToTrial } from "../lib/clinicalTrialsGovApi";

describe("transformGovStudyToTrial", () => {
  it("maps a ClinicalTrials.gov v2 study payload into a Trial", () => {
    const trial = transformGovStudyToTrial({
      protocolSection: {
        identificationModule: {
          nctId: "NCT01234567",
          briefTitle: "Phase III Lung Oncology Study",
        },
        conditionsModule: {
          conditions: ["Lung Cancer"],
        },
        designModule: {
          phases: ["PHASE3"],
        },
        statusModule: {
          overallStatus: "RECRUITING",
        },
        sponsorCollaboratorsModule: {
          leadSponsor: { name: "Acme Pharma", class: "INDUSTRY" },
        },
        contactsLocationsModule: {
          locations: [{ facility: "City Hospital", city: "Pune", state: "Maharashtra", country: "India" }],
        },
      },
    });

    expect(trial.id).toBe("NCT01234567");
    expect(trial.phase).toBe("Phase III");
    expect(trial.status).toBe("Recruiting");
    expect(trial.sponsorType).toBe("Pharma/Biotech");
    expect(trial.location).toBe("Pune");
    expect(trial.area).toBe("Lung Cancer");
  });
});
