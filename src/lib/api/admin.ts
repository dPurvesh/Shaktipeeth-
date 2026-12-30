import { assertSupabase, type AdminSubmissionSummary, type AdvocateVerificationPayload, type StakeholderVerificationPayload } from "./shared";

export async function updateContactMessageStatus(id: string, status: "New" | "Reviewed" | "Resolved") {
  const client = assertSupabase();
  const { error } = await client.from("contact_messages").update({ status }).eq("id", id);
  if (error) throw error;
}

export async function deleteContactMessage(id: string) {
  const client = assertSupabase();
  const { error } = await client.from("contact_messages").delete().eq("id", id);
  if (error) throw error;
}

export async function updateStakeholderVerificationStatus(id: string, status: string, reason?: string, roleType?: string) {
  const client = assertSupabase();
  const updatePayload = { status, rejection_reason: reason || null };
  const roleMap: Record<string, string> = {
    "Doctor": "doctor_verifications",
    "Doctor / Investigator": "doctor_verifications",
    "Pharma Company": "pharma_verifications",
    "Pharma": "pharma_verifications",
    "CRO": "cro_verifications",
    "Patient Advocate": "patient_advocate_verifications",
    "Advocate": "patient_advocate_verifications",
  };
  const targetTable = roleType ? roleMap[roleType] : undefined;
  if (targetTable) {
    const { error } = await client.from(targetTable).update(updatePayload).eq("id", id);
    if (error) throw error;
    return;
  }
  const [docRes, pharmRes, croRes, advRes] = await Promise.all([
    client.from("doctor_verifications").update(updatePayload).eq("id", id),
    client.from("pharma_verifications").update(updatePayload).eq("id", id),
    client.from("cro_verifications").update(updatePayload).eq("id", id),
    client.from("patient_advocate_verifications").update(updatePayload).eq("id", id)
  ]);

  if (docRes.error) throw docRes.error;
  if (pharmRes.error) throw pharmRes.error;
  if (croRes.error) throw croRes.error;
  if (advRes.error) throw advRes.error;
}

export async function updateAdvocateVerificationStatus(id: string, status: string, reason?: string) {
  const client = assertSupabase();
  const { error } = await client
    .from("patient_advocate_verifications")
    .update({ status, rejection_reason: reason || null })
    .eq("id", id);
  if (error) throw error;
}

export async function submitAdvocateVerification(payload: AdvocateVerificationPayload) {
  const client = assertSupabase();
  const { error } = await client.from("patient_advocate_verifications").insert({
    advocate_name: payload.advocateName,
    organization: payload.organization,
    email: payload.email,
    phone: payload.phone,
    city: payload.city,
    state: payload.state,
    specialization: payload.specialization,
    certification_id: payload.certificationId,
    org_affiliation: payload.orgAffiliation || null,
    verification_link: payload.verificationLink || null,
    verification_document: payload.verificationDocument || null,
    message: payload.message,
    consent: payload.consent,
    status: "Pending",
  });
  if (error) throw error;
}


export async function fetchStakeholderVerificationStatus(email: string) {
  const client = assertSupabase();
  const cleanEmail = email.trim().toLowerCase();

  const [docRes, pharmRes, croRes, advRes] = await Promise.all([
    client.from("doctor_verifications").select("status").ilike("email", cleanEmail).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    client.from("pharma_verifications").select("status").ilike("email", cleanEmail).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    client.from("cro_verifications").select("status").ilike("email", cleanEmail).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    client.from("patient_advocate_verifications").select("status").ilike("email", cleanEmail).order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);

  if (docRes.error) throw docRes.error;
  if (pharmRes.error) throw pharmRes.error;
  if (croRes.error) throw croRes.error;
  if (advRes.error) throw advRes.error;

  return (docRes.data?.status || pharmRes.data?.status || croRes.data?.status || advRes.data?.status || null) as string | null;
}

export async function fetchMyDoctorNmrNumber(email: string): Promise<string> {
  const client = assertSupabase();
  const { data } = await client
    .from("doctor_verifications")
    .select("nmr_number")
    .ilike("email", email.trim().toLowerCase())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data?.nmr_number as string) || "";
}


export async function submitStakeholderVerification(payload: StakeholderVerificationPayload) {
  const client = assertSupabase();
  let error;
  
  if (payload.roleType === "Doctor / Investigator") {
    const { error: err } = await client.from("doctor_verifications").insert({
      doctor_name: payload.doctorName,
      hospital_name: payload.hospitalName,
      email: payload.email,
      phone: payload.phone,
      city: payload.city,
      state: payload.state,
      specialization: payload.specialization,
      nmr_number: payload.verificationId,
      verification_link: payload.verificationLink,
      verification_document: payload.verificationDocument,
      message: payload.message,
      consent: payload.consent,
    });
    error = err;
  } else if (payload.roleType === "Pharma Company") {
    const { error: err } = await client.from("pharma_verifications").insert({
      contact_name: payload.doctorName,
      company_name: payload.hospitalName,
      email: payload.email,
      phone: payload.phone,
      city: payload.city,
      state: payload.state,
      specialization: payload.specialization,
      manufacturing_license: payload.verificationId,
      verification_link: payload.verificationLink,
      verification_document: payload.verificationDocument,
      message: payload.message,
      consent: payload.consent,
    });
    error = err;
  } else if (payload.roleType === "CRO") {
    const { error: err } = await client.from("cro_verifications").insert({
      contact_name: payload.doctorName,
      company_name: payload.hospitalName,
      email: payload.email,
      phone: payload.phone,
      city: payload.city,
      state: payload.state,
      specialization: payload.specialization,
      cro_registration_id: payload.verificationId,
      verification_link: payload.verificationLink,
      verification_document: payload.verificationDocument,
      message: payload.message,
      consent: payload.consent,
    });
    error = err;
  }

  if (error) {
    if (error.code === "23505") {
      // Unique constraint hit; treat as success.
      return;
    }
    throw new Error(error.message || "Could not submit verification request. Please review your details and try again.");
  }
}

export async function fetchAdminSubmissionSummary(): Promise<AdminSubmissionSummary> {
  const client = assertSupabase();
  const [
    { data: patients },
    { data: applications },
    { data: proposals },
    { data: messages },
    { data: doctorVerifications },
    { data: pharmaVerifications },
    { data: croVerifications },
    { data: advocateVerifications },
    { data: pendingTrials },
    { data: eventRegistrations }
  ] = await Promise.all([
    client.from("patient_registrations").select("id, name, email, diagnosis, cancer_stage, city, state, created_at").order("created_at", { ascending: false }).limit(100),
    client.from("trial_applications").select("id, trial_title, patient_email, status").order("created_at", { ascending: false }).limit(100),
    client.from("stakeholder_trial_proposals").select("id, organization, trial_title, email, status").order("created_at", { ascending: false }).limit(100),
    client.from("contact_messages").select("id, name, email, organization, query_type, message, status, created_at").order("created_at", { ascending: false }).limit(100),
    client.from("doctor_verifications").select("id, doctor_name, hospital_name, email, phone, city, state, specialization, nmr_number, status, rejection_reason, verification_link, verification_document").order("created_at", { ascending: false }).limit(100),
    client.from("pharma_verifications").select("id, contact_name, company_name, email, phone, city, state, specialization, manufacturing_license, status, rejection_reason, verification_link, verification_document").order("created_at", { ascending: false }).limit(100),
    client.from("cro_verifications").select("id, contact_name, company_name, email, phone, city, state, specialization, cro_registration_id, status, rejection_reason, verification_link, verification_document").order("created_at", { ascending: false }).limit(100),
    client.from("patient_advocate_verifications").select("id, advocate_name, organization, email, phone, city, state, specialization, certification_id, org_affiliation, status, rejection_reason, verification_link, verification_document").order("created_at", { ascending: false }).limit(100),
    client.from("trials").select("id, title, proposer_email, approval_status, created_at, needs_cro_recruitment, target_investigator_specialty, target_investigator_count").eq("approval_status", "Pending").order("created_at", { ascending: false }).limit(100),
    client.from("event_registrations").select("id, name, email, event").order("created_at", { ascending: false }).limit(100)
  ]);

  const mappedVerifications = [
    ...(doctorVerifications || []).map(v => ({
      id: v.id,
      roleType: "Doctor / Investigator",
      fullName: v.doctor_name,
      organization: v.hospital_name,
      email: v.email,
      phone: v.phone,
      city: v.city,
      state: v.state,
      specialization: v.specialization,
      verificationId: v.nmr_number,
      status: v.status,
      rejectionReason: v.rejection_reason,
      documentReference: v.verification_link || v.verification_document || undefined
    })),
    ...(pharmaVerifications || []).map(v => ({
      id: v.id,
      roleType: "Pharma Company",
      fullName: v.contact_name,
      organization: v.company_name,
      email: v.email,
      phone: v.phone,
      city: v.city,
      state: v.state,
      specialization: v.specialization,
      verificationId: v.manufacturing_license,
      status: v.status,
      rejectionReason: v.rejection_reason,
      documentReference: v.verification_link || v.verification_document || undefined
    })),
    ...(croVerifications || []).map(v => ({
      id: v.id,
      roleType: "CRO",
      fullName: v.contact_name,
      organization: v.company_name,
      email: v.email,
      phone: v.phone,
      city: v.city,
      state: v.state,
      specialization: v.specialization,
      verificationId: v.cro_registration_id,
      status: v.status,
      rejectionReason: v.rejection_reason,
      documentReference: v.verification_link || v.verification_document || undefined
    })),
    ...(advocateVerifications || []).map(v => ({
      id: v.id,
      roleType: "Patient Advocate",
      fullName: v.advocate_name,
      organization: v.organization,
      email: v.email,
      phone: v.phone,
      city: v.city,
      state: v.state,
      specialization: v.specialization,
      verificationId: v.certification_id,
      status: v.status,
      rejectionReason: v.rejection_reason,
      documentReference: v.verification_link || v.verification_document || undefined
    }))
  ];

  return {
    patients: (patients || []).map((p) => ({
      id: p.id,
      name: p.name,
      email: p.email,
      diagnosis: p.diagnosis || "Not specified",
      cancerStage: p.cancer_stage || "",
      city: p.city || "",
      state: p.state || "",
      createdAt: p.created_at,
    })),
    memberships: [],
    applications: (applications || []).map((a) => ({
      id: a.id,
      trialTitle: a.trial_title,
      email: a.patient_email,
      status: a.status,
    })),
    stakeholderProposals: (proposals || []).map((p) => ({
      id: p.id,
      organization: p.organization,
      trialTitle: p.trial_title,
      email: p.email,
      status: p.status,
    })),
    trialApprovals: (pendingTrials || []).map((t) => ({
      id: t.id,
      title: t.title,
      pharmaEmail: t.proposer_email,
      status: t.approval_status,
      createdAt: t.created_at,
      needsCroRecruitment: t.needs_cro_recruitment,
      targetInvestigatorSpecialty: t.target_investigator_specialty,
      targetInvestigatorCount: t.target_investigator_count,
    })),
    verificationRequests: mappedVerifications,
    advocateVerificationRequests: (advocateVerifications || []).map(v => ({
      id: v.id,
      advocateName: v.advocate_name,
      organization: v.organization,
      email: v.email,
      phone: v.phone,
      city: v.city,
      state: v.state,
      specialization: v.specialization,
      certificationId: v.certification_id,
      orgAffiliation: v.org_affiliation || undefined,
      status: v.status,
      rejectionReason: v.rejection_reason || undefined,
    })),
    messages: (messages || []).map((row) => ({
      id: row.id as string,
      name: row.name as string,
      email: row.email as string,
      organization: (row.organization as string) || "",
      queryType: row.query_type as string,
      message: (row.message as string) || "",
      status: (row.status as string) || "New",
      createdAt: (row.created_at as string) || "",
    })),
    events: (eventRegistrations || []).map((row) => ({
      id: row.id as string,
      name: row.name as string,
      email: row.email as string,
      event: row.event as string,
    })),
  };
}

export type StakeholderKpiCounts = {
  activeSiteFeasibilities: number;
  recruitmentPipelines: number;
  consortiumPartners: number;
  pendingReviews: number;
};

export async function fetchStakeholderKpiCounts(): Promise<StakeholderKpiCounts> {
  const client = assertSupabase();

  // Active site feasibilities: count of trials that are recruiting or active
  const trialsRes = await client.from('trials').select('id', { count: 'exact', head: true }).in('status', ['Recruiting', 'Active']);
  if (trialsRes.error) throw trialsRes.error;
  const activeSiteFeasibilities = Number(trialsRes.count ?? 0);

  // Recruitment pipelines: total trial applications
  const appsRes = await client.from('trial_applications').select('id', { count: 'exact', head: true });
  if (appsRes.error) throw appsRes.error;
  const recruitmentPipelines = Number(appsRes.count ?? 0);

  // Consortium partners: approved stakeholders across all 4 verification tables
  const [docAppRes, pharmAppRes, croAppRes, advAppRes] = await Promise.all([
    client.from('doctor_verifications').select('id', { count: 'exact', head: true }).eq('status', 'Approved'),
    client.from('pharma_verifications').select('id', { count: 'exact', head: true }).eq('status', 'Approved'),
    client.from('cro_verifications').select('id', { count: 'exact', head: true }).eq('status', 'Approved'),
    client.from('patient_advocate_verifications').select('id', { count: 'exact', head: true }).eq('status', 'Approved'),
  ]);
  if (docAppRes.error) throw docAppRes.error;
  if (pharmAppRes.error) throw pharmAppRes.error;
  if (croAppRes.error) throw croAppRes.error;
  if (advAppRes.error) throw advAppRes.error;
  const consortiumPartners = (docAppRes.count ?? 0) + (pharmAppRes.count ?? 0) + (croAppRes.count ?? 0) + (advAppRes.count ?? 0);

  // Pending reviews: stakeholder verification requests across all 4 tables in 'Pending' state
  const [docRes, pharmRes, croRes, advRes] = await Promise.all([
    client.from('doctor_verifications').select('id', { count: 'exact', head: true }).eq('status', 'Pending'),
    client.from('pharma_verifications').select('id', { count: 'exact', head: true }).eq('status', 'Pending'),
    client.from('cro_verifications').select('id', { count: 'exact', head: true }).eq('status', 'Pending'),
    client.from('patient_advocate_verifications').select('id', { count: 'exact', head: true }).eq('status', 'Pending'),
  ]);

  if (docRes.error) throw docRes.error;
  if (pharmRes.error) throw pharmRes.error;
  if (croRes.error) throw croRes.error;
  if (advRes.error) throw advRes.error;

  const pendingReviews = (docRes.count ?? 0) + (pharmRes.count ?? 0) + (croRes.count ?? 0) + (advRes.count ?? 0);

  return { activeSiteFeasibilities, recruitmentPipelines, consortiumPartners, pendingReviews };
}

export type AdminPatientActivity = {
  profile: {
    contact: string;
    age: string;
    gender: string;
    dateOfBirth: string;
    bloodGroup: string;
    diagnosis: string;
    cancerStage: string;
    treatingDoctorEmail: string;
    city: string;
    state: string;
    createdAt: string;
  } | null;
  applications: Array<{
    id: string;
    trialTitle: string;
    status: string;
    doctorName: string;
    hospitalName: string;
    biomarkers: string;
    performanceStatus: string;
    createdAt: string;
  }>;
  doctorConnections: Array<{ id: string; email: string; status: string; createdAt: string }>;
  advocateConnections: Array<{ id: string; email: string; status: string; createdAt: string }>;
  workshops: Array<{ id: string; title: string; createdAt: string }>;
};

export type AdminStakeholderActivity = {
  role: "Doctor / Investigator" | "Patient Advocate" | "CRO" | "Pharma Company";
  summaryCounts: Array<{ label: string; value: number }>;
  sections: Array<{
    title: string;
    emptyText: string;
    items: Array<{
      id: string;
      primary: string;
      secondary?: string;
      status?: string;
      date?: string;
    }>;
  }>;
};

export async function fetchAdminPatientActivity(email: string): Promise<AdminPatientActivity> {
  const client = assertSupabase();
  const cleanEmail = email.trim().toLowerCase();

  const [profileRes, appsRes, docConnRes, advConnRes, workshopsRes] = await Promise.all([
    client
      .from("patient_registrations")
      .select("contact, age, gender, date_of_birth, blood_group, diagnosis, cancer_stage, treating_doctor_email, city, state, created_at")
      .ilike("email", cleanEmail)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    client
      .from("trial_applications")
      .select("id, trial_title, status, doctor_name, hospital_name, biomarkers, performance_status, created_at")
      .ilike("patient_email", cleanEmail)
      .order("created_at", { ascending: false })
      .limit(20),
    client
      .from("patient_doctor_connections")
      .select("id, doctor_email, status, created_at")
      .ilike("patient_email", cleanEmail)
      .order("created_at", { ascending: false })
      .limit(20),
    client
      .from("patient_advocate_connections")
      .select("id, advocate_email, status, created_at")
      .ilike("patient_email", cleanEmail)
      .order("created_at", { ascending: false })
      .limit(20),
    client
      .from("event_registrations")
      .select("id, event, created_at")
      .ilike("email", cleanEmail)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  if (profileRes.error) throw profileRes.error;
  if (appsRes.error) throw appsRes.error;
  if (docConnRes.error) throw docConnRes.error;
  if (advConnRes.error) throw advConnRes.error;
  if (workshopsRes.error) throw workshopsRes.error;

  const p = profileRes.data;
  return {
    profile: p
      ? {
          contact: (p.contact as string) || "",
          age: p.age != null ? String(p.age) : "",
          gender: (p.gender as string) || "",
          dateOfBirth: (p.date_of_birth as string) || "",
          bloodGroup: (p.blood_group as string) || "",
          diagnosis: (p.diagnosis as string) || "",
          cancerStage: (p.cancer_stage as string) || "",
          treatingDoctorEmail: (p.treating_doctor_email as string) || "",
          city: (p.city as string) || "",
          state: (p.state as string) || "",
          createdAt: (p.created_at as string) || "",
        }
      : null,
    applications: (appsRes.data || []).map((a) => ({
      id: a.id as string,
      trialTitle: (a.trial_title as string) || "Untitled trial",
      status: (a.status as string) || "Submitted",
      doctorName: (a.doctor_name as string) || "",
      hospitalName: (a.hospital_name as string) || "",
      biomarkers: (a.biomarkers as string) || "",
      performanceStatus: (a.performance_status as string) || "",
      createdAt: (a.created_at as string) || "",
    })),
    doctorConnections: (docConnRes.data || []).map((c) => ({
      id: c.id as string,
      email: (c.doctor_email as string) || "",
      status: (c.status as string) || "Pending",
      createdAt: (c.created_at as string) || "",
    })),
    advocateConnections: (advConnRes.data || []).map((c) => ({
      id: c.id as string,
      email: (c.advocate_email as string) || "",
      status: (c.status as string) || "Pending",
      createdAt: (c.created_at as string) || "",
    })),
    workshops: (workshopsRes.data || []).map((w) => ({
      id: w.id as string,
      title: (w.event as string) || "Workshop",
      createdAt: (w.created_at as string) || "",
    })),
  };
}

export async function fetchAdminStakeholderActivity(
  roleType: string,
  email: string,
): Promise<AdminStakeholderActivity> {
  const client = assertSupabase();
  const cleanEmail = email.trim().toLowerCase();

  if (roleType === "Patient Advocate") {
    const [connRes, recsRes, workshopsRes] = await Promise.all([
      client
        .from("patient_advocate_connections")
        .select("id, patient_email, status, created_at")
        .ilike("advocate_email", cleanEmail)
        .order("created_at", { ascending: false })
        .limit(20),
      client
        .from("advocate_doctor_recommendations")
        .select("id, patient_email, doctor_name, doctor_code, status, created_at")
        .ilike("advocate_email", cleanEmail)
        .order("created_at", { ascending: false })
        .limit(20),
      client
        .from("event_registrations")
        .select("id, event, created_at")
        .ilike("email", cleanEmail)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);
    if (connRes.error) throw connRes.error;
    if (recsRes.error) throw recsRes.error;
    if (workshopsRes.error) throw workshopsRes.error;

    const conns = connRes.data || [];
    const recs = recsRes.data || [];
    const workshops = workshopsRes.data || [];

    return {
      role: "Patient Advocate",
      summaryCounts: [
        { label: "Patients", value: conns.length },
        { label: "Referrals Sent", value: recs.length },
        { label: "Workshops", value: workshops.length },
      ],
      sections: [
        {
          title: "Connected Patients",
          emptyText: "No patient connections yet.",
          items: conns.map((c) => ({
            id: c.id as string,
            primary: c.patient_email as string,
            status: c.status as string,
            date: c.created_at as string,
          })),
        },
        {
          title: "Doctor Referrals Sent",
          emptyText: "No doctor referrals sent yet.",
          items: recs.map((r) => ({
            id: r.id as string,
            primary: (r.doctor_name as string) || (r.doctor_code as string) || "Doctor",
            secondary: `To: ${r.patient_email}`,
            status: r.status as string,
            date: r.created_at as string,
          })),
        },
        {
          title: "Workshops Enrolled",
          emptyText: "Not enrolled in any workshops yet.",
          items: workshops.map((w) => ({
            id: w.id as string,
            primary: (w.event as string) || "Workshop",
            date: w.created_at as string,
          })),
        },
      ],
    };
  }

  if (roleType === "Pharma Company" || roleType === "Pharmaceutical Company") {
    const [drugsRes, trialsRes, appsByPharmaRes, appsByAssignedRes, collabsRes] = await Promise.all([
      client
        .from("pharma_drugs")
        .select("id, drug_name, therapeutic_area, phase, status, created_at")
        .ilike("pharma_email", cleanEmail)
        .order("created_at", { ascending: false })
        .limit(20),
      client
        .from("trials")
        .select("id, title, phase, approval_status, status, created_at")
        .ilike("proposer_email", cleanEmail)
        .order("created_at", { ascending: false })
        .limit(20),
      client
        .from("trial_applications")
        .select("id, patient_name, patient_email, trial_title, status, created_at")
        .ilike("pharma_email", cleanEmail)
        .order("created_at", { ascending: false })
        .limit(20),
      client
        .from("trial_applications")
        .select("id, patient_name, patient_email, trial_title, status, created_at")
        .ilike("assigned_pharma_email", cleanEmail)
        .order("created_at", { ascending: false })
        .limit(20),
      client
        .from("cro_pharma_collaborations")
        .select("id, cro_email, status, number_of_doctors, created_at")
        .ilike("pharma_email", cleanEmail)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);
    if (drugsRes.error) throw drugsRes.error;
    if (trialsRes.error) throw trialsRes.error;
    if (appsByPharmaRes.error) throw appsByPharmaRes.error;
    if (appsByAssignedRes.error) throw appsByAssignedRes.error;
    if (collabsRes.error) throw collabsRes.error;

    const drugs = drugsRes.data || [];
    const trials = trialsRes.data || [];
    const appMap = new Map<string, (typeof appsByPharmaRes.data)[number]>();
    for (const row of [...(appsByPharmaRes.data || []), ...(appsByAssignedRes.data || [])]) {
      appMap.set(row.id as string, row);
    }
    const apps = Array.from(appMap.values()).sort(
      (a, b) => new Date((b.created_at as string) || 0).getTime() - new Date((a.created_at as string) || 0).getTime(),
    );
    const collabs = collabsRes.data || [];

    return {
      role: "Pharma Company",
      summaryCounts: [
        { label: "Drugs", value: drugs.length },
        { label: "Trials", value: trials.length },
        { label: "Patient Apps", value: apps.length },
        { label: "CRO Bids", value: collabs.length },
      ],
      sections: [
        {
          title: "Proposed Drugs",
          emptyText: "No drugs submitted yet.",
          items: drugs.map((d) => ({
            id: d.id as string,
            primary: d.drug_name as string,
            secondary: [d.therapeutic_area, d.phase].filter(Boolean).join(" · "),
            status: d.status as string,
            date: d.created_at as string,
          })),
        },
        {
          title: "Clinical Trial Proposals",
          emptyText: "No trial proposals submitted yet.",
          items: trials.map((t) => ({
            id: t.id as string,
            primary: t.title as string,
            secondary: t.phase as string,
            status: (t.approval_status as string) || (t.status as string),
            date: t.created_at as string,
          })),
        },
        {
          title: "Patient Trial Applications",
          emptyText: "No patient applications assigned to this sponsor yet.",
          items: apps.slice(0, 15).map((a) => ({
            id: a.id as string,
            primary: (a.patient_name as string) || (a.patient_email as string),
            secondary: a.trial_title as string,
            status: a.status as string,
            date: a.created_at as string,
          })),
        },
      ],
    };
  }

  if (roleType === "CRO") {
    const { data: collabs, error: collabsErr } = await client
      .from("cro_pharma_collaborations")
      .select("id, pharma_email, status, number_of_doctors, proposed_budget, initiated_by, created_at")
      .ilike("cro_email", cleanEmail)
      .order("created_at", { ascending: false })
      .limit(20);
    if (collabsErr) throw collabsErr;

    const collabList = collabs || [];
    const collabIds = collabList.map((c) => c.id as string);
    let doctorApps: Array<{
      id: string;
      doctor_name: string | null;
      doctor_email: string | null;
      hospital_name: string | null;
      status: string | null;
      created_at: string | null;
    }> = [];

    if (collabIds.length > 0) {
      const { data: docAppsData, error: docAppsErr } = await client
        .from("cro_research_applications")
        .select("id, doctor_name, doctor_email, hospital_name, status, created_at")
        .in("collaboration_id", collabIds)
        .order("created_at", { ascending: false })
        .limit(25);
      if (docAppsErr) throw docAppsErr;
      doctorApps = docAppsData || [];
    }

    const acceptedBids = collabList.filter((c) => c.status === "Accepted").length;
    return {
      role: "CRO",
      summaryCounts: [
        { label: "Total Bids", value: collabList.length },
        { label: "Accepted", value: acceptedBids },
        { label: "Doctor Apps", value: doctorApps.length },
      ],
      sections: [
        {
          title: "Research Bids & Collaborations",
          emptyText: "No CRO bids or collaborations yet.",
          items: collabList.map((c) => ({
            id: c.id as string,
            primary: `Pharma: ${c.pharma_email}`,
            secondary: [
              c.number_of_doctors ? `${c.number_of_doctors} doctors` : "",
              c.proposed_budget ? `₹${Number(c.proposed_budget).toLocaleString("en-IN")}` : "",
            ]
              .filter(Boolean)
              .join(" · "),
            status: c.status as string,
            date: c.created_at as string,
          })),
        },
        {
          title: "Doctor Research Applications",
          emptyText: "No doctors have applied to this CRO's studies yet.",
          items: doctorApps.map((d) => ({
            id: d.id,
            primary: d.doctor_name || d.doctor_email || "Doctor",
            secondary: d.hospital_name || d.doctor_email || "",
            status: d.status || "Pending",
            date: d.created_at || "",
          })),
        },
      ],
    };
  }

  // Default: Doctor / Investigator
  const [connRes, eventsRes, appsByApplicantRes, appsByDoctorRes, researchRes, enrolledRes] = await Promise.all([
    client
      .from("patient_doctor_connections")
      .select("id, patient_email, status, created_at")
      .ilike("doctor_email", cleanEmail)
      .order("created_at", { ascending: false })
      .limit(20),
    client
      .from("consortium_events")
      .select("id, title, hospital_name, event_date, status")
      .ilike("proposed_by_email", cleanEmail)
      .order("created_at", { ascending: false })
      .limit(20),
    client
      .from("trial_applications")
      .select("id, patient_name, patient_email, trial_title, status, created_at")
      .ilike("applicant_email", cleanEmail)
      .order("created_at", { ascending: false })
      .limit(20),
    client
      .from("trial_applications")
      .select("id, patient_name, patient_email, trial_title, status, created_at")
      .ilike("doctor_contact", cleanEmail)
      .order("created_at", { ascending: false })
      .limit(20),
    client
      .from("cro_research_applications")
      .select("id, hospital_name, specialization, status, created_at")
      .ilike("doctor_email", cleanEmail)
      .order("created_at", { ascending: false })
      .limit(20),
    client
      .from("event_registrations")
      .select("id, event, created_at")
      .ilike("email", cleanEmail)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  if (connRes.error) throw connRes.error;
  if (eventsRes.error) throw eventsRes.error;
  if (appsByApplicantRes.error) throw appsByApplicantRes.error;
  if (appsByDoctorRes.error) throw appsByDoctorRes.error;
  if (researchRes.error) throw researchRes.error;
  if (enrolledRes.error) throw enrolledRes.error;

  const conns = connRes.data || [];
  const events = eventsRes.data || [];
  const appMap = new Map<string, (typeof appsByApplicantRes.data)[number]>();
  for (const row of [...(appsByApplicantRes.data || []), ...(appsByDoctorRes.data || [])]) {
    appMap.set(row.id as string, row);
  }
  const apps = Array.from(appMap.values()).sort(
    (a, b) => new Date((b.created_at as string) || 0).getTime() - new Date((a.created_at as string) || 0).getTime(),
  );
  const researchApps = researchRes.data || [];
  const enrolled = enrolledRes.data || [];

  return {
    role: "Doctor / Investigator",
    summaryCounts: [
      { label: "Patients", value: conns.length },
      { label: "Trial Apps", value: apps.length },
      { label: "Research Apps", value: researchApps.length },
      { label: "Workshops", value: events.length + enrolled.length },
    ],
    sections: [
      {
        title: "Connected Patients",
        emptyText: "No patient connections yet.",
        items: conns.map((c) => ({
          id: c.id as string,
          primary: c.patient_email as string,
          status: c.status as string,
          date: c.created_at as string,
        })),
      },
      {
        title: "Patient Trial Applications",
        emptyText: "No trial applications submitted yet.",
        items: apps.slice(0, 15).map((a) => ({
          id: a.id as string,
          primary: (a.patient_name as string) || (a.patient_email as string),
          secondary: a.trial_title as string,
          status: a.status as string,
          date: a.created_at as string,
        })),
      },
      {
        title: "Hosted / Proposed Workshops",
        emptyText: "No workshops proposed yet.",
        items: events.map((e) => ({
          id: e.id as string,
          primary: e.title as string,
          secondary: e.hospital_name as string,
          status: e.status as string,
          date: e.event_date as string,
        })),
      },
      {
        title: "Research Study Applications",
        emptyText: "No research applications submitted yet.",
        items: researchApps.map((r) => ({
          id: r.id as string,
          primary: (r.specialization as string) || "Research application",
          secondary: (r.hospital_name as string) || "",
          status: r.status as string,
          date: r.created_at as string,
        })),
      },
    ],
  };
}

// --- DOCTOR WORKFLOWS ---
