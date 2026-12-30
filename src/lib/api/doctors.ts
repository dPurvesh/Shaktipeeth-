import { assertSupabase, pickValidValue } from "./shared";

export async function fetchDoctorPatientConnections(doctorEmail: string) {
  const client = assertSupabase();
  try {
    const { data, error } = await client.from("patient_doctor_connections").select("*").ilike("doctor_email", doctorEmail).order("created_at", { ascending: false });
    if (error) return [];
    return (data || []).map(d => ({
      id: d.id,
      patientId: d.patient_id,
      patientEmail: d.patient_email,
      doctorEmail: d.doctor_email,
      status: d.status,
      consentExpiresAt: d.consent_expires_at,
      createdAt: d.created_at
    }));
  } catch (err) {
    return [];
  }
}

export async function updatePatientConnectionStatus(id: string, status: "Approved" | "Rejected" | "Disconnected") {
  const client = assertSupabase();
  const updatePayload: any = { status };
  if (status === "Approved") {
    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + 6); // 6 months consent
    updatePayload.consent_expires_at = expiresAt.toISOString();
  }
  const { error } = await client.from("patient_doctor_connections").update(updatePayload).eq("id", id);
  if (error) throw error;
}

export async function fetchPatientDoctorConnectionsForPatient(patientEmail: string) {
  const client = assertSupabase();
  try {
    const { data, error } = await client.from("patient_doctor_connections").select("*").ilike("patient_email", patientEmail).order("created_at", { ascending: false });
    if (error) {
      console.warn("fetchPatientDoctorConnectionsForPatient warning:", error.message);
      return [];
    }
    // Enrich with sanitized 0008 view (patient_connected_doctors_view)
    const { data: viewRows } = await client
      .from("patient_connected_doctors_view")
      .select("connection_id, doctor_name, hospital_name")
      .ilike("patient_email", patientEmail);
    const viewMap = new Map((viewRows || []).map((row: any) => [row.connection_id, row]));

    const enrichedData = (data || []).map((d) => {
      const match = viewMap.get(d.id);
      return {
        id: d.id,
        doctorEmail: d.doctor_email,
        doctorName: match?.doctor_name || d.doctor_email,
        organization: match?.hospital_name || "",
        status: d.status,
        createdAt: d.created_at,
        consentExpiresAt: d.consent_expires_at
      };
    });
    return enrichedData;
  } catch (err) {
    console.warn("fetchPatientDoctorConnectionsForPatient error:", err);
    return [];
  }
}

export async function getOrGenerateDoctorCode(email: string): Promise<string> {
  const client = assertSupabase();
  const { data } = await client.from("doctor_codes").select("doctor_code").eq("doctor_email", email).maybeSingle();
  
  if (data?.doctor_code) {
    return data.doctor_code;
  }
  
  const newCode = "DOC-" + Math.random().toString(36).substring(2, 8).toUpperCase();
  const { error } = await client.from("doctor_codes").insert({
    doctor_code: newCode,
    doctor_email: email
  });
  
  if (error && error.code === '23505') {
     const { data: retryData } = await client.from("doctor_codes").select("doctor_code").eq("doctor_email", email).maybeSingle();
     return retryData?.doctor_code || newCode;
  } else if (error) {
     throw error;
  }
  
  return newCode;
}

export async function inviteDoctorByCode(patientEmail: string, doctorCode: string) {
  const client = assertSupabase();
  const cleanCode = doctorCode.trim().toUpperCase();
  const cleanPatientEmail = patientEmail.trim();

  let targetDoctorEmail = "";

  // 1. Try secure RPC lookup first
  const { data: rpcData, error: rpcErr } = await client.rpc("lookup_doctor_code", { p_code: cleanCode });
  if (!rpcErr && Array.isArray(rpcData) && rpcData.length > 0 && rpcData[0]?.doctor_email) {
    targetDoctorEmail = rpcData[0].doctor_email;
  } else {
    // 2. Fallback to direct query if migration 0005 is pending
    const { data, error: codeErr } = await client
      .from("doctor_codes")
      .select("doctor_email")
      .ilike("doctor_code", cleanCode)
      .maybeSingle();

    if (codeErr || !data) throw new Error("Invalid Doctor Code. Please check and try again.");
    targetDoctorEmail = data.doctor_email;
  }

  const { data: existing } = await client
    .from("patient_doctor_connections")
    .select("id")
    .ilike("patient_email", cleanPatientEmail)
    .ilike("doctor_email", targetDoctorEmail)
    .maybeSingle();

  if (existing) {
    throw new Error("Connection request already exists with this Doctor.");
  }

  const { error } = await client.from("patient_doctor_connections").insert({
    patient_email: cleanPatientEmail,
    doctor_email: targetDoctorEmail,
    status: "Pending"
  });
  if (error) throw error;
}


export async function fetchDoctorPatients(doctorEmail: string) {
  const client = assertSupabase();
  let conns: any[] = [];
  try {
    const { data, error: connsErr } = await client
      .from("patient_doctor_connections")
      .select("*")
      .ilike("doctor_email", doctorEmail)
      .eq("status", "Approved")
      .order("created_at", { ascending: false });
    if (connsErr) return [];
    conns = data || [];
  } catch (e) {
    return [];
  }
  
  if (!conns || conns.length === 0) return [];
  
  // Try to fetch registrations and profiles to enrich patient info
  let registrations: any[] = [];
  let profiles: any[] = [];
  try {
    const patientEmails = conns.map((c: any) => c.patient_email).filter(Boolean);
    if (patientEmails.length > 0) {
      const [regRes] = await Promise.all([
        client.from("patient_registrations").select("*").in("email", patientEmails)
      ]);
      registrations = regRes.data || [];
      
      const userIds = registrations.map((r: any) => r.user_id).filter(Boolean);
      
      // Fetch by BOTH email (if user_id was null in registrations) AND user_id (if email was null in profiles)
      // Supabase PostgREST allows chaining .or() but using two separate queries and merging is safer and simpler for arrays.
      const [profByEmailRes, profByIdRes] = await Promise.all([
        client.from("patient_profiles").select("*").in("email", patientEmails),
        userIds.length > 0 ? client.from("patient_profiles").select("*").in("user_id", userIds) : Promise.resolve({ data: [] })
      ]);
      
      const combinedProfiles = [...(profByEmailRes.data || []), ...(profByIdRes.data || [])];
      // Deduplicate by ID
      profiles = Array.from(new Map(combinedProfiles.map(p => [p.id, p])).values());
    }
  } catch (e) {
    console.warn("Could not fetch patient info:", e);
  }
  
  return conns.map((conn: any) => {
    const cleanEmail = (conn.patient_email || "").trim().toLowerCase();

    const matchedReg = registrations.find(
      (r: any) => r.email && r.email.trim().toLowerCase() === cleanEmail
    );
    const matchedProf = profiles.find(
      (p: any) => 
        (p.email && p.email.trim().toLowerCase() === cleanEmail) ||
        (matchedReg && p.user_id && p.user_id === matchedReg.user_id) ||
        (p.id && matchedReg && p.user_id === matchedReg.user_id) // Fallback just in case
    );

    // Local storage fallback for client-side demo data / local state
    let localProfile: any = null;
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        const rawLocal = localStorage.getItem(`shaktipeeth-patient-profile:${cleanEmail}`);
        if (rawLocal) localProfile = JSON.parse(rawLocal);
      }
    } catch (e) {}
    
    const email = conn.patient_email || matchedProf?.email || matchedReg?.email || localProfile?.email;
    const name = pickValidValue(matchedProf?.full_name, matchedReg?.name, localProfile?.name) || (email ? email.split("@")[0] : "Patient");
    const diagnosis = pickValidValue(matchedProf?.diagnosis, matchedReg?.diagnosis, localProfile?.diagnosis) || "Not specified";
    const gender = pickValidValue(matchedProf?.gender, matchedReg?.gender, localProfile?.gender) || "Not specified";
    const dateOfBirth = pickValidValue(matchedProf?.date_of_birth, matchedReg?.date_of_birth, localProfile?.dateOfBirth);
    const bloodGroup = pickValidValue(matchedProf?.blood_group, matchedReg?.blood_group, localProfile?.bloodGroup);
    const cancerStage = pickValidValue(matchedReg?.cancer_stage, matchedProf?.cancer_stage, localProfile?.cancerStage);
    const dateDiagnosed = pickValidValue(matchedReg?.date_diagnosed, matchedProf?.date_diagnosed, localProfile?.dateDiagnosed);

    return {
      id: matchedReg?.id || matchedProf?.id || conn.id,
      name,
      email,
      diagnosis,
      gender,
      dateOfBirth,
      bloodGroup,
      cancerStage,
      dateDiagnosed,
      createdAt: matchedReg?.created_at
        ? new Date(matchedReg.created_at).toLocaleDateString()
        : conn.created_at
        ? new Date(conn.created_at).toLocaleDateString()
        : new Date().toLocaleDateString(),
      connectionId: conn.id,
      consentExpiresAt: conn.consent_expires_at
    };
  });
}

export async function updatePatientMedicalDetails(patientEmail: string, details: {
  bloodGroup?: string;
  diagnosis?: string;
  cancerStage?: string;
  gender?: string;
  dateOfBirth?: string;
  allergies?: string;
  currentMedications?: string;
}) {
  const client = assertSupabase();
  const cleanEmail = patientEmail.trim().toLowerCase();

  // 1. Update patient_registrations if record exists
  const regPayload: any = {};
  if (details.gender !== undefined) regPayload.gender = details.gender;
  if (details.dateOfBirth !== undefined) regPayload.date_of_birth = details.dateOfBirth;

  if (Object.keys(regPayload).length > 0) {
    try {
      await client.from("patient_registrations")
        .update(regPayload)
        .ilike("email", cleanEmail);
    } catch (e) {
      console.warn("Could not update patient_registrations:", e);
    }
  }

  // 2. Update patient_profiles if record exists
  try {
    const profPayload: any = { updated_at: new Date().toISOString() };
    if (details.bloodGroup !== undefined) profPayload.blood_group = details.bloodGroup;
    if (details.diagnosis !== undefined) profPayload.diagnosis = details.diagnosis;
    if (details.allergies !== undefined) profPayload.allergies = details.allergies;
    if (details.currentMedications !== undefined) profPayload.current_medications = details.currentMedications;
    if (details.cancerStage !== undefined) profPayload.cancer_stage = details.cancerStage;
    if (details.gender !== undefined) profPayload.gender = details.gender;
    if (details.dateOfBirth !== undefined) profPayload.date_of_birth = details.dateOfBirth;

    const { data: reg } = await client.from("patient_registrations").select("user_id").ilike("email", cleanEmail).maybeSingle();
    if (reg?.user_id) {
      profPayload.user_id = reg.user_id;
      await client.from("patient_profiles").upsert(profPayload, { onConflict: "user_id" });
    }
  } catch (e) {
    console.warn("Could not update patient_profiles:", e);
  }
}

export async function sendConsentRequest(patientEmail: string, doctorEmail: string, trialId: string, sponsorName: string) {
  const client = assertSupabase();
  const { error } = await client.from("patient_consents").insert({
    patient_email: patientEmail,
    doctor_email: doctorEmail,
    trial_id: trialId,
    sponsor_name: sponsorName,
    consent_status: "pending"
  });
  if (error) throw error;
}

export async function fetchPatientConsentRequests(patientEmail: string) {
  const client = assertSupabase();
  try {
    const { data, error } = await client.from("patient_consents").select("*, trials(title)").ilike("patient_email", patientEmail).order("consent_requested_at", { ascending: false });
    if (error) {
      console.warn("fetchPatientConsentRequests warning:", error.message);
      return [];
    }
    return (data || []).map((d: any) => ({
      id: d.id,
      doctorEmail: d.doctor_email,
      trialId: d.trial_id,
      trialTitle: d.trials?.title || "Unknown Trial",
      sponsorName: d.sponsor_name,
      status: d.consent_status,
      requestedAt: d.consent_requested_at,
      givenAt: d.consent_given_at
    }));
  } catch (err) {
    console.warn("fetchPatientConsentRequests error:", err);
    return [];
  }
}

export async function fetchDoctorConsentRequests(doctorEmail: string) {
  const client = assertSupabase();
  try {
    const { data, error } = await client.from("patient_consents").select("*, trials(title)").ilike("doctor_email", doctorEmail).order("consent_requested_at", { ascending: false });
    if (error) return [];
    return (data || []).map((d: any) => ({
    id: d.id,
    patientEmail: d.patient_email,
    trialId: d.trial_id,
    trialTitle: d.trials?.title || "Unknown Trial",
    sponsorName: d.sponsor_name,
    status: d.consent_status,
    requestedAt: d.consent_requested_at,
    givenAt: d.consent_given_at
  }));
  } catch (err) {
    return [];
  }
}

export async function updateConsentStatus(id: string, status: "approved" | "declined") {
  const client = assertSupabase();
  const updatePayload = {
    consent_status: status,
    consent_given_at: status === "approved" ? new Date().toISOString() : null
  };
  const { error } = await client.from("patient_consents").update(updatePayload).eq("id", id);
  if (error) throw error;
}

export async function submitPIApplication(email: string, name: string, trialTitle: string) {
  const client = assertSupabase();
  const { error } = await client.from("stakeholder_trial_proposals").insert({
    email,
    contact_name: name,
    organization: "Investigator Applicant",
    stakeholder_type: "Doctor / Investigator",
    trial_title: trialTitle,
    status: "Pending review",
    message: "Automated PI Application from Doctor Dashboard"
  });
  if (error) throw error;
}

export async function fetchActiveTreatments(doctorEmail: string) {
  const client = assertSupabase();
  const patients = await fetchDoctorPatients(doctorEmail);
  if (patients.length === 0) return [];
  const patientEmails = patients.map(p => p.email);
  try {
    const { data, error } = await client.from("trial_applications").select("*").in("patient_email", patientEmails).in("status", ["Accepted", "Enrolled"]);
    if (error) return [];
    return (data || []).map((d: any) => ({
      id: d.id,
      patientEmail: d.patient_email,
      trialId: d.trial_id,
      trialTitle: d.trial_title,
      status: d.status,
      submittedAt: d.submitted_at
    }));
  } catch (err) {
    return [];
  }
}

export async function fetchPatientActiveTreatments(patientEmail: string) {
  const client = assertSupabase();
  const { data, error } = await client
    .from("trial_applications")
    .select("id, trial_id, trial_title, doctor_name, doctor_contact, cancer_type, cancer_stage, status, created_at, pharma_reviewed_at")
    .ilike("patient_email", patientEmail)
    .in("status", ["Accepted", "Enrolled"])
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []).map((item: any) => ({
    id: item.id,
    trialId: item.trial_id,
    trialTitle: item.trial_title,
    doctorName: item.doctor_name,
    doctorContact: item.doctor_contact,
    cancerType: item.cancer_type,
    cancerStage: item.cancer_stage,
    status: item.status,
    startedAt: item.pharma_reviewed_at || item.created_at,
  }));
}

export async function fetchMyDoctorProfile(email: string): Promise<{
  doctorName: string;
  hospitalName: string;
  phone: string;
  city: string;
  state: string;
  specialization: string;
  nmrNumber: string;
} | null> {
  const client = assertSupabase();
  const { data, error } = await client
    .from("doctor_verifications")
    .select("doctor_name, hospital_name, phone, city, state, specialization, nmr_number")
    .ilike("email", email.trim())
    .maybeSingle();
  if (error || !data) return null;
  return {
    doctorName: data.doctor_name || "",
    hospitalName: data.hospital_name || "",
    phone: data.phone || "",
    city: data.city || "",
    state: data.state || "",
    specialization: data.specialization || "",
    nmrNumber: data.nmr_number || "",
  };
}

export async function submitTreatmentLog(payload: any) {
  const client = assertSupabase();
  const { error } = await client.from("treatment_logs").insert(payload);
  if (error) throw error;
}
