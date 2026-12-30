/**
 * Simulated AI extraction function. 
 * In a real application, this would send the document to an OCR/AI service
 * (like Google Cloud DocumentAI, Amazon Textract, or Gemini Vision) to extract 
 * structured medical entities and summarized clinical context.
 */
export async function extractMedicalInfo(fileName: string, diagnosis: string): Promise<string> {
  return new Promise((resolve) => {
    // Simulate API delay
    setTimeout(() => {
      const lowerFile = fileName.toLowerCase();
      const lowerDiag = (diagnosis || "").toLowerCase();
      
      let extracted = `Patient presents with history of ${diagnosis || "undisclosed condition"}. `;
      
      if (lowerDiag.includes("leukemia")) {
        extracted += "Biopsy indicates presence of Philadelphia chromosome (Ph+). High white blood cell count. Fit for targeted therapy.";
      } else if (lowerDiag.includes("breast cancer")) {
        extracted += "Pathology report: ER+, PR+, HER2-. Stage IIA. No lymph node involvement detected in recent scan.";
      } else if (lowerDiag.includes("lung cancer")) {
        extracted += "NSCLC confirmed. EGFR mutation positive. PD-L1 expression >50%.";
      } else if (lowerFile.includes("blood") || lowerFile.includes("cbc")) {
        extracted += "CBC shows mild anemia. Platelets within normal range.";
      } else if (lowerFile.includes("scan") || lowerFile.includes("mri") || lowerFile.includes("ct")) {
        extracted += "Imaging shows localized mass, no distant metastasis observed.";
      } else {
        extracted += "Standard baseline vitals. No major contraindications for investigational treatments.";
      }
      
      resolve(`[Simulated extraction preview — verify manually] ${extracted}`);
    }, 1500); // 1.5s delay to simulate network call
  });
}
