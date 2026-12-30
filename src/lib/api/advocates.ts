import { assertSupabase, pickValidValue } from "./shared";

export async function getOrGenerateAdvocateCode(email: string): Promise<string> {
  const client = assertSupabase();
  const { data } = await client
    .from("patient_advocate_codes")
    .select("advocate_code")
    .eq("advocate_email", email)
    .maybeSingle();

  if (data?.advocate_code) {
    return data.advocate_code;
  }

  const newCode = "ADV-" + Math.random().toString(36).substring(2, 8).toUpperCase();
  const { error } = await client.from("patient_advocate_codes").insert({
    advocate_code: newCode,
    advocate_email: email,
  });

  if (error && error.code === "23505") {
    // Unique conflict — fetch again
    const { data: retryData } = await client
      .from("patient_advocate_codes")
      .select("advocate_code")
      .eq("advocate_email", email)
      .maybeSingle();
    return retryData?.advocate_code || newCode;
  } else if (error) {
    throw error;
  }

  return newCode;
}

export async function logAuditEvent(eventType: string, _actorEmail: string, targetEmail: string, details: Record<string, any> = {}) {
  try {
    const client = assertSupabase();
    const { error } = await client.rpc("log_audit_event", {
      p_event_type: eventType,
      p_target_email: targetEmail,
      p_details: details,
    });
    if (error && import.meta.env.DEV) {
      console.warn("Failed to log audit event via RPC:", error.message);
    }
  } catch (err) {
    if (import.meta.env.DEV) {
      console.warn("Failed to log audit event:", err);
    }
  }
}

export async function inviteAdvocateByCode(patientEmail: string, advocateCode: string) {
  const client = assertSupabase();
  const cleanCode = advocateCode.trim().toUpperCase();
  const cleanPatientEmail = patientEmail.trim();

  let targetAdvocateEmail = "";

  // 1. Try secure RPC lookup first
  const { data: rpcData, error: rpcErr } = await client.rpc("lookup_advocate_code", { p_code: cleanCode });
  if (!rpcErr && Array.isArray(rpcData) && rpcData.length > 0 && rpcData[0]?.advocate_email) {
    targetAdvocateEmail = rpcData[0].advocate_email;
  } else {
    // 2. Fallback to direct query if migration 0005 is pending
    const { data, error: codeErr } = await client
      .from("patient_advocate_codes")
      .select("advocate_email")
      .ilike("advocate_code", cleanCode)
      .maybeSingle();

    if (codeErr || !data) throw new Error("Invalid Advocate Code. Please check and try again.");
    targetAdvocateEmail = data.advocate_email;
  }

  const { data: existing } = await client
    .from("patient_advocate_connections")
    .select("id")
    .ilike("patient_email", cleanPatientEmail)
    .ilike("advocate_email", targetAdvocateEmail)
    .maybeSingle();

  if (existing) {
    throw new Error("Connection request already exists with this Patient Advocate.");
  }

  const { error } = await client.from("patient_advocate_connections").insert({
    patient_email: cleanPatientEmail,
    advocate_email: targetAdvocateEmail,
    status: "Pending",
  });
  if (error) throw error;
  
  await logAuditEvent("PA_CONNECTION_REQUEST", cleanPatientEmail, targetAdvocateEmail, { status: "Pending" });
}

export async function fetchAdvocatePatientConnections(advocateEmail: string) {
  const client = assertSupabase();
  try {
    const { data, error } = await client
      .from("patient_advocate_connections")
      .select("*")
      .ilike("advocate_email", advocateEmail.trim())
      .order("created_at", { ascending: false });
    if (error) {
      console.warn("fetchAdvocatePatientConnections warning:", error.message);
      return [];
    }

    // Enrich with patient info (conditionally exposed)
    const connections = data || [];
    let registrations: any[] = [];
    let profiles: any[] = [];
    try {
      const patientEmails = connections.map(c => c.patient_email).filter(Boolean);
      if (patientEmails.length > 0) {
        const [regRes] = await Promise.all([
          client
            .from("patient_registrations")
            .select("user_id, email, city, name, contact, diagnosis, cancer_stage")
            .in("email", patientEmails)
        ]);
        registrations = regRes.data || [];
        
        const userIds = registrations.map((r: any) => r.user_id).filter(Boolean);
        
        const [profByEmailRes, profByIdRes] = await Promise.all([
          client
            .from("patient_profiles")
            .select("user_id, email, cancer_stage, diagnosis, full_name, city")
            .in("email", patientEmails),
          userIds.length > 0
            ? client
                .from("patient_profiles")
                .select("user_id, email, cancer_stage, diagnosis, full_name, city")
                .in("user_id", userIds)
            : Promise.resolve({ data: [] })
        ]);
        
        const combinedProfiles = [...(profByEmailRes.data || []), ...(profByIdRes.data || [])];
        profiles = Array.from(new Map(combinedProfiles.map(p => [p.email || p.user_id, p])).values());
      }
    } catch (e) {}

    return Promise.all(connections.map(async (d) => {
      const cleanEmail = (d.patient_email || "").trim().toLowerCase();
      const reg = registrations.find((r: any) => r.email?.trim().toLowerCase() === cleanEmail);
      const prof = profiles.find((p: any) => 
        (p.email && p.email.trim().toLowerCase() === cleanEmail) || 
        (reg && p.user_id === reg.user_id)
      );

      const isAccepted = d.status === "Accepted" || d.status === "Approved";
      
      let localProfile: any = null;
      try {
        if (typeof window !== "undefined" && window.localStorage) {
          const rawLocal = localStorage.getItem(`shaktipeeth-patient-profile:${cleanEmail}`);
          if (rawLocal) localProfile = JSON.parse(rawLocal);
        }
      } catch (e) {}

      // Exposed patient details for connection requests
      const patientName = pickValidValue(prof?.full_name, reg?.name) || (cleanEmail ? cleanEmail.split("@")[0] : "Patient");
      const diagnosis = pickValidValue(prof?.diagnosis, reg?.diagnosis, localProfile?.diagnosis) || "Not specified";
      const cancerStage = pickValidValue(prof?.cancer_stage, reg?.cancer_stage, localProfile?.cancerStage) || "Not specified";
      const city = pickValidValue(prof?.city, reg?.city, localProfile?.city) || "";

      // Contact details: available upon acceptance
      const patientContact = isAccepted ? (pickValidValue(reg?.contact) || "Not specified") : "Available upon acceptance";

      if (isAccepted) {
        // Log that PA accessed PII data
        await logAuditEvent("PA_DATA_ACCESS", advocateEmail.trim(), cleanEmail, { connectionId: d.id });
      }

      return {
        id: d.id,
        patientEmail: d.patient_email,   // kept for internal use (linking recommendations)
        advocateEmail: d.advocate_email,
        status: d.status,
        consentExpiresAt: d.consent_expires_at,
        createdAt: d.created_at,
        
        patientName,
        patientContact,
        diagnosis,
        cancerStage,
        city,
      };
    }));
  } catch (err) {
    console.warn("fetchAdvocatePatientConnections error:", err);
    return [];
  }
}

export async function updateAdvocateConnectionStatus(id: string, status: "Accepted" | "Rejected" | "Disconnected") {
  const client = assertSupabase();
  const updatePayload: Record<string, unknown> = { status };
  if (status === "Accepted") {
    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + 6);
    updatePayload.consent_expires_at = expiresAt.toISOString();
  }
  const { data, error } = await client.from("patient_advocate_connections").update(updatePayload).eq("id", id).select().single();
  if (error) throw error;
  
  if (data) {
    const eventType = status === "Accepted" ? "PA_CONNECTION_ACCEPTED" : status === "Disconnected" ? "PA_CONNECTION_DISCONNECTED" : "PA_CONNECTION_REJECTED";
    await logAuditEvent(eventType, data.advocate_email, data.patient_email, { connectionId: id, status });
  }
}

export async function disconnectAdvocateConnection(id: string, patientEmail: string) {
  const client = assertSupabase();
  const { data, error } = await client.from("patient_advocate_connections").update({ status: "Disconnected" }).eq("id", id).ilike("patient_email", patientEmail).select().single();
  if (error) throw error;
  
  if (data) {
    await logAuditEvent("PA_CONNECTION_DISCONNECTED", patientEmail, data.advocate_email, { connectionId: id, status: "Disconnected" });
  }
}

// ============================================================
// ADVOCATE → PATIENT DOCTOR RECOMMENDATIONS
// ============================================================

/** PA sends a doctor recommendation to a patient */
export async function sendDoctorRecommendation(payload: {
  advocateEmail: string;
  patientEmail: string;
  doctorCode: string;
  doctorName?: string;
  message?: string;
}) {
  const client = assertSupabase();
  const cleanCode = payload.doctorCode.trim().toUpperCase();

  let targetDoctorEmail = "";
  let doctorName = payload.doctorName || "";

  // 1. Try secure RPC lookup first
  const { data: rpcData, error: rpcErr } = await client.rpc("lookup_doctor_code", { p_code: cleanCode });
  if (!rpcErr && Array.isArray(rpcData) && rpcData.length > 0 && rpcData[0]?.doctor_email) {
    targetDoctorEmail = rpcData[0].doctor_email;
    if (!doctorName) doctorName = rpcData[0].doctor_name;
  } else {
    // 2. Fallback to direct query if migration 0005 is pending
    const { data: docData, error: codeErr } = await client
      .from("doctor_codes")
      .select("doctor_email")
      .ilike("doctor_code", cleanCode)
      .maybeSingle();
    if (codeErr || !docData) throw new Error("Invalid Doctor Code. Please check and try again.");
    targetDoctorEmail = docData.doctor_email;

    if (!doctorName) {
      try {
        const { data: doc } = await client
          .from("doctor_verifications")
          .select("doctor_name")
          .ilike("email", targetDoctorEmail)
          .maybeSingle();
        doctorName = doc?.doctor_name || targetDoctorEmail;
      } catch {
        doctorName = targetDoctorEmail;
      }
    }
  }

  // Check not already recommended
  const { data: existing } = await client
    .from("advocate_doctor_recommendations")
    .select("id")
    .ilike("patient_email", payload.patientEmail)
    .ilike("doctor_code", cleanCode)
    .not("status", "eq", "dismissed")
    .maybeSingle();
  if (existing) throw new Error("You have already recommended this doctor to this patient.");

  const { error } = await client.from("advocate_doctor_recommendations").insert({
    advocate_email: payload.advocateEmail,
    patient_email: payload.patientEmail,
    doctor_code: cleanCode,
    doctor_name: doctorName,
    message: payload.message || null,
    status: "sent",
  });
  if (error) throw error;
}

/** Patient fetches doctor recommendations sent by their PA */
export async function fetchDoctorRecommendationsForPatient(patientEmail: string) {
  const client = assertSupabase();
  try {
    const { data, error } = await client
      .from("advocate_doctor_recommendations")
      .select("*")
      .ilike("patient_email", patientEmail.trim())
      .order("created_at", { ascending: false });
    if (error) {
      console.warn("fetchDoctorRecommendationsForPatient warning:", error.message);
      return [];
    }
    return (data || []).map((d: any) => ({
      id: d.id,
      advocateEmail: d.advocate_email,
      doctorCode: d.doctor_code,
      doctorName: d.doctor_name,
      message: d.message,
      status: d.status,
      createdAt: d.created_at,
    }));
  } catch (err) {
    return [];
  }
}

/** Mark a recommendation as accepted (patient connected) or dismissed */
export async function markRecommendationStatus(id: string, status: "accepted" | "dismissed") {
  const client = assertSupabase();
  const { error } = await client
    .from("advocate_doctor_recommendations")
    .update({ status })
    .eq("id", id);
  if (error) throw error;
}

export async function fetchMyAdvocateProfile(email: string): Promise<{
  advocateName: string;
  organization: string;
  orgAffiliation: string;
  phone: string;
  city: string;
  state: string;
  specialization: string;
  certificationId: string;
} | null> {
  const client = assertSupabase();
  const { data, error } = await client
    .from("patient_advocate_verifications")
    .select("advocate_name, organization, org_affiliation, phone, city, state, specialization, certification_id")
    .ilike("email", email.trim())
    .maybeSingle();
  if (error || !data) return null;
  return {
    advocateName: data.advocate_name || "",
    organization: data.organization || "",
    orgAffiliation: data.org_affiliation || "",
    phone: data.phone || "",
    city: data.city || "",
    state: data.state || "",
    specialization: data.specialization || "",
    certificationId: data.certification_id || "",
  };
}

export interface AdvocateDirectoryDoctor {
  doctorId: string;
  doctorName: string;
  hospitalName: string;
  specialization: string;
  city: string;
  state: string;
  doctorCode: string | null;
}

export async function fetchAdvocateDoctorDirectory(): Promise<AdvocateDirectoryDoctor[]> {
  const client = assertSupabase();
  const { data, error } = await client.rpc("get_advocate_doctor_directory");
  if (error) throw error;
  return ((data || []) as any[]).map((row) => ({
    doctorId: row.doctor_id as string,
    doctorName: (row.doctor_name || "Doctor") as string,
    hospitalName: (row.hospital_name || "") as string,
    specialization: (row.specialization || "General Oncology") as string,
    city: (row.city || "") as string,
    state: (row.state || "") as string,
    doctorCode: (row.doctor_code || null) as string | null,
  }));
}

export async function fetchAdvocateSentRecommendations(advocateEmail: string, patientEmail: string) {
  const client = assertSupabase();
  const { data, error } = await client
    .from("advocate_doctor_recommendations")
    .select("id, doctor_code, doctor_name, message, status, created_at")
    .ilike("advocate_email", advocateEmail.trim())
    .ilike("patient_email", patientEmail.trim())
    .order("created_at", { ascending: false });
  if (error) {
    console.warn("fetchAdvocateSentRecommendations warning:", error.message);
    return [];
  }
  return (data || []).map((d: any) => ({
    id: d.id as string,
    doctorCode: d.doctor_code as string,
    doctorName: (d.doctor_name || d.doctor_code) as string,
    message: (d.message || "") as string,
    status: (d.status || "sent") as string,
    createdAt: d.created_at as string,
  }));
}

export async function fetchPatientAdvocateConnectionsForPatient(patientEmail: string) {
  const client = assertSupabase();
  try {
    const { data: rpcData, error: rpcErr } = await client.rpc("get_my_advocate_connections");
    if (!rpcErr && Array.isArray(rpcData)) {
      return rpcData.map((d: any) => ({
        id: d.id,
        advocateEmail: d.advocate_email,
        advocateName: d.advocate_name || d.advocate_email,
        organization: d.organization || "",
        status: d.status,
        createdAt: d.created_at,
        consentExpiresAt: d.consent_expires_at,
      }));
    }

    const { data, error } = await client
      .from("patient_advocate_connections")
      .select("*")
      .ilike("patient_email", patientEmail)
      .order("created_at", { ascending: false });
    if (error) {
      console.warn("fetchPatientAdvocateConnectionsForPatient warning:", error.message);
      return [];
    }
    return (data || []).map((d) => ({
      id: d.id,
      advocateEmail: d.advocate_email,
      advocateName: d.advocate_email,
      organization: "",
      status: d.status,
      createdAt: d.created_at,
      consentExpiresAt: d.consent_expires_at,
    }));
  } catch (err) {
    console.warn("fetchPatientAdvocateConnectionsForPatient error:", err);
    return [];
  }
}

// ============================================================
// CRO & PHARMA COLLABORATION FUNCTIONS
// ============================================================
