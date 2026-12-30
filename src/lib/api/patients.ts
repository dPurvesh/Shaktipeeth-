import { assertSupabase, pickValidValue } from "./shared";
import { getDocumentUrl } from "./storage";

export type PatientProfileTableData = {
  name?: string;
  email?: string;
  dateOfBirth?: string;
  gender?: string;
  contactNumber?: string;
  state?: string;
  city?: string;
  bloodGroup: string;
  allergies: string;
  currentMedications: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactRelation: string;
  diagnosis?: string;
  cancerStage?: string;
  documentPath?: string;
  extractedInfo?: string;
};

export async function fetchPatientProfile() {
  const client = assertSupabase();
  const { data: userData } = await client.auth.getUser();
  if (!userData.user) return null;

  const { data, error } = await client.from("patient_profiles").select("*").eq("user_id", userData.user.id).maybeSingle();
  if (error) throw error;

  const userEmail = userData.user.email || "";
  let reg: any = null;
  if (userEmail) {
    const { data: regData } = await client.from("patient_registrations").select("*").ilike("email", userEmail).maybeSingle();
    reg = regData;
  }

  if (!data && !reg) return null;

  return {
    name: data?.full_name || reg?.name || "",
    email: data?.email || reg?.email || userEmail,
    dateOfBirth: data?.date_of_birth || reg?.date_of_birth || "",
    gender: data?.gender || reg?.gender || "",
    contact: data?.contact_number || reg?.contact || "",
    state: data?.state || reg?.state || "",
    city: data?.city || reg?.city || "",
    bloodGroup: data?.blood_group || reg?.blood_group || "",
    allergies: data?.allergies || "",
    currentMedications: data?.current_medications || "",
    emergencyContactName: data?.emergency_contact_name || "",
    emergencyContact: data?.emergency_contact_phone || "",
    emergencyContactRelation: data?.emergency_contact_relation || "",
    diagnosis: data?.diagnosis || reg?.diagnosis || "",
    cancerStage: data?.cancer_stage || "",
    documentPath: data?.document_path || "",
    extractedInfo: data?.extracted_info || "",
  };
}

export async function savePatientProfile(profile: PatientProfileTableData) {
  const client = assertSupabase();
  const { data: userData } = await client.auth.getUser();
  if (!userData.user) throw new Error("Must be logged in to save profile");
  
  const userEmail = profile.email || userData.user.email || "";
  const fullName = profile.name || userData.user.user_metadata?.full_name || (userEmail ? userEmail.split("@")[0] : "Patient");

  const payload: any = {
    user_id: userData.user.id,
    email: userEmail,
    full_name: fullName,
    blood_group: profile.bloodGroup,
    allergies: profile.allergies,
    current_medications: profile.currentMedications,
    emergency_contact_name: profile.emergencyContactName,
    emergency_contact_phone: profile.emergencyContactPhone,
    emergency_contact_relation: profile.emergencyContactRelation,
    diagnosis: profile.diagnosis,
    updated_at: new Date().toISOString()
  };

  // Only include these fields if they have a real value — otherwise Supabase UPSERT
  // would overwrite existing saved data with null on every login sync.
  if (profile.cancerStage !== undefined && profile.cancerStage !== "") payload.cancer_stage = profile.cancerStage;
  if (profile.documentPath !== undefined && profile.documentPath !== "") payload.document_path = profile.documentPath;
  if (profile.extractedInfo !== undefined && profile.extractedInfo !== "") payload.extracted_info = profile.extractedInfo;

  if (profile.dateOfBirth) payload.date_of_birth = profile.dateOfBirth;
  if (profile.gender) payload.gender = profile.gender;
  if (profile.contactNumber) payload.contact_number = profile.contactNumber;
  if (profile.state) payload.state = profile.state;
  if (profile.city) payload.city = profile.city;
  
  const { error } = await client.from("patient_profiles").upsert(payload, { onConflict: 'user_id' });
  if (error) {
    console.error("UPSERT ERROR:", error);
    throw new Error(error.message);
  }

  // Also sync to patient_registrations if a registration record exists or create/update it
  try {
    const regPayload: any = {
      name: fullName,
      email: userEmail,
      diagnosis: profile.diagnosis,
      blood_group: profile.bloodGroup
    };
    if (profile.dateOfBirth) regPayload.date_of_birth = profile.dateOfBirth;
    if (profile.gender) regPayload.gender = profile.gender;
    if (profile.contactNumber) regPayload.contact = profile.contactNumber;
    if (profile.state) regPayload.state = profile.state;
    if (profile.city) regPayload.city = profile.city;

    if (userEmail) {
      await client.from("patient_registrations").update(regPayload).ilike("email", userEmail);
    }
  } catch (e) {
    console.warn("Could not sync to patient_registrations:", e);
  }
}

export async function toggleTrialBookmark(trialId: string, isBookmarked: boolean) {
  const client = assertSupabase();
  const { data: userData } = await client.auth.getUser();
  if (!userData.user) throw new Error("Must be logged in");
  
  if (isBookmarked) {
    const { error } = await client.from("patient_bookmarks").insert({ user_id: userData.user.id, trial_id: trialId });
    if (error && error.code !== '23505') throw error; // Ignore unique constraint violation
  } else {
    const { error } = await client.from("patient_bookmarks").delete().eq("user_id", userData.user.id).eq("trial_id", trialId);
    if (error) throw error;
  }
}

export async function fetchPatientBookmarks() {
  const client = assertSupabase();
  const { data: userData } = await client.auth.getUser();
  if (!userData.user) return [];
  const { data, error } = await client.from("patient_bookmarks").select("trial_id").eq("user_id", userData.user.id);
  if (error) throw error;
  return data.map(r => r.trial_id as string);
}


export async function savePatientDocumentMetadata(
  patientEmail: string,
  documentType: string,
  documentUrl: string,
  extractedInfo = ""
) {
  const client = assertSupabase();
  const { error } = await client.from("medical_documents").insert({
    patient_email: patientEmail,
    document_type: documentType,
    document_url: documentUrl,
    extracted_info: extractedInfo || null,
  });
  if (error) throw error;
}

export async function fetchPatientMedicalDocuments(patientEmail: string) {
  const client = assertSupabase();
  const cleanEmail = patientEmail.trim().toLowerCase();

  // 1. Fetch from patient_profiles for legacy/primary document (document_path)
  let profData: any = null;
  const { data: regData } = await client.from("patient_registrations").select("user_id").ilike("email", cleanEmail).maybeSingle();
  
  if (regData?.user_id) {
    const { data: p1 } = await client.from("patient_profiles").select("document_path, extracted_info, updated_at").eq("user_id", regData.user_id).maybeSingle();
    profData = p1;
  }
  if (!profData) {
    const { data: p2 } = await client.from("patient_profiles").select("document_path, extracted_info, updated_at").ilike("email", cleanEmail).maybeSingle();
    profData = p2;
  }
  // 2. Try to fetch from medical_documents (if table exists/is used)
  let additionalDocs: any[] = [];
  try {
    const { data: medDocs } = await client.from("medical_documents").select("*").ilike("patient_email", cleanEmail);
    if (medDocs) additionalDocs = medDocs;
  } catch (e) {}

  const results: any[] = [];

  // Helper: get a signed URL for a storage path or URL
  async function toSignedUrl(storagePath: string): Promise<string> {
    if (!storagePath) return "";
    if (storagePath.startsWith("blob:") || storagePath.startsWith("data:")) return storagePath;
    const url = await getDocumentUrl(storagePath);
    return url || storagePath;
  }

  // Add main profile document if exists
  if (profData && profData.document_path) {
    const fileName = profData.document_path.split('/').pop() || "Medical Record";
    const signedUrl = await toSignedUrl(profData.document_path);
    results.push({
      id: "profile_doc_" + Date.now(),
      documentType: fileName,
      documentUrl: signedUrl || profData.document_path,
      storagePath: profData.document_path,
      uploadedAt: profData.updated_at ? new Date(profData.updated_at).toLocaleDateString() : new Date().toLocaleDateString(),
      extractedInfo: profData.extracted_info
    });
  }

  // Add additional documents
  for (const doc of additionalDocs) {
    const signedUrl = await toSignedUrl(doc.document_url || "");
    results.push({
      id: doc.id,
      documentType: doc.document_type || "Document",
      documentUrl: signedUrl || doc.document_url,
      storagePath: doc.document_url,
      uploadedAt: doc.uploaded_at ? new Date(doc.uploaded_at).toLocaleDateString() : new Date().toLocaleDateString()
    });
  }

  // Also check local storage fallback
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const rawLocal = localStorage.getItem(`shaktipeeth-patient-profile:${cleanEmail}`);
      if (rawLocal) {
        const localProfile = JSON.parse(rawLocal);
        if (localProfile.documentPath && !results.find(r => r.storagePath === localProfile.documentPath)) {
          const fileName = localProfile.documentPath.split('/').pop() || "Local Medical Record";
          const signedUrl = await toSignedUrl(localProfile.documentPath);
          results.push({
            id: "local_doc_" + Date.now() + Math.random(),
            documentType: fileName,
            documentUrl: signedUrl || localProfile.documentPath,
            storagePath: localProfile.documentPath,
            uploadedAt: new Date().toLocaleDateString(),
            extractedInfo: localProfile.extractedInfo
          });
        }
      }
    }
  } catch (e) {}

  return results;
}

// ============================================================
// PATIENT ADVOCATE - Code & Connection Functions
// Mirrors the doctor_codes / patient_doctor_connections pattern
// ============================================================
