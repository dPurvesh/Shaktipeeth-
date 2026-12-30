import { assertSupabase, toTrial, type TrialRow } from "./shared";

export async function fetchPharmaDrugs(pharmaEmail?: string) {
  const client = assertSupabase();
  let query = client.from("pharma_drugs").select("*").order("created_at", { ascending: false });
  if (pharmaEmail) {
    query = query.ilike("pharma_email", pharmaEmail);
  }
  const { data, error } = await query;
  if (error) {
    console.error("fetchPharmaDrugs error:", error);
    return [];
  }
  return data || [];
}

export async function createPharmaDrug(payload: { pharmaEmail: string; companyName: string; drugName: string; therapeuticArea: string; targetIndication?: string; mechanismOfAction?: string; phase: string; description: string; }) {
  const client = assertSupabase();
  const { error } = await client.from("pharma_drugs").insert({
    pharma_email: payload.pharmaEmail,
    company_name: payload.companyName,
    drug_name: payload.drugName,
    therapeutic_area: payload.therapeuticArea,
    target_indication: payload.targetIndication,
    mechanism_of_action: payload.mechanismOfAction,
    phase: payload.phase,
    description: payload.description,
  });
  if (error) throw error;
}

export async function updatePharmaDrug(
  id: string,
  payload: { drugName: string; therapeuticArea: string; targetIndication?: string; mechanismOfAction?: string; phase: string; description: string; },
) {
  const client = assertSupabase();
  const { error } = await client
    .from("pharma_drugs")
    .update({
      drug_name: payload.drugName,
      therapeutic_area: payload.therapeuticArea,
      target_indication: payload.targetIndication || null,
      mechanism_of_action: payload.mechanismOfAction || null,
      phase: payload.phase,
      description: payload.description,
    })
    .eq("id", id);
  if (error) throw error;
}

export async function deletePharmaDrug(id: string) {
  const client = assertSupabase();
  const { error } = await client.from("pharma_drugs").delete().eq("id", id);
  if (error) throw error;
}

export async function fetchMyPharmaProfile(email: string) {
  const client = assertSupabase();
  const { data, error } = await client
    .from("pharma_verifications")
    .select("company_name, contact_name, email, phone, city, state, specialization, manufacturing_license, status")
    .ilike("email", email.trim())
    .maybeSingle();
  if (error || !data) return null;
  return data;
}

export async function fetchMyCroProfile(email: string) {
  const client = assertSupabase();
  const { data, error } = await client
    .from("cro_verifications")
    .select("company_name, contact_name, email, phone, city, state, specialization, cro_registration_id, status")
    .ilike("email", email.trim())
    .maybeSingle();
  if (error || !data) return null;
  return data;
}

export async function fetchCroPharmaCollaborations(userEmail: string, role: "CRO" | "Pharma Company") {
  const client = assertSupabase();
  const column = role === "CRO" ? "cro_email" : "pharma_email";
  
  try {
    const { data, error } = await client
      .from("cro_pharma_collaboration_details")
      .select("*")
      .ilike(column, userEmail)
      .order("created_at", { ascending: false });
      
    if (!error && data) return data;
  } catch {
    // Fall back to table query if view is unavailable
  }

  const { data: raw, error: rawError } = await client
    .from("cro_pharma_collaborations")
    .select("*, pharma_drugs(drug_name, target_indication, phase, company_name)")
    .ilike(column, userEmail)
    .order("created_at", { ascending: false });

  if (rawError) {
    console.error("fetchCroPharmaCollaborations error:", rawError);
    return [];
  }
  return (raw || []).map((c: any) => ({
    ...c,
    drug_name: c.pharma_drugs?.drug_name || "Unknown Drug",
    target_indication: c.pharma_drugs?.target_indication || "",
    phase: c.pharma_drugs?.phase || "",
    company_name: c.pharma_drugs?.company_name || ""
  }));
}

export async function requestCollaboration(payload: { croEmail: string; pharmaEmail: string; drugId: string; initiatedBy: "CRO" | "Pharma Company"; message: string; numberOfDoctors: number; totalBudget: string; }) {
  const client = assertSupabase();
  const { error } = await client.from("cro_pharma_collaborations").insert({
    cro_email: payload.croEmail,
    pharma_email: payload.pharmaEmail,
    drug_id: payload.drugId,
    initiated_by: payload.initiatedBy,
    message: payload.message,
    proposal_notes: payload.message,
    number_of_doctors: payload.numberOfDoctors,
    proposed_budget: payload.totalBudget,
  });
  if (error) throw error;
}

export async function updateCroBid(
  id: string,
  payload: { message: string; numberOfDoctors: number; totalBudget: string },
) {
  const client = assertSupabase();
  const { data, error } = await client
    .from("cro_pharma_collaborations")
    .update({
      message: payload.message,
      proposal_notes: payload.message,
      number_of_doctors: payload.numberOfDoctors,
      proposed_budget: payload.totalBudget,
    })
    .eq("id", id)
    .eq("status", "Pending")
    .select("id");
  if (error) throw error;
  if (!data || data.length === 0) {
    throw new Error("Could not update this bid. Pharma may have already responded.");
  }
}

export async function withdrawCroBid(id: string) {
  const client = assertSupabase();
  const { data, error } = await client
    .from("cro_pharma_collaborations")
    .delete()
    .eq("id", id)
    .eq("status", "Pending")
    .select("id");
  if (error) throw error;
  if (!data || data.length === 0) {
    throw new Error("Could not withdraw this bid. Pharma may have already responded.");
  }
}

export async function proposeDrugForResearch(drugId: string) {
  const client = assertSupabase();
  const { error } = await client.from("pharma_drugs").update({ status: "Pending Approval" }).eq("id", drugId);
  if (error) throw error;
}

export async function fetchAdminPendingResearchDrugs() {
  const client = assertSupabase();
  const { data, error } = await client.from("pharma_drugs").select("*").eq("status", "Pending Approval").order("created_at", { ascending: false });
  if (error) {
    console.error("fetchAdminPendingResearchDrugs error:", error);
    return [];
  }
  return data || [];
}

export async function approveDrugForResearch(drugId: string, status: "Approved for Research" | "Rejected") {
  const client = assertSupabase();
  const { error } = await client.from("pharma_drugs").update({ status }).eq("id", drugId);
  if (error) throw error;
}

export async function assignDoctorsToResearch(collaborationId: string, assignedDoctors: string) {
  const client = assertSupabase();
  const { error } = await client.from("cro_pharma_collaborations").update({ assigned_doctors: assignedDoctors }).eq("id", collaborationId);
  if (error) throw error;
}

export async function updateCollaborationStatus(id: string, status: "Accepted" | "Rejected") {
  const client = assertSupabase();
  if (status === "Accepted") {
    const { data: current, error: fetchErr } = await client.from("cro_pharma_collaborations").select("drug_id").eq("id", id).maybeSingle();
    if (fetchErr) throw fetchErr;

    const { error } = await client.from("cro_pharma_collaborations").update({ status: "Accepted" }).eq("id", id);
    if (error) throw error;

    // Auto-reject any other pending bids for the same drug
    if (current?.drug_id) {
      const { error: rejectErr } = await client
        .from("cro_pharma_collaborations")
        .update({ status: "Rejected" })
        .eq("drug_id", current.drug_id)
        .neq("id", id)
        .eq("status", "Pending");
      if (rejectErr) console.warn("Failed to auto-reject competing bids:", rejectErr);
    }
  } else {
    const { error } = await client.from("cro_pharma_collaborations").update({ status }).eq("id", id);
    if (error) throw error;
  }
}

export async function fetchDoctorResearchOpportunities() {
  const client = assertSupabase();
  const { data, error } = await client
    .from("doctor_research_opportunities")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) {
    console.error("fetchDoctorResearchOpportunities error:", error);
    throw error;
  }
  return data || [];
}

export async function applyToResearchCollaboration(payload: {
  collaborationId: string;
  doctorEmail: string;
  doctorName: string;
  specialization?: string;
  hospitalName?: string;
  notes: string;
}) {
  const client = assertSupabase();
  const { error } = await client.from("cro_research_applications").insert({
    collaboration_id: payload.collaborationId,
    doctor_email: payload.doctorEmail,
    doctor_name: payload.doctorName,
    specialization: payload.specialization || null,
    hospital_name: payload.hospitalName || null,
    notes: payload.notes,
    status: "Pending",
  });
  if (error) throw error;
}

export async function fetchDoctorResearchApplications(doctorEmail: string) {
  const client = assertSupabase();
  const { data, error } = await client
    .from("cro_research_applications")
    .select("*")
    .ilike("doctor_email", doctorEmail);
  if (error) throw error;
  return data || [];
}

export async function fetchCroResearchApplicants(collaborationId: string) {
  const client = assertSupabase();
  const { data, error } = await client
    .from("cro_research_applications")
    .select("*")
    .eq("collaboration_id", collaborationId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function decideResearchApplicant(
  applicationId: string,
  collaborationId: string,
  status: "Accepted" | "Rejected"
) {
  const client = assertSupabase();
  const { error } = await client
    .from("cro_research_applications")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", applicationId);
  if (error) throw error;

  if (status === "Accepted") {
    // Re-compute all accepted doctors and update cro_pharma_collaborations.assigned_doctors
    const { data: acceptedApps, error: appsErr } = await client
      .from("cro_research_applications")
      .select("doctor_name, doctor_email")
      .eq("collaboration_id", collaborationId)
      .eq("status", "Accepted");
    if (appsErr) throw appsErr;

    const names = (acceptedApps || [])
      .map((a: any) => a.doctor_name || a.doctor_email)
      .filter(Boolean);

    const { error: updateErr } = await client
      .from("cro_pharma_collaborations")
      .update({ assigned_doctors: names.join(", ") })
      .eq("id", collaborationId);
    if (updateErr) throw updateErr;
  }
}

export async function fetchDoctorNotifications(email: string) {
  const client = assertSupabase();
  const { data, error } = await client
    .from("notifications")
    .select("*")
    .ilike("recipient_email", email)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}



export async function fetchCroRecruitmentOpportunities() {
  const client = assertSupabase();
  const { data, error } = await client.from("trials").select("*")
    .eq("approval_status", "Approved").eq("needs_cro_recruitment", true)
    .in("status", ["Recruiting", "Active"]);
  if (error) throw error;
  return data || [];
}

async function fetchCroVerificationId(croEmail: string) {
  const client = assertSupabase();
  const { data, error } = await client.from("cro_verifications").select("id, status").ilike("email", croEmail).eq("status", "Approved").maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("CRO verification must be approved before requesting recruitment.");
  return data.id as string;
}

export async function requestCroRecruitment(trialId: string, croEmail: string, pharmaEmail: string, message: string) {
  const client = assertSupabase();
  const croId = await fetchCroVerificationId(croEmail);
  const { error } = await client.from("trial_cro_requests").upsert({ trial_id: trialId, cro_id: croId, pharma_email: pharmaEmail, message, status: "Requested" }, { onConflict: "trial_id,cro_id" });
  if (error) throw error;
}

export async function fetchCroRecruitmentRequests(pharmaEmail: string) {
  const client = assertSupabase();
  const { data, error } = await client.from("trial_cro_requests").select("*, trials(title, target_investigator_specialty, target_investigator_count), cro_verifications(company_name, contact_name, email, city, state)").ilike("pharma_email", pharmaEmail).order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function decideCroRecruitmentRequest(request: any, status: "Accepted" | "Rejected") {
  const client = assertSupabase();
  const { error } = await client.from("trial_cro_requests").update({ status, updated_at: new Date().toISOString() }).eq("id", request.id);
  if (error) throw error;
  if (status === "Accepted") {
    const { error: assignmentError } = await client.from("trial_cro_assignments").upsert({ trial_id: request.trial_id, cro_id: request.cro_id, pharma_email: request.pharma_email, status: "Active" }, { onConflict: "trial_id,cro_id" });
    if (assignmentError) throw assignmentError;
  }
}

export async function forceCloseCroAssignment(assignmentId: string) {
  const client = assertSupabase();
  const { error } = await client.from("trial_cro_assignments").update({ status: "Closed", closed_at: new Date().toISOString() }).eq("id", assignmentId);
  if (error) throw error;
}

export async function fetchAdminCroAssignments() {
  const client = assertSupabase();
  const { data, error } = await client.from("trial_cro_assignments").select("id, trial_id, pharma_email, status, trials(title), cro_verifications(company_name, email)").order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function fetchCroCampaigns(croEmail: string) {
  const client = assertSupabase();
  const croId = await fetchCroVerificationId(croEmail);
  const { data, error } = await client.from("trial_cro_assignments").select("*, trials(*)").eq("cro_id", croId).eq("status", "Active");
  if (error) throw error;
  return data || [];
}

export async function fetchVerifiedDoctorDirectory() {
  const client = assertSupabase();
  const { data, error } = await client
    .from("public_verified_directory_view")
    .select("id, display_name, organization_name, city, state, specialization")
    .eq("role_type", "Doctor");
  if (error) throw error;
  return (data || []).map((row: any) => ({
    id: row.id,
    doctor_name: row.display_name,
    hospital_name: row.organization_name,
    city: row.city,
    state: row.state,
    specialization: row.specialization,
  }));
}

export async function fetchCroDoctorInvitations(croEmail: string) {
  const client = assertSupabase();
  const croId = await fetchCroVerificationId(croEmail);
  const { data, error } = await client
    .from("cro_doctor_invitations")
    .select("*, trials(title)")
    .eq("cro_id", croId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  const rows = data || [];
  const docIds = Array.from(new Set(rows.map((r: any) => r.doctor_id).filter(Boolean)));
  const docMap = new Map<string, any>();
  if (docIds.length > 0) {
    const { data: dirRows } = await client
      .from("public_verified_directory_view")
      .select("id, display_name, organization_name, city, state, specialization")
      .eq("role_type", "Doctor")
      .in("id", docIds);
    for (const d of dirRows || []) {
      docMap.set(d.id, {
        doctor_name: d.display_name,
        hospital_name: d.organization_name,
        city: d.city,
        state: d.state,
        specialization: d.specialization,
      });
    }
  }
  return rows.map((r: any) => ({ ...r, doctor_verifications: docMap.get(r.doctor_id) || null }));
}

export async function inviteDoctorToTrial(trialId: string, croEmail: string, doctorId: string, message: string) {
  const client = assertSupabase();
  const croId = await fetchCroVerificationId(croEmail);
  const { data: assignment, error: assignmentError } = await client.from("trial_cro_assignments").select("id").eq("trial_id", trialId).eq("cro_id", croId).eq("status", "Active").maybeSingle();
  if (assignmentError) throw assignmentError;
  if (!assignment) throw new Error("CRO must have an active recruitment assignment for this trial.");
  const { error } = await client.from("cro_doctor_invitations").upsert({ trial_id: trialId, cro_id: croId, doctor_id: doctorId, message, status: "Invited" }, { onConflict: "trial_id,cro_id,doctor_id" });
  if (error) throw error;
}

export async function fetchDoctorCroInvitations(doctorEmail: string) {
  const client = assertSupabase();
  const { data: doctor, error: doctorError } = await client.from("doctor_verifications").select("id").ilike("email", doctorEmail).maybeSingle();
  if (doctorError) throw doctorError;
  if (!doctor) return [];
  const { data, error } = await client
    .from("cro_doctor_invitations")
    .select("*, trials(title, area, phase, location, state)")
    .eq("doctor_id", doctor.id)
    .eq("status", "Invited")
    .order("created_at", { ascending: false });
  if (error) throw error;
  const rows = data || [];
  const croIds = Array.from(new Set(rows.map((r: any) => r.cro_id).filter(Boolean)));
  const croMap = new Map<string, any>();
  if (croIds.length > 0) {
    const { data: dirRows } = await client
      .from("public_verified_directory_view")
      .select("id, display_name, organization_name, city, state")
      .eq("role_type", "CRO")
      .in("id", croIds);
    for (const c of dirRows || []) {
      croMap.set(c.id, {
        company_name: c.organization_name || c.display_name,
        city: c.city,
        state: c.state,
      });
    }
  }
  return rows.map((r: any) => ({ ...r, cro_verifications: croMap.get(r.cro_id) || null }));
}

export async function respondToCroDoctorInvitation(invitation: any, accepted: boolean) {
  const client = assertSupabase();
  const status = accepted ? "Accepted" : "Declined";
  const { error } = await client.from("cro_doctor_invitations").update({ status, responded_at: new Date().toISOString() }).eq("id", invitation.id);
  if (error) throw error;
  if (accepted) {
    const { error: investigatorError } = await client.from("trial_investigators").upsert({ trial_id: invitation.trial_id, doctor_id: invitation.doctor_id, cro_id: invitation.cro_id }, { onConflict: "trial_id,doctor_id" });
    if (investigatorError) throw investigatorError;
  }
}

export async function fetchInvestigatorTrials(doctorEmail: string) {
  const client = assertSupabase();
  const { data: doctor, error: doctorError } = await client.from("doctor_verifications").select("id").ilike("email", doctorEmail).maybeSingle();
  if (doctorError) throw doctorError;
  if (!doctor) return [];
  const { data, error } = await client.from("trial_investigators").select("trials(*)").eq("doctor_id", doctor.id);
  if (error) throw error;
  return (data || []).map((row: any) => row.trials).filter(Boolean);
}
